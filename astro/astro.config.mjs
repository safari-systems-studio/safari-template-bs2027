import { defineConfig } from "astro/config";
import tailwind from "@astrojs/tailwind";
import { fileURLToPath } from "node:url";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { readCollectionFixtures } from "../scripts/read-collections.mjs";

const preview = process.env.PREVIEW === "true";
const tailwindConfig = fileURLToPath(new URL("./tailwind.config.mjs", import.meta.url));
const dataDir = fileURLToPath(new URL("./src/data/", import.meta.url));
const fragmentDir = path.join(dataDir, "site");
const fixtureDir = path.join(dataDir, "fixtures/collections");
const siteFile = path.join(dataDir, "site.json");
const renderFile = path.join(dataDir, "render-data.json");
const contractVersion = "1.5";

const readJson = (file) => JSON.parse(readFileSync(file, "utf8"));
const writeJson = (file, value) => writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
const fragmentNames = ["globals", "layout", "tokens", "pages"];

function readSite() {
  return {
    contractVersion,
    globals: readJson(path.join(fragmentDir, "globals.json")),
    layout: readJson(path.join(fragmentDir, "layout.json")),
    tokens: readJson(path.join(fragmentDir, "tokens.json")),
    pages: readJson(path.join(fragmentDir, "pages.json")),
  };
}

function writeSite(site) {
  if (site.contractVersion !== contractVersion) throw new Error(`expected SiteData ${contractVersion}`);
  for (const name of fragmentNames) {
    writeJson(path.join(fragmentDir, `${name}.json`), site[name]);
  }
  writeJson(siteFile, site);
  writeJson(renderFile, {
    contractVersion,
    site,
    collections: readCollectionFixtures(fixtureDir),
  });
}

/** 编辑写回通道：workspace POST SiteData；模板自身合并开发 fixtures 后触发 HMR */
function siteBridge() {
  return {
    name: "sf-site-bridge",
    configureServer(server) {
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
          req.on("end", () => {
            try {
              writeSite(JSON.parse(body));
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
    plugins: [siteBridge()],
    define: {
      "import.meta.env.PREVIEW": JSON.stringify(preview ? "true" : "false"),
    },
  },
});
