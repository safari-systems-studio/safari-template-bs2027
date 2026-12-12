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

## 接口

- `pnpm preview`：常驻服务（默认 8789），`POST /render` 收 `{ bundle, pageId, slug? }` → HTML（带 `data-field` + postMessage 桥接）
- `pnpm build`：`--bundle <json> --out <dir>` → 干净 dist（零编辑痕迹）；无参数时产出空站点自检
- 渲染实现在本仓库内部，主程序不 import 源码

## 验证

```bash
pnpm install
pnpm typecheck
pnpm test        # 4 契约测试
pnpm build       # 产出 dist
```
