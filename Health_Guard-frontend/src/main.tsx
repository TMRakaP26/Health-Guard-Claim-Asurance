import { createRoot } from "react-dom/client";
import App from "./app/App.tsx";
import "./styles/index.css";
import "./styles/portal-design.css";
import "./styles/blue-motion.css";
import { initializeTheme } from "./app/portal/theme";

initializeTheme();
createRoot(document.getElementById("root")!).render(<App />);
