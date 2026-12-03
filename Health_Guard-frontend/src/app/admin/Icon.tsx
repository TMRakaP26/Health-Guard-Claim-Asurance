type IconName =
  | "overview"
  | "users"
  | "claims"
  | "documents"
  | "payments"
  | "catalog"
  | "notifications"
  | "audit"
  | "settings"
  | "menu"
  | "logout";

const PATHS: Record<IconName, string> = {
  overview: "M4 13h6V4H4v9Zm0 7h6v-5H4v5Zm10 0h6V11h-6v9Zm0-16v5h6V4h-6Z",
  users:
    "M8 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm8 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM2 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5H2Zm13.5-5c3.1 0 5.5 1.9 5.5 5h-5.2c0-1.9-.7-3.6-1.9-4.8.5-.1 1-.2 1.6-.2Z",
  claims:
    "M6 3h9l3 3v15H6V3Zm2 5v2h5V8H8Zm0 4v2h8v-2H8Zm0 4v2h8v-2H8Z",
  documents:
    "M7 3h7l4 4v14H7V3Zm7 1.5V8h3.5L14 4.5ZM9 11v2h7v-2H9Zm0 4v2h7v-2H9Z",
  payments:
    "M3 6h18v12H3V6Zm2 2v2h14V8H5Zm0 4v4h6v-4H5Zm8 0v4h6v-4h-6Z",
  catalog:
    "M4 4h7v7H4V4Zm9 0h7v7h-7V4ZM4 13h7v7H4v-7Zm9 0h7v7h-7v-7Z",
  notifications:
    "M12 3a5 5 0 0 0-5 5v3l-2 3v1h14v-1l-2-3V8a5 5 0 0 0-5-5Zm-2 14a2 2 0 0 0 4 0h-4Z",
  audit:
    "M5 3h11l3 3v15H5V3Zm2 4v2h7V7H7Zm0 4v2h9v-2H7Zm0 4v2h9v-2H7Z",
  settings:
    "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm9 4-2 1 .6 2.2-2 2-2.2-.6-1.4 1.9h-3l-1.4-1.9-2.2.6-2-2L4 13H2v-2h2l.6-2.2 2-2 2.2.6L10.2 5h3l1.4 1.9L16.8 6l2 2L19 10l2 1v1Z",
  menu: "M3 6h18v2H3V6Zm0 5h18v2H3v-2Zm0 5h18v2H3v-2Z",
  logout: "M10 4H4v16h6v-2H6V6h4V4Zm5.6 3.6-1.4 1.4 2 2H9v2h7.2l-2 2 1.4 1.4L20 12l-4.4-4.4Z",
};

export function Icon({ name }: { name: IconName }) {
  return (
    <svg
      className="icon"
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <path d={PATHS[name]} fill="currentColor" />
    </svg>
  );
}

export type { IconName };
