import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { renderPage } from '@safari-systems-studio/template-engine';
import { manifest, render, pagesFor, withSlug } from './index.ts';

const url = import.meta.url;

function readBundle(argv) {
  const idx = argv.indexOf('--bundle');
  if (idx === -1 || !argv[idx + 1]) throw new Error('usage: build --bundle <bundle.json> --out <dir>');
  return JSON.parse(readFileSync(argv[idx + 1], 'utf8'));
}

function outDir(argv) {
  const idx = argv.indexOf('--out');
  if (idx === -1 || !argv[idx + 1]) throw new Error('usage: build --bundle <bundle.json> --out <dir>');
  return argv[idx + 1];
}

export function build(bundle, out) {
  mkdirSync(out, { recursive: true });
  const written = [];
  for (const page of pagesFor(bundle)) {
    const target = path.join(out, page.path);
    mkdirSync(path.dirname(target), { recursive: true });
    const source = page.slug ? withSlug(bundle, page.slug) : bundle;
    const { html } = renderPage(manifest, source, page.pageId, (ctx) => render(ctx, false));
    writeFileSync(target, html);
    written.push(page.path);
  }
  return written;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === url) {
  const hasArgs = process.argv.includes('--bundle');
  // 无参数时也产出可运行空站点，供 turbo build 自检；契约调用必须显式传 bundle
  let bundle;
  let out;
  if (hasArgs) {
    bundle = readBundle(process.argv);
    out = outDir(process.argv);
  } else {
    const { emptyBundle } = await import('@safari-systems-studio/schema');
    bundle = emptyBundle();
    out = path.resolve('dist');
  }
  const written = build(bundle, out);
  console.log(JSON.stringify({ ok: true, pages: written }));
}
