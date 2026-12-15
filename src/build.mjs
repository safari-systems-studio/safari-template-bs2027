import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const astroDir = path.join(root, 'astro');
const sitePath = path.join(astroDir, 'src/data/site.json');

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
 * 模板唯一入参：SiteData@1。
 * 构建期把入参临时写入 site.json 供 Astro 编译；结束后还原，运行数据不被构建污染。
 */
export function build(site, out) {
  if (!site || site.contractVersion !== '1.0') {
    throw new Error('template build expects SiteData@1 (contractVersion "1.0")');
  }
  mkdirSync(out, { recursive: true });
  const prev = existsSync(sitePath) ? readFileSync(sitePath, 'utf8') : null;
  writeFileSync(sitePath, JSON.stringify(site, null, 2));
  try {
    const dist = runAstro({ PREVIEW: 'false' });
    for (const rel of collectFiles(dist)) {
      const target = path.join(out, rel);
      mkdirSync(path.dirname(target), { recursive: true });
      cpSync(path.join(dist, rel), target);
    }
    return collectFiles(dist).filter((f) => f.endsWith('.html'));
  } finally {
    if (prev !== null) writeFileSync(sitePath, prev);
    else rmSync(sitePath, { force: true });
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const siteArg = arg(process.argv, '--site');
  const outArg = arg(process.argv, '--out') ?? path.resolve('dist');
  const site = siteArg
    ? JSON.parse(readFileSync(siteArg, 'utf8'))
    : JSON.parse(readFileSync(sitePath, 'utf8'));
  const written = build(site, outArg);
  console.log(JSON.stringify({ ok: true, pages: written }));
}
