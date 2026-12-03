import { useId, useState, type InputHTMLAttributes } from "react";
import { useLocale } from "./locale";

export function SuggestionInput({
  options,
  value,
  onValueChange,
  ...input
}: Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "value" | "onChange" | "list"
> & {
  options: string[];
  value: string;
  onValueChange: (value: string) => void;
}) {
  const id = useId();
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const matches = [...new Set(options)].filter((option) =>
    option.toLocaleLowerCase().includes(value.trim().toLocaleLowerCase()),
  );
  function choose(option: string) {
    onValueChange(option);
    setOpen(false);
    setActive(-1);
  }
  return (
    <div className="suggestion-field">
      <input
        {...input}
        role="combobox"
        autoComplete="off"
        value={value}
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={id}
        aria-activedescendant={
          open && active >= 0 && matches[active] ? `${id}-${active}` : undefined
        }
        onFocus={() => {
          setOpen(true);
          setActive(-1);
        }}
        onBlur={() => setOpen(false)}
        onChange={(event) => {
          onValueChange(event.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            setOpen(true);
            setActive((current) =>
              matches.length
                ? (current +
                    (event.key === "ArrowDown" ? 1 : current < 0 ? 0 : -1) +
                    matches.length) %
                  matches.length
                : -1,
            );
          } else if (event.key === "Escape") {
            event.preventDefault();
            setOpen(false);
            setActive(-1);
          } else if (
            event.key === "Enter" &&
            open &&
            active >= 0 &&
            matches[active]
          ) {
            event.preventDefault();
            choose(matches[active]);
          }
        }}
      />
      {open && (
        <div className="suggestion-menu">
          <div id={id} role="listbox" aria-label={t("Saran", "Suggestions")}>
            {matches.map((option, index) => (
              <div
                key={option}
                id={`${id}-${index}`}
                role="option"
                aria-selected={index === active}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(option)}
              >
                {option}
              </div>
            ))}
          </div>
          {!matches.length && (
            <p role="status">
              {t(
                "Tidak ada saran yang cocok. Teks yang Anda ketik tetap dapat digunakan.",
                "No matching suggestions. You can use the text you entered.",
              )}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
