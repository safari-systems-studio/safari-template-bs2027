import { defineConfig } from "astro/config";
import tailwind from "@astrojs/tailwind";
import { fileURLToPath } from "node:url";
import { readFileSync, writeFileSync } from "node:fs";

const preview = process.env.PREVIEW === "true";
const tailwindConfig = fileURLToPath(new URL("./tailwind.config.mjs", import.meta.url));

/** 编辑写回通道：workspace 编辑后 POST 新 payload，Astro HMR 自动重建预览 */
function payloadBridge() {
  const payloadFile = fileURLToPath(new URL("./src/data/payload.json", import.meta.url));
  const read = () => JSON.parse(readFileSync(payloadFile, "utf8"));
  return {
    name: "sf-payload-bridge",
    configureServer(server) {
      server.middlewares.use("/__payload", (req, res) => {
        res.setHeader("Access-Control-Allow-Origin", "*");
        res.setHeader("Access-Control-Allow-Headers", "content-type");
        res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
        if (req.method === "OPTIONS") { res.statusCode = 204; res.end(); return; }
        if (req.method === "GET") {
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify(read()));
          return;
        }
        if (req.method === "POST") {
          let body = "";
          req.on("data", (c) => { body += c; });
          req.on("end", () => {
            try {
              const payload = JSON.parse(body);
              writeFileSync(payloadFile, JSON.stringify(payload, null, 2));
              res.setHeader("Content-Type", "application/json");
              res.end(JSON.stringify({ ok: true }));
            } catch (e) {
              res.statusCode = 400;
              res.end(JSON.stringify({ ok: false, error: String(e) }));
            }
          });
          return;
        }
        res.statusCode = 405;
        res.end();
      });
    },
  };
}

export default defineConfig({
  site: "https://balbinasafari.com",
  integrations: [tailwind({ config: { path: tailwindConfig } })],
  output: "static",
  build: {
    inlineStylesheets: "auto",
  },
  vite: {
    plugins: [payloadBridge()],
    define: {
      "import.meta.env.PREVIEW": JSON.stringify(preview ? "true" : "false"),
    },
  },
});
