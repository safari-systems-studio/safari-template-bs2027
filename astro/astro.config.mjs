import { defineConfig } from "astro/config";
import tailwind from "@astrojs/tailwind";
import { fileURLToPath } from "node:url";

const preview = process.env.PREVIEW === "true";
const tailwindConfig = fileURLToPath(new URL("./tailwind.config.mjs", import.meta.url));

export default defineConfig({
  site: "https://balbinasafari.com",
  integrations: [tailwind({ config: { path: tailwindConfig } })],
  output: "static",
  build: {
    inlineStylesheets: "auto",
  },
  vite: {
    define: {
      "import.meta.env.PREVIEW": JSON.stringify(preview ? "true" : "false"),
    },
  },
});
