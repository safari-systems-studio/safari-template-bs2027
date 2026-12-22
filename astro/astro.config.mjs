import { defineConfig } from "astro/config";
import tailwind from "@astrojs/tailwind";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";
import path from "node:path";
import { resolveSiteData, siteOverrideSchema, fetchSupabaseCollections } from "@safari-systems-studio/template-engine";

const preview = process.env.PREVIEW === "true";
const tailwindConfig = fileURLToPath(new URL("./tailwind.config.mjs", import.meta.url));
const dataDir = fileURLToPath(new URL("./src/data/", import.meta.url));
const fragmentDir = path.join(dataDir, "site");
const contractVersion = "1.5";
/** collection SSOT：Supabase items/packages/blogs；无凭证时明确报错 */
async function loadCollections() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error('template dev requires SUPABASE_URL + SUPABASE_ANON_KEY (collection SSOT)');
  return fetchSupabaseCollections({ url, key });
}
const VIRTUAL_ID = "\0virtual:sf-render-data";

const readJson = (file) => JSON.parse(readFileSync(file, "utf8"));

/** 模板兜底 SiteData：fragments 只读，workspace 永不写入 */
function readSite() {
  return {
    contractVersion,
    globals: readJson(path.join(fragmentDir, "globals.json")),
    layout: readJson(path.join(fragmentDir, "layout.json")),
    tokens: readJson(path.join(fragmentDir, "tokens.json")),
    pages: readJson(path.join(fragmentDir, "pages.json")),
  };
}

/** 用户稀疏 override（内存态，仅 dev 预览；不落盘到 fragments） */
let currentOverride = {};

async function readRenderData() {
  const file = process.env.SF_RENDER_DATA_FILE;
  if (file) return readJson(file); // 发布构建：builder 注入完整 RenderData
  if (!preview) throw new Error('build requires SF_RENDER_DATA_FILE; dev uses Supabase collections');
  return {
    contractVersion,
    site: resolveSiteData(readSite(), currentOverride),
    collections: await loadCollections(),
  };
}

/** 发布构建用静态 JSON；dev 用 Proxy 指向 globalThis 上的可变引用，override 更新后所有读取方即时可见。
 *  site.ts 的 siteData 持有 renderData.site 引用，POST 时 Object.assign 原地替换其 pages 等属性即生效。 */
const renderDataModule = preview
  ? `export default new Proxy({}, { get(_t, key) { return globalThis.__SF_RENDER_DATA?.[key]; } });`
  : null; // build 走 SF_RENDER_DATA_FILE，在 load() 中读取

/**
 * RenderData 虚拟模块 + override 注入端点。
 * 模板只从 virtual:sf-render-data 取数据，不关心来自兜底还是 override。
 * GET /__site 返回兜底（只读）；POST /__site 接收 override（存内存，不写 fragments）。
 */
function siteDataPlugin() {
  return {
    name: "sf-site-data",
    resolveId(id) {
      if (id === "virtual:sf-render-data") return VIRTUAL_ID;
    },
    async load(id) {
      if (id !== VIRTUAL_ID) return;
      const data = await readRenderData();
      if (preview) {
        if (!globalThis.__SF_RENDER_DATA) globalThis.__SF_RENDER_DATA = data;
        return renderDataModule;
      }
      return `export default ${JSON.stringify(data)};`;
    },
    configureServer(server) {
      server.watcher.add([fragmentDir]);
      server.watcher.on("change", (file) => {
        if (file.startsWith(fragmentDir)) {
          server.ws.send({ type: "full-reload" });
        }
      });

      server.middlewares.use("/__site", (req, res) => {
        res.setHeader("Access-Control-Allow-Origin", "*");
        res.setHeader("Access-Control-Allow-Headers", "content-type");
        res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
        if (req.method === "OPTIONS") { res.statusCode = 204; res.end(); return; }
        if (req.method === "GET") {
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify(readSite()));
          return;
        }
        if (req.method === "POST") {
          let body = "";
          req.on("data", (c) => { body += c; });
          req.on("end", async () => {
            try {
              const parsed = siteOverrideSchema.parse(JSON.parse(body));
              currentOverride = parsed;
              // 原地更新 site 对象：site.ts 的 siteData 持有该引用，pages 等属性替换后即时可见
              const fresh = await readRenderData();
              if (globalThis.__SF_RENDER_DATA) {
                Object.assign(globalThis.__SF_RENDER_DATA.site, fresh.site);
              } else {
                globalThis.__SF_RENDER_DATA = fresh;
              }
              server.ws.send({ type: "full-reload" });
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
  build: { inlineStylesheets: "auto" },
  vite: {
    plugins: [siteDataPlugin()],
    define: {
      "import.meta.env.PREVIEW": JSON.stringify(preview ? "true" : "false"),
    },
  },
});
