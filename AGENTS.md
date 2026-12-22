# AGENTS.md — bs2027 template (Astro)

> 独立仓；唯一模板实现。主程序只按 manifest 契约调用，不 import 本仓源码。

## 契约（唯一事实源）

`template.manifest.json`：`contractVersion: 1.5` / `protocolVersion: edit-bridge@1` / `input: RenderData@1` / `previewEndpoint: http://localhost:8789`。版本漂移即拒绝调用；改契约字段须主程序同步。

依赖 `@safari-systems-studio/template-engine@^1.12.0`（GitHub Packages 私有包，编译产物）。

## 数据

- `astro/src/data/site/*.json`：模板兜底 SiteData，只读，永不被编辑写入。
- `astro/src/data/fixtures/collections/*.json`：仅供契约测试；dev/生产 collections 来自 Supabase。
- `virtual:sf-render-data`：模板取数据的唯一入口。dev = fragments + override + Supabase collections；build = 外部 `--render` 注入。
- 用户 override 存 Supabase `posts` 表，由主进程投影到 `POST /__site`，不写 fragments。

## 接口

- `pnpm dev`：`PREVIEW=true astro dev`（8789），带 `GET /__site`（只读兜底）/ `POST /__site`（稀疏 override 校验后存内存、触发 reload）。
- `pnpm build --render <render-data.json> --out <dir>`：唯一 build 入参；`--site` 已拒绝；输出零编辑痕迹的 dist。
- `EditorBridge.astro`：postMessage `ready` / `field-select` / `field-hover` / `set-field` / `set-value` / `resolve-media`；`data-field` 格式 `<pageId>.<section.id>.<property>`。

## 边界

- 不依赖 bus、不直连 Supabase（dev 由主进程注入 env）；不认识主仓源码。
- 404 为固定路由不参与编辑；grid 统一走 `CollectionGrid.astro` + `GRID_CONFIG` 按实际 collectionId 映射。
- 人类独占：改本文件、改契约版本、装依赖。

## 验证

`pnpm site:build && pnpm typecheck && pnpm test`；build 冒烟用 `/tmp/render-data.json`。
