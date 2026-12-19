import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const astroDir = path.join(root, 'astro');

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
 * 入参写到临时文件，经 SF_RENDER_DATA_FILE 注入 virtual module；不污染模板工作树。
 */
export function build(renderData, out) {
  if (!renderData || renderData.contractVersion !== '1.5' || !renderData.site || !Array.isArray(renderData.collections)) {
    throw new Error('template build expects RenderData@1 (contractVersion "1.5")');
  }
  mkdirSync(out, { recursive: true });

  const work = mkdtempSync(path.join(tmpdir(), 'sf-render-'));
  const renderFile = path.join(work, 'render-data.json');
  writeFileSync(renderFile, JSON.stringify(renderData, null, 2));

  try {
    const dist = runAstro({ PREVIEW: 'false', SF_RENDER_DATA_FILE: renderFile });
    const pages = collectFiles(dist).filter((f) => f.endsWith('.html'));
    for (const rel of pages) {
      const target = path.join(out, rel);
      mkdirSync(path.dirname(target), { recursive: true });
      cpSync(path.join(dist, rel), target);
    }
    return pages;
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const renderArg = arg(process.argv, '--render');
  const outArg = arg(process.argv, '--out') ?? path.resolve('dist');
  if (arg(process.argv, '--site')) {
    throw new Error('--site is no longer a template build input; use --render with RenderData');
  }
  if (!renderArg) throw new Error('missing --render <render-data.json>');
  const renderData = JSON.parse(readFileSync(renderArg, 'utf8'));
  const written = build(renderData, outArg);
  console.log(JSON.stringify({ ok: true, pages: written }));
}
