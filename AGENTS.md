# AGENTS.md — SafariFlow template: bs2027 (Astro)

> 独立模板仓库。通过 manifest 契约与 SafariFlow 主程序互通，不依赖主仓源码。

## 契约

`template.manifest.json` 是接口唯一事实源：

- `contract.contractVersion: 1.5`、`protocolVersion: edit-bridge@1`、`input: RenderData@1`
- `previewEndpoint: http://localhost:8789`；主程序按此校验，版本漂移即拒绝调用
- `SiteData@1` = globals/layout/tokens/pages；`RenderData@1` = SiteData + collections
- 修改契约字段必须先在主程序侧同步版本

## 依赖

- 只依赖 `@safari-systems-studio/template-engine`（GitHub Packages 私有包，`^0.8.1`）
- 本地安装需在 `~/.npmrc` 配 PAT（`read:packages`）；仓库 `.npmrc` 只放 registry 映射
- 包以编译产物（`.js` + `.d.ts`）发布，消费方 Node 22+ 或 Vite/TS 链
- 本仓安装的是发布版；主仓改了契约导出后需发新版再安装

## 数据分层

- `astro/src/data/site/*.json`：SiteData 源片段（globals/layout/tokens/pages），workspace 写回落到这些文件。
- `astro/src/data/fixtures/collections/*.json`：模板开发假数据，按 id 拆为 `destinations.json` / `packages.json` / `blogs.json`；只用于 dev/preview，不进入 workspace，不进入生产构建。
- `astro/src/data/site.json`：由 fragments 生成的 SiteData 聚合文件，不含 collections。
- `astro/src/data/render-data.json`：由 SiteData + collections 生成的 RenderData；Astro 只消费它。
- `pnpm site:build` 生成 `site.json` 与 `render-data.json`；`pnpm dev` / `pnpm test` 会自动执行。
- 初始 SiteData 内容与主仓 `packages/template-engine/src/data/site.fixture.json` 一致。

## 写者

- 开发：`pnpm dev` 的中间件 `GET/POST /__site` 只接收 SiteData，写入 fragments，并合并本地 fixtures 生成 RenderData → Astro HMR。
- 构建：`pnpm build --render <render-data.json> --out <dir>` 把入参临时写入 `render-data.json` 供 Astro 编译，结束后还原。
- 生产：builder 从 Supabase 读 collections 并注入 RenderData；缺失数据源必须报错，禁止静默使用 fixtures。

## 渲染架构

- `astro/`：真 Astro 5 + Tailwind 3；`src/pages/[...page].astro` 从 `SiteData.pages` 生成全部数据驱动路由，`404.astro` 为固定路由、不参与编辑。
- `astro/src/data/site.ts`：只读 RenderData 的 helper（`siteData`/`collections`/`getDestinations`/`getPackages`/`getBlogPosts`/`displayText`/`displayList`）。
- `astro/src/data/bridge.ts`：`PREVIEW` 为真时输出 `data-field`；发布产物零编辑痕迹。
- `astro/src/components/shared/EditorBridge.astro`：postMessage 桥（`ready`/`field-select`/`field-hover`/`set-field`/`set-value`）。
- fieldId 约定：section 字段 `<pageId>.<section.id>.<property>`（section.id 必填且固化在数据中）；站点字段 `globals.*` / `layout.*` / `nav.N.label`；集合字段 `item.<collection>.<key>`；404 固定路由不输出任何 fieldId。

## 接口

- `pnpm dev`：`PREVIEW=true astro dev`（8789），带 `GET/POST /__site` 写回端点；只接 SiteData。
- `pnpm build --render <render-data.json> --out <dir>`：输出干净 dist（零编辑痕迹）。
- 无参数 `pnpm build` 使用当前 `render-data.json`。
- `--site` 已被拒绝：模板 build 的唯一入参是 RenderData。
- 主程序不 import 模板源码，只走 manifest 声明的命令。

## 验证

```bash
pnpm site:build
pnpm typecheck
pnpm test        # 契约测试：manifest 声明 / RenderData 构建产物 / CLI --render
pnpm build --render astro/src/data/render-data.json --out /tmp/sf-dist
```

## 已知边界

- `render-data.json` 是生成物；build 不污染它。
- `404.astro` 为固定页面，不在 SiteData 中，不参与字段派生与编辑。
- 渲染按 section type 注册表分发；`cardGrid` 已拆为 `destinationGrid` / `packageGrid` / `blogGrid`，detail 已拆为 `destinationDetail` / `packageDetail` / `blogDetail`。
- Tailwind config 在仓库根和 `astro/` 各一份（cwd 兼容），改主题要同步两处。
