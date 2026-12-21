import fs from "node:fs";
import path from "node:path";
import { defineConfig, type Plugin } from "vite";

const ODOO_MODULE_ROOT = path.resolve(process.cwd(), "mansmith_v2");
const ODOO_STATIC_ROOT = path.join(ODOO_MODULE_ROOT, "static");
const ODOO_TEMPLATES_ROOT = path.join(ODOO_STATIC_ROOT, "src", "templates");
const ODOO_STATIC_PREFIX = "/mansmith_v2/static/";
const TEMPLATE_NAME_RE = /<template\b[^>]*\bdata-template="([^"]+)"/;

const MIME_TYPES: Record<string, string> = {
    ".css": "text/css; charset=utf-8",
    ".html": "text/html; charset=utf-8",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".js": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".mjs": "text/javascript; charset=utf-8",
    ".pdf": "application/pdf",
    ".png": "image/png",
    ".svg": "image/svg+xml",
    ".webp": "image/webp",
    ".woff2": "font/woff2",
};

function collectHtmlFiles(dir: string): string[] {
    if (!fs.existsSync(dir)) return [];
    const files: string[] = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            files.push(...collectHtmlFiles(fullPath));
        } else if (entry.name.endsWith(".html")) {
            files.push(fullPath);
        }
    }
    return files;
}

function buildTemplatesInlineScript(): string {
    const entries: Record<string, string> = {};
    for (const htmlPath of collectHtmlFiles(ODOO_TEMPLATES_ROOT)) {
        const html = fs.readFileSync(htmlPath, "utf-8");
        const match = html.match(TEMPLATE_NAME_RE);
        if (match && match[1]) {
            entries[match[1]] = html;
        }
    }
    const safeJson = JSON.stringify(entries)
        .replace(/<\//g, "<\\/")
        .replace(/\u2028/g, "\\u2028")
        .replace(/\u2029/g, "\\u2029");

    return [
        `<script type="application/json" id="mansmith-templates-json">${safeJson}</script>`,
        `<script>(function(){var e=document.getElementById("mansmith-templates-json");if(e){window.__MANSMITH_TEMPLATES__=JSON.parse(e.textContent||"{}");}})();</script>`,
    ].join("\n    ");
}

function disableClientWebSocketPlugin(): Plugin {
    return {
        name: "disable-client-websocket",
        apply: "serve",
        transform(code, id) {
            if (id.replace(/\\/g, "/").endsWith("/vite/dist/client/client.mjs")) {
                return {
                    code: code.replace(
                        "transport.connect(createHMRHandler(handleMessage));",
                        "void 0;"
                    ),
                    map: null,
                };
            }
            return null;
        },
    };
}

function odooModulePreviewPlugin(): Plugin {
    return {
        name: "odoo-module-preview",
        transformIndexHtml(html) {
            return html.replace("<!--MANSMITH_TEMPLATES-->", buildTemplatesInlineScript());
        },
        configureServer(server) {
            server.middlewares.use((req, res, next) => {
                const rawUrl = (req.url || "").split("?")[0];
                if (!rawUrl.startsWith(ODOO_STATIC_PREFIX)) {
                    next();
                    return;
                }
                const relPath = decodeURIComponent(rawUrl.slice(ODOO_STATIC_PREFIX.length));
                const filePath = path.resolve(ODOO_STATIC_ROOT, relPath);
                if (!filePath.startsWith(ODOO_STATIC_ROOT + path.sep)) {
                    res.statusCode = 403;
                    res.end("Forbidden");
                    return;
                }
                if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
                    res.statusCode = 404;
                    res.end("Not found");
                    return;
                }
                const ext = path.extname(filePath).toLowerCase();
                res.setHeader("Content-Type", MIME_TYPES[ext] || "application/octet-stream");
                fs.createReadStream(filePath).pipe(res);
            });
        },
        closeBundle() {
            const distStaticTarget = path.resolve(process.cwd(), "dist", "mansmith_v2", "static");
            fs.mkdirSync(path.dirname(distStaticTarget), { recursive: true });
            fs.cpSync(ODOO_STATIC_ROOT, distStaticTarget, { recursive: true });
        },
    };
}

export default defineConfig({
    publicDir: false,
    plugins: [disableClientWebSocketPlugin(), odooModulePreviewPlugin()],
    server: {
        host: "0.0.0.0",
        port: 3000,
        allowedHosts: true,
        hmr: false,
        ws: false,
    },
    build: {
        outDir: "dist",
        emptyOutDir: true,
    },
});
