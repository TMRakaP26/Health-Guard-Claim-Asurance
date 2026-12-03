import { useState } from "react";
import adminApi from "../api/adminClient";
import { useLocale } from "../portal/locale";
import { Field, Feedback, formValues, rupiah } from "../portal/shared";
import type { AdminCatalogItem, AdminCatalogs as Catalogs } from "./types";
import {
  EmptyState,
  PageHeader,
  SkeletonRows,
  Tabs,
  useAdminAction,
  useAdminQuery,
} from "./ui";

type Kind = "providers" | "categories";

export function AdminCatalogs() {
  const { t } = useLocale();
  const action = useAdminAction();
  const [kind, setKind] = useState<Kind>("providers");
  const [edit, setEdit] = useState<AdminCatalogItem>();
  const query = useAdminQuery<Catalogs>("/catalogs");
  const rows = kind === "providers" ? query.data?.providers : query.data?.categories;

  return (
    <>
      <PageHeader
        eyebrow={t("Administrator", "Administrator")}
        title={t("Katalog layanan", "Service catalogs")}
        description={t(
          "Rumah sakit dan kategori layanan. Entri yang sudah dipakai klaim hanya dapat dinonaktifkan.",
          "Hospitals and service categories. Entries referenced by claims can only be deactivated.",
        )}
      />
      <Feedback error={action.error} />
      <section className="panel">
        <Tabs
          label={t("Jenis katalog", "Catalog type")}
          value={kind}
          onChange={(value) => {
            setKind(value);
            setEdit(undefined);
          }}
          options={[
            { value: "providers", label: t("Rumah sakit", "Hospitals") },
            { value: "categories", label: t("Kategori layanan", "Service categories") },
          ]}
        />
        <Feedback {...query} retry={query.reload} />
        {query.loading && <SkeletonRows rows={4} />}
        {rows && rows.length === 0 && (
          <EmptyState title={t("Katalog masih kosong.", "The catalog is empty.")} />
        )}
        {rows && rows.length > 0 && (
          <div className="table-wrap" tabIndex={0}>
            <table>
              <thead>
                <tr>
                  <th scope="col">{t("Kode", "Code")}</th>
                  <th scope="col">{t("Nama", "Name")}</th>
                  <th scope="col">{t("Status", "Status")}</th>
                  {kind === "categories" && (
                    <th scope="col" className="num">
                      {t("Batas pertanggungan", "Coverage limit")}
                    </th>
                  )}
                  <th scope="col">{t("Tindakan", "Actions")}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((item) => (
                  <tr key={item.id}>
                    <td>{item.code}</td>
                    <td>{item.name}</td>
                    <td>
                      <span
                        className="badge"
                        data-status={item.is_active ? "Approved" : "Rejected"}
                      >
                        {item.is_active
                          ? t("Aktif", "Active")
                          : t("Nonaktif", "Inactive")}
                      </span>
                    </td>
                    {kind === "categories" && (
                      <td className="num">
                        {item.coverage_limit ? rupiah(item.coverage_limit) : "—"}
                      </td>
                    )}
                    <td>
                      <div className="row-actions">
                        <button type="button" onClick={() => setEdit(item)}>
                          {t("Ubah", "Edit")}
                        </button>
                        <button
                          type="button"
                          className="danger-outline"
                          disabled={action.busy}
                          onClick={() => {
                            if (
                              !window.confirm(
                                t(
                                  "Hapus entri katalog ini? Entri yang dipakai klaim akan ditolak.",
                                  "Delete this catalog entry? Entries used by claims will be refused.",
                                ),
                              )
                            )
                              return;
                            void action.run(async () => {
                              await adminApi.delete("/catalogs/" + kind + "/" + item.id);
                              if (edit?.id === item.id) setEdit(undefined);
                              query.reload();
                            });
                          }}
                        >
                          {t("Hapus", "Delete")}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="panel">
        <h2>
          {edit
            ? t("Ubah entri katalog", "Edit catalog entry")
            : t("Tambah entri katalog", "Add catalog entry")}
        </h2>
        <form
          key={kind + ":" + (edit?.id ?? "new")}
          onSubmit={(event) => {
            const data = formValues(event);
            void action.run(async () => {
              const payload = {
                ...data,
                is_active: data.is_active === "true",
                coverage_limit: data.coverage_limit || null,
              };
              await adminApi.request({
                method: edit ? "put" : "post",
                url: "/catalogs/" + kind + (edit ? "/" + edit.id : ""),
                data: payload,
              });
              setEdit(undefined);
              query.reload();
            });
          }}
        >
          <div className="form-grid">
            <Field label={t("Kode", "Code")}>
              <input
                name="code"
                required
                maxLength={30}
                defaultValue={edit?.code}
              />
            </Field>
            <Field label={t("Nama", "Name")}>
              <input
                name="name"
                required
                maxLength={255}
                defaultValue={edit?.name}
              />
            </Field>
            <Field label="Status">
              <select
                name="is_active"
                defaultValue={String(edit?.is_active ?? true)}
              >
                <option value="true">{t("Aktif", "Active")}</option>
                <option value="false">{t("Nonaktif", "Inactive")}</option>
              </select>
            </Field>
            {kind === "providers" ? (
              <Field label={t("Alamat", "Address")}>
                <textarea
                  name="address"
                  maxLength={1000}
                  defaultValue={edit?.address ?? undefined}
                />
              </Field>
            ) : (
              <>
                <Field label={t("Kode diagnosis", "Diagnosis code")}>
                  <input
                    name="diagnosis_code"
                    maxLength={30}
                    defaultValue={edit?.diagnosis_code ?? undefined}
                  />
                </Field>
                <Field label={t("Batas pertanggungan (IDR)", "Coverage limit (IDR)")}>
                  <input
                    name="coverage_limit"
                    type="number"
                    min=".01"
                    max="99999999.99"
                    step=".01"
                    defaultValue={edit?.coverage_limit ?? ""}
                  />
                </Field>
                <Field label={t("Aturan pertanggungan", "Coverage rules")}>
                  <textarea
                    name="coverage_rules"
                    maxLength={4000}
                    defaultValue={edit?.coverage_rules ?? ""}
                  />
                </Field>
              </>
            )}
          </div>
          <div className="actions">
            <button className="primary" disabled={action.busy}>
              {edit ? t("Simpan perubahan", "Save changes") : t("Tambah", "Add")}
            </button>
            {edit && (
              <button type="button" onClick={() => setEdit(undefined)}>
                {t("Batal edit", "Cancel edit")}
              </button>
            )}
          </div>
        </form>
      </section>
    </>
  );
}
