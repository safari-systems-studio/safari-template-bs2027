import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { bundleToPayload } from './to-payload.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const astroDir = path.join(root, 'astro');
const payloadPath = path.join(astroDir, 'src/data/payload.json');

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

export function build(bundle, out, values = {}) {
  mkdirSync(out, { recursive: true });
  writeFileSync(payloadPath, JSON.stringify(bundleToPayload(bundle, values), null, 2));
  const dist = runAstro({ PREVIEW: 'false' });
  for (const rel of collectFiles(dist)) {
    const target = path.join(out, rel);
    mkdirSync(path.dirname(target), { recursive: true });
    cpSync(path.join(dist, rel), target);
  }
  return collectFiles(dist).filter((f) => f.endsWith('.html'));
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const bundleArg = arg(process.argv, '--bundle');
  const outArg = arg(process.argv, '--out');
  let bundle;
  let out;
  if (bundleArg && outArg) {
    bundle = JSON.parse(readFileSync(bundleArg, 'utf8'));
    out = outArg;
  } else {
    const { emptyBundle } = await import('@safari-systems-studio/schema');
    bundle = emptyBundle();
    out = path.resolve('dist');
  }
  const written = build(bundle, out);
  console.log(JSON.stringify({ ok: true, pages: written }));
}
