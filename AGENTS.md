# AGENTS.md — SafariFlow template: bs2027 (Astro)

> 独立模板仓库。通过 manifest 契约与 SafariFlow 主程序互通，不依赖主仓源码。

## 契约

`template.manifest.json` 是接口唯一事实源：

- `contract.contractVersion: 1.0`、`protocolVersion: edit-bridge@1`、`renderer: astro`
- `previewEndpoint: http://127.0.0.1:8789`；主程序按此校验，版本漂移即拒绝加载
- 修改契约字段必须先在主程序侧同步版本

## 依赖

- `@safari-systems-studio/schema`、`@safari-systems-studio/template-engine` 为 GitHub Packages 私有包
- 本地安装需在 `~/.npmrc` 配 PAT（`read:packages`）；仓库 `.npmrc` 只放 registry 映射
- 包以编译产物（`.js` + `.d.ts`）发布，消费方 Node 22+ 或 Vite/TS 链
- 注意：本仓安装的是发布版 template-engine，**拿不到主仓未发布的新导出**；adapter 只使用 `schema` 与 Node 内置能力

## 数据单一真源

- **`astro/src/data/site.json` 是本仓唯一站点数据**（SiteData 格式，不是 payload），组件全部从 `astro/src/data/site.ts` 读取它。
- 该文件有两个写者，产出同一种格式：
  - 开发：`pnpm dev` 的 Vite 中间件 `GET/POST /__site` 接收 workspace 原样写回的 SiteData → Astro HMR 重建
  - 构建：`src/bundle-to-site.mjs`（`bundleToPayload`）读 site.json 作基准，把 ContentBundle 的 items/packages 按 slug 覆盖/追加后写回 → `astro build`
- **已删除的格式副本，禁止重建**：`payload.json`、`section-ids.json`、`default-chrome.json`、`default-collections.json`、`to-payload.mjs`。section.id、chrome、collections 都已在 SiteData 里。

## 渲染架构（Astro）

- `astro/` 是真 Astro 5 + Tailwind 3 项目
- `astro/src/data/site.ts` 只负责从 SiteData 取值（含 `getSite`/`getCompany`/`getDestinations`/`getPackages`、`frameValue`/`navLabel`/`frameText`/`sectionText`/`sectionFieldId`/`sectionRawId` 等兼容 helper）
- `astro/src/components/shared/EditorBridge.astro` 是编辑桥：`PREVIEW` 为真时给元素打 `data-field`、上报 `ready`（含 occurrences）、处理 `set-field`（高亮 + 滚动到指定 occurrence）与 `set-value`（只改文本节点，保留 `<a>` 结构）
- 标记打在叶子节点（如链接内部 span），编辑不破坏按钮/链接
- fieldId 约定：section 字段 `<pageId>.<section.id>.<property>`；站点字段 `globals.*` / `frame.*` / `nav.N.label`；集合字段 `item.<collection>.<key>`

## 路由

`astro/src/pages/` 下 8 条路由全部实现：`index`、`about`、`contact`、`destinations`、`destinations/[slug]`、`packages`、`packages/[slug]`、`404`。详情页是清爽的单一 article（不复用首页营销 section）。

## 接口

- `pnpm dev`：`PREVIEW=true astro dev`（8789），带 `GET/POST /__site` 写回端点，供开发预览与编辑器联动
- `pnpm preview`：`node src/preview.mjs` 常驻服务，`POST /render` 收 `{ bundle, values? }` → 生成 site.json + 真 Astro 编译的 HTML（带 data-field 与桥接）+ 静态托管 `_astro/`（契约预览路径）
- `pnpm build`：`node src/build.mjs --bundle <json> --out <dir>` → 生成 site.json + 干净 dist（零编辑痕迹）
- 沙箱环境会拦截 Astro 清理空目录（EISDIR），产物已生成时容忍
- 主程序不 import 模板源码，只走 manifest 声明的接口

## 验证

```bash
pnpm install
pnpm typecheck
pnpm test        # 3 契约测试：bundle→SiteData 覆盖、8 路由产出、发布产物零编辑痕迹
pnpm build       # 真 Astro 产出 dist
pnpm dev         # 开发预览 8789（带 /__site）
```

## 已知边界

- `site.json` 既是运行数据也是构建产物：build/preview 会用 bundle 覆盖它；开发验证后应确认其内容符合预期。
- 跨仓同步：主仓 `template-engine/src/data/site.fixture.json` 与本仓 `site.json` 内容应保持一致；发布版 template-engine 不含 `sampleSite`，跨仓同步靠发布流程/人工复制，不靠运行时 import。
- Tailwind config 在仓库根和 `astro/` 各一份（cwd 兼容），改主题要同步两处。
