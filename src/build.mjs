import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const astroDir = path.join(root, 'astro');
const renderPath = path.join(astroDir, 'src/data/render-data.json');

function arg(argv, name) {
  const i = argv.indexOf(name);
  return i === -1 ? null : argv[i + 1];
}

/** 跑 Astro 编译；沙箱会拦截 Astro 清理空目录（EISDIR），产物已生成时容忍 */
function runAstro(env = {}) {
  const result = spawnSync('pnpm', ['astro:build'], {
    cwd: root,
    encoding: 'utf8',
    env: { ...process.env, ...env },
  });
  const html = path.join(astroDir, 'dist/index.html');
  if (!existsSync(html)) {
    throw new Error(`astro build failed: ${result.stderr || result.stdout || `status ${result.status}`}`);
  }
  return path.join(astroDir, 'dist');
}

function collectFiles(dir, base = dir) {
  const files = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...collectFiles(full, base));
    else files.push(path.relative(base, full).split(path.sep).join('/'));
  }
  return files;
}

/**
 * 模板唯一入参：RenderData@1（SiteData + collections）。
 * 构建期把入参临时写入 render-data.json 供 Astro 编译；结束后还原，运行数据不被构建污染。
 */
export function build(renderData, out) {
  if (!renderData || renderData.contractVersion !== '1.5' || !renderData.site || !Array.isArray(renderData.collections)) {
    throw new Error('template build expects RenderData@1 (contractVersion "1.5")');
  }
  mkdirSync(out, { recursive: true });
  const prev = existsSync(renderPath) ? readFileSync(renderPath, 'utf8') : null;
  writeFileSync(renderPath, JSON.stringify(renderData, null, 2));
  try {
    const dist = runAstro({ PREVIEW: 'false' });
    const pages = collectFiles(dist).filter((f) => f.endsWith('.html'));
    for (const rel of pages) {
      const target = path.join(out, rel);
      mkdirSync(path.dirname(target), { recursive: true });
      cpSync(path.join(dist, rel), target);
    }
    return pages;
  } finally {
    if (prev !== null) writeFileSync(renderPath, prev);
    else rmSync(renderPath, { force: true });
  }
}

export function defaultRenderFile() {
  return renderPath;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const renderArg = arg(process.argv, '--render');
  const outArg = arg(process.argv, '--out') ?? path.resolve('dist');
  if (arg(process.argv, '--site')) {
    throw new Error('--site is no longer a template build input; use --render with RenderData');
  }
  const renderFile = renderArg ?? renderPath;
  const renderData = JSON.parse(readFileSync(renderFile, 'utf8'));
  const written = build(renderData, outArg);
  console.log(JSON.stringify({ ok: true, pages: written }));
}
