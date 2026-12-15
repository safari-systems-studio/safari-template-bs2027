# AGENTS.md — SafariFlow template: minimal

> 独立模板仓库。通过 manifest 契约与 SafariFlow 主程序互通，不依赖主仓源码。

## 契约

`template.manifest.json` 是接口唯一事实源：

- `contractVersion: 1.0`、`protocolVersion: edit-bridge@1`
- 主程序按此校验，版本漂移即拒绝加载
- 修改契约字段必须先在主程序侧同步版本

## 依赖

- `@safari-systems-studio/schema`、`@safari-systems-studio/template-engine` 为 GitHub Packages 私有包
- 本地安装需在 `~/.npmrc` 配 PAT（`read:packages`）；仓库 `.npmrc` 只放 registry 映射
- 包以编译产物（`.js` + `.d.ts`）发布，消费方 Node 22+ 或 Vite/TS 链

## 渲染架构（Astro）

- `astro/` 是真 Astro 5 + Tailwind 3 项目，视觉与 balbina-safari 像素级一致
- 组件从 `astro/src/data/site.ts` 取数据，不依赖 Astro content collections
- `src/to-payload.mjs` 把 ContentBundle 0.2 映射成站点 payload（写入 `astro/src/data/payload.json`）
- `bridge.ts` 按 `PREVIEW` 环境变量决定是否输出 `data-field`（预览）/ 空对象（发布）

## 接口

- `pnpm preview`：常驻服务（默认 8789），`POST /render` 收 `{ bundle, values? }` → 真 Astro 编译的 HTML（带 data-field + postMessage 桥接）；同时静态托管 `_astro/` 资源供 iframe 加载
- `pnpm build`：`--bundle <json> --out <dir>` → 真 Astro 编译的干净 dist（零编辑痕迹）
- 沙箱环境会拦截 Astro 清理空目录（EISDIR），产物已生成时容忍
- 主程序不 import 模板源码，只走 manifest 声明的接口

## 验证

```bash
pnpm install
pnpm typecheck
pnpm test        # 3 契约测试
pnpm build       # 真 Astro 产出 dist
pnpm preview     # 起预览服务
```

## 已知边界

- 当前只实现首页（index.astro）；about/contact/destinations/packages 详情页待迁移
- 预览每次请求都跑一次 `astro build`（约 2 秒）；后续可优化为 payload 热更新
- Tailwind config 在仓库根和 astro/ 各一份（cwd 兼容），改主题要同步两处
