import { mountApp, registerTemplates } from "./core/ui_runtime.js";
import { MansmithShowcaseApp } from "./components/00_layout/app_shell.js";

const templates =
    typeof window !== "undefined" && window.__MANSMITH_TEMPLATES__
        ? window.__MANSMITH_TEMPLATES__
        : {};

registerTemplates(templates);

const rootEl = document.getElementById("mansmith-root");
if (rootEl) {
    mountApp(MansmithShowcaseApp, rootEl);
}
