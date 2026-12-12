import { renderMarkdown, parseManifest, type RenderContext } from '@safari-systems-studio/template-engine';
import manifestJson from '../template.manifest.json' with { type: 'json' };

export const manifest = parseManifest(manifestJson);
const fieldAttribute = manifest.contract.output.fieldAttribute;

function esc(value: unknown): string {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

/** 编辑态标记：仅 preview 模式输出，字段 ID 遵循 manifest 声明的属性名 */
function field(id: string, preview: boolean): string {
  return preview ? ` ${fieldAttribute}="${esc(id)}"` : '';
}

function cssVars(ctx: RenderContext): string {
  const styles = ctx.styles as Record<string, string>;
  return `--accent:${esc(styles.accent ?? '#8a6d3b')};--surface:${esc(styles.surface ?? '#f6f3ec')};--ink:${esc(styles.ink ?? '#23211d')}`;
}

/** 编辑桥接脚本与蓝框样式：独立于设计令牌，不进 DTCG 门禁 */
function editorBridge(): string {
  return `<style>
.sf-editor [${fieldAttribute}]{cursor:pointer;transition:outline .1s,background .1s}
.sf-editor [${fieldAttribute}]:hover{outline:1px dashed var(--sf-editor-hint);outline-offset:2px}
.sf-editor [${fieldAttribute}].hl{outline:2px solid var(--sf-editor-focus);outline-offset:2px;background:var(--sf-editor-fill)}
</style>
<script is:inline>
(() => {
  const post = (type, payload = {}) => {
    if (window.parent !== window) window.parent.postMessage({ source: 'sf-template', type, ...payload }, '*');
  };
  const select = (t) => t instanceof Element ? t.closest('[${fieldAttribute}]') : null;
  document.addEventListener('click', (e) => {
    const f = select(e.target);
    if (f) { e.preventDefault(); e.stopPropagation(); post('field-select', { fieldId: f.getAttribute('${fieldAttribute}') }); }
    else post('blank-click');
  });
  document.addEventListener('mouseover', (e) => { const f = select(e.target); if (f) post('field-hover', { fieldId: f.getAttribute('${fieldAttribute}') }); });
  document.addEventListener('mouseout', () => post('field-hover', { fieldId: null }));
  window.addEventListener('message', (e) => {
    const d = e.data;
    if (!d || d.source !== 'sf-workspace') return;
    if (d.type === 'set-field') {
      document.querySelectorAll('.hl').forEach((el) => el.classList.remove('hl'));
      if (d.fieldId) document.querySelectorAll('[${fieldAttribute}]').forEach((el) => {
        if (el.getAttribute('${fieldAttribute}') === d.fieldId) el.classList.add('hl');
      });
    }
  });
  post('ready');
})();
</script>`;
}

function shell(ctx: RenderContext, title: string, body: string, preview: boolean): string {
  const editorVars = '--sf-editor-focus:#3b82f6;--sf-editor-hint:#93c5fd;--sf-editor-fill:rgba(59,130,246,.08)';
  return `<!doctype html>
<html lang="en" class="${preview ? 'sf-editor' : ''}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<style>
:root{${cssVars(ctx)};${preview ? editorVars : ''}}
*{box-sizing:border-box}body{margin:0;font-family:system-ui,sans-serif;color:var(--ink);background:var(--surface)}
header{border-bottom:1px solid var(--ink);padding:16px 24px;display:flex;gap:24px;align-items:baseline}
header strong{font-size:18px}header span{font-size:13px;opacity:.7}
main{max-width:920px;margin:0 auto;padding:32px 24px}
h1{font-size:32px;margin:0 0 8px}h2{font-size:20px;margin:32px 0 12px}
.kicker{font-size:12px;text-transform:uppercase;letter-spacing:.12em;color:var(--accent)}
.card{border:1px solid var(--ink);padding:14px 16px;margin:8px 0}
a{color:var(--accent)}
</style>${preview ? editorBridge() : ''}</head><body>
<header><strong${field('brand', preview)}>${esc(ctx.values.brand ?? 'SafariFlow')}</strong><span${field('tagline', preview)}>${esc(ctx.values.tagline ?? '')}</span></header>
<main>${body}</main></body></html>`;
}

function listSection(title: string, entries: { label: string; href: string; fieldId: string }[], preview: boolean): string {
  return `<h2${field('list.title', preview)}>${esc(title)}</h2>${entries
    .map((e) => `<div class="card"><a${field(e.fieldId, preview)} href="${esc(e.href)}">${esc(e.label)}</a></div>`)
    .join('')}`;
}

/** 渲染实现：preview=true 时输出编辑标记与桥接，发布时不输出任何编辑器痕迹 */
export function render(context: RenderContext, preview = false): string {
  const { pageId, bundle, values } = context;
  if (pageId === 'home') {
    const packages = bundle.packages
      .filter((p) => p.deletedAt === null)
      .map((p) => ({ label: `${p.title} · ${p.days}d`, href: `/packages/${encodeURIComponent(p.slug)}/`, fieldId: `packages.${p.slug}` }));
    return shell(context, String(values.title ?? 'Home'), `<p class="kicker"${field('hero.kicker', preview)}>${esc(values.kicker ?? '')}</p>
<h1${field('hero.title', preview)}>${esc((values.hero as { title?: string } | undefined)?.title ?? values.title ?? 'Home')}</h1>
${listSection(String(values.packagesTitle ?? 'Packages'), packages, preview)}`, preview);
  }
  if (pageId === 'blog-list') {
    const blogs = bundle.blogs
      .filter((b) => b.deletedAt === null && b.published)
      .map((b) => ({ label: b.title, href: `/blogs/${encodeURIComponent(b.slug)}/`, fieldId: `blogs.${b.slug}` }));
    return shell(context, 'Journal', `<h1>Journal</h1>${listSection('Articles', blogs, preview)}`, preview);
  }
  if (pageId === 'blog-detail') {
    const slug = String(values.slug ?? '');
    const blog = bundle.blogs.find((b) => b.slug === slug && b.deletedAt === null);
    return shell(context, blog?.title ?? 'Article', `<h1${field('blog.title', preview)}>${esc(blog?.title ?? 'Article')}</h1>
${blog ? `<div${field('blog.body', preview)}>${renderMarkdown(blog.body)}</div>` : '<p>Not found</p>'}`, preview);
  }
  if (pageId === 'item-list') {
    const items = bundle.items
      .filter((i) => i.deletedAt === null)
      .map((i) => ({ label: `${i.name} · ${i.category}`, href: '#', fieldId: `items.${i.slug}` }));
    return shell(context, 'Resources', `<h1>Resources</h1>${listSection('Items', items, preview)}`, preview);
  }
  if (pageId === 'package-list') {
    const packages = bundle.packages
      .filter((p) => p.deletedAt === null)
      .map((p) => ({ label: `${p.title} · ${p.days}d`, href: '#', fieldId: `packages.${p.slug}` }));
    return shell(context, 'Packages', `<h1>Packages</h1>${listSection('Packages', packages, preview)}`, preview);
  }
  return shell(context, String(values.title ?? pageId), `<h1${field('title', preview)}>${esc(values.title ?? pageId)}</h1>`, preview);
}

/** 页面路由由模板契约决定，主程序不需要知道模板有多少页 */
export function pagesFor(bundle: import('@safari-systems-studio/schema').ContentBundle): { path: string; pageId: string; slug: string }[] {
  const pages = [{ path: 'index.html', pageId: 'home', slug: '' }];
  for (const blog of bundle.blogs.filter((b) => b.deletedAt === null && b.published)) {
    pages.push({ path: `blogs/${blog.slug}/index.html`, pageId: 'blog-detail', slug: blog.slug });
  }
  pages.push({ path: 'blogs/index.html', pageId: 'blog-list', slug: '' });
  pages.push({ path: 'items/index.html', pageId: 'item-list', slug: '' });
  pages.push({ path: 'packages/index.html', pageId: 'package-list', slug: '' });
  return pages;
}

export function withSlug(bundle: import('@safari-systems-studio/schema').ContentBundle, slug: string): import('@safari-systems-studio/schema').ContentBundle {
  const override = {
    id: 'template-page',
    pageId: 'blog-detail',
    values: { slug },
    updatedAt: Date.now(),
    deletedAt: null as null,
  };
  return {
    ...bundle,
    pageOverrides: [...bundle.pageOverrides.filter((o) => o.pageId !== 'blog-detail'), override],
  };
}
