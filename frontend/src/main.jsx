import React, { useRef } from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, useLocation } from "react-router-dom";
import App from "./App";
import { AuthProvider } from "./context/AuthContext";
import "./styles.css";
import { recordAnalyticsEvent } from "./utils/analytics";

const routeNames = { "/": "Inicio", "/dashboard": "Dashboard", "/training": "Entrenamiento", "/training/select-type": "Tipo de entrenamiento", "/training/summary": "Resumen" };

function AnalyticsTracker() {
  const location = useLocation();
  const visitStartedAt = useRef(performance.now());
  const lastLocationKey = useRef("");
  React.useEffect(() => {
    const onClick = (event) => {
      const target = event.target.closest("button, a, [role='button']");
      if (!target || target.closest(".admin-layout")) return;
      const label = (target.getAttribute("aria-label") || target.innerText || target.textContent || target.title || "Control").trim().replace(/\s+/g, " ").slice(0, 80);
      if (label) recordAnalyticsEvent({ type: "click", label });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  React.useEffect(() => {
    const onPageHide = () => recordAnalyticsEvent({ type: "app_session", durationSeconds: Math.max(0, Math.floor((performance.now() - visitStartedAt.current) / 1000)) });
    window.addEventListener("pagehide", onPageHide);
    return () => window.removeEventListener("pagehide", onPageHide);
  }, []);

  React.useEffect(() => {
    if (lastLocationKey.current === location.key) return;
    lastLocationKey.current = location.key;
    const label = routeNames[location.pathname] || (location.pathname.startsWith("/training/play/") ? "Reproductor" : location.pathname);
    recordAnalyticsEvent({ type: "page_view", label });
  }, [location.pathname, location.key]);
  return null;
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <AnalyticsTracker />
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
