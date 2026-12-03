import { useEffect, useState } from "react";
import api from "../api/client";
import { useLocale } from "./locale";
import { Feedback, message, saveBlob, useAction } from "./shared";
import type { Document } from "./types";

function supported(mime = "") {
  return ["application/pdf", "image/png", "image/jpeg"].includes(
    mime.split(";")[0],
  );
}
function PreviewContent({
  url,
  mime,
  name,
}: {
  url: string;
  mime: string;
  name: string;
}) {
  const { t } = useLocale();
  if (mime.split(";")[0] === "application/pdf")
    return (
      <>
        <iframe
          className="document-preview-pdf"
          src={url}
          title={t("Pratinjau ", "Preview ") + name}
        />
        <small>
          {t(
            "Jika PDF tidak tampil, unduh untuk membukanya di perangkat Anda.",
            "If the PDF does not display, download it to open on your device.",
          )}
        </small>
      </>
    );
  if (["image/png", "image/jpeg"].includes(mime.split(";")[0]))
    return <img className="document-preview-image" src={url} alt={name} />;
  return (
    <p className="hint">
      {t(
        "Pratinjau format ini tidak tersedia. Unduh dokumen untuk membukanya.",
        "Preview is unavailable for this format. Download the document to open it.",
      )}
    </p>
  );
}

export function LocalDocumentPreview({ file }: { file: File }) {
  const [url, setUrl] = useState("");
  const { t } = useLocale();
  useEffect(() => {
    const next = URL.createObjectURL(file);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file]);
  return (
    <div
      className="document-preview"
      role="region"
      aria-label={t("Pratinjau ", "Preview ") + file.name}
    >
      {url && (
        <>
          <PreviewContent url={url} mime={file.type} name={file.name} />
          <a href={url} download={file.name}>
            {t("Unduh ", "Download ") + file.name}
          </a>
        </>
      )}
    </div>
  );
}

export function RemoteDocumentPreview({
  claimId,
  document,
}: {
  claimId: string;
  document: Document;
}) {
  const { t } = useLocale();
  const [resource, setResource] = useState<{ url: string; mime: string }>();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [revision, setRevision] = useState(0);
  const action = useAction();
  const endpoint = `/claims/${claimId}/documents/${document.id}/download`;
  useEffect(() => {
    if (!supported(document.mime_type)) return;
    const controller = new AbortController();
    let url: string | undefined;
    setLoading(true);
    setError("");
    setResource(undefined);
    void api
      .get<Blob>(endpoint, { responseType: "blob", signal: controller.signal })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        url = URL.createObjectURL(data);
        setResource({ url, mime: data.type });
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(message(e));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [endpoint, document.mime_type, revision]);
  return (
    <article className="document-preview" aria-label={document.file_name}>
      <header className="document-preview-header">
        <strong>{document.file_name}</strong>
        {resource ? (
          <a href={resource.url} download={document.file_name}>
            {t("Unduh", "Download")}
          </a>
        ) : (
          <button
            type="button"
            disabled={action.busy}
            onClick={() =>
              void action.run(async () => {
                const response = await api.get<Blob>(endpoint, {
                  responseType: "blob",
                });
                saveBlob(response.data, document.file_name);
              })
            }
          >
            {t("Unduh", "Download")}
          </button>
        )}
      </header>
      <Feedback
        loading={loading}
        error={error || action.error}
        retry={() => setRevision((value) => value + 1)}
      />
      {resource && (
        <PreviewContent
          url={resource.url}
          mime={resource.mime}
          name={document.file_name}
        />
      )}
      {!supported(document.mime_type) && (
        <p className="hint">
          {t(
            "Pratinjau tersedia untuk foto dan PDF. Unduh dokumen ini untuk membukanya.",
            "Previews are available for photos and PDFs. Download this document to open it.",
          )}
        </p>
      )}
    </article>
  );
}
