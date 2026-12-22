# AGENTS.md — SafariFlow template: bs2027 (Astro)

> 独立模板仓库。通过 manifest 契约与 SafariFlow 主程序互通，不依赖主仓源码。

## 契约

`template.manifest.json` 是接口唯一事实源：

- `contract.contractVersion: 1.5`、`protocolVersion: edit-bridge@1`、`input: RenderData@1`
- `previewEndpoint: http://localhost:8789`；主程序按此校验，版本漂移即拒绝调用
- `SiteData@1` = globals/layout/tokens/pages；`RenderData@1` = SiteData + collections
- 修改契约字段必须先在主程序侧同步版本

## 依赖

- 只依赖 `@safari-systems-studio/template-engine`（GitHub Packages 私有包，`^1.12.0`，独立仓 `../sf-template-engine` 发布；只提供契约类型/派生，零数据）
- 本地安装需在 `~/.npmrc` 配 PAT（`read:packages`）；仓库 `.npmrc` 只放 registry 映射
- 包以编译产物（`.js` + `.d.ts`）发布，消费方 Node 22+ 或 Vite/TS 链
- 本仓安装的是发布版；主仓改了契约导出后需发新版再安装

## 数据分层

- `astro/src/data/site/*.json`：模板兜底 SiteData（globals/layout/tokens/pages），**只读**；workspace 永不写入，无 git commit。
- `astro/src/data/fixtures/collections/*.json`：模板开发假数据，按 id 拆为 `destinations.json` / `packages.json` / `blogs.json`；仅用于契约测试，dev/preview 已改走 Supabase。
- `virtual:sf-render-data`：Vite 虚拟模块，模板取数据的**唯一约定入口**；dev 用 `resolveSiteData(fragments, override)` 组装，build 用 `--render` 注入的外部数据。模板只从此处读，不关心数据来自兜底还是 override。
- 仓库不再保存 `site.json` / `render-data.json` 生成物；`pnpm site:build` 只做数据校验并打印摘要。
- fragments 是**模板兜底真源**；用户改动是稀疏 override（存 Supabase `posts` 表运行态 override 行，由主进程投影到模板 dev），不落本仓；契约包零数据。

## 写者

- 开发：`pnpm dev` 中间件 `GET /__site` 返回只读兜底；`POST /__site` 接收**稀疏 override**（siteOverrideSchema 校验），存内存并原地更新共享 renderData 引用（Proxy），触发 full reload，**不写 fragments**。
- dev 下 `[...page].astro` 渲染期从 `siteData.pages[pageId]` 实时取（getStaticPaths 只生成路由），确保 override 注入生效。
- 构建：`pnpm build --render <render-data.json> --out <dir>`；入参写到临时文件，经 `SF_RENDER_DATA_FILE` 注入 virtual module，不污染模板工作树。
- 生产：builder 从 Supabase 读 collections 并注入 RenderData；缺失数据源必须报错，禁止静默使用 fixtures。

## 渲染架构

- `astro/`：真 Astro 5 + Tailwind 3；`src/pages/[...page].astro` 从 `SiteData.pages` 生成全部数据驱动路由，`404.astro` 为固定路由、不参与编辑。
- `astro/src/data/site.ts`：RenderData 的纯投影（`siteData`/`collections`/`destinations`/`packages`/`blogs`/`displayText`/`displayList`）。
- `astro/src/data/bridge.ts`：`PREVIEW` 为真时输出 `data-field`；发布产物零编辑痕迹。
- `astro/src/components/shared/EditorBridge.astro`：postMessage 桥（`ready`/`field-select`/`field-hover`/`set-field`/`set-value`）。
- fieldId 约定：section 字段 `<pageId>.<section.id>.<property>`（section.id 必填且固化在数据中）；站点字段 `globals.*` / `layout.*` / `nav.N.label`；集合字段 `item.<collection>.<key>`；404 固定路由不输出任何 fieldId。

## 接口

- `pnpm dev`：`PREVIEW=true astro dev`（8789），带 `GET/POST /__site` 写回端点；只接 SiteData。
- `pnpm build --render <render-data.json> --out <dir>`：输出干净 dist（零编辑痕迹）。
- `--render` 必填；`--site` 已被拒绝：模板 build 的唯一入参是 RenderData。
- 主程序不 import 模板源码，只走 manifest 声明的命令。

## 验证

```bash
pnpm site:build    # 校验 fragments + fixtures
pnpm typecheck
pnpm test          # 契约测试：manifest 声明 / RenderData 构建产物 / CLI --render
pnpm build --render /tmp/render-data.json --out /tmp/sf-dist
```

## 已知边界

- `virtual:sf-render-data` 是唯一运行时数据入口；build 不污染模板工作树。
- `404.astro` 为固定页面，不在 SiteData 中，不参与字段派生与编辑。
- 渲染按 section type 注册表分发；`cardGrid` 已拆为 `destinationGrid` / `packageGrid` / `blogGrid`，detail 已拆为 `destinationDetail` / `packageDetail` / `blogDetail`。
- Tailwind config 在仓库根和 `astro/` 各一份（cwd 兼容），改主题要同步两处。
