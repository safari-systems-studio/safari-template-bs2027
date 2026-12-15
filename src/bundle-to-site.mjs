import { writeFileSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const siteFile = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../astro/src/data/site.json');

/**
 * 构建期 adapter：ContentBundle → SiteData（单向）。
 * 基准是唯一真源 site.json；bundle 只 overlay 动态集合。
 * 输出与 workspace 写回的是同一种格式：SiteData。
 */
export function bundleToPayload(bundle, values = {}) {
  const site = JSON.parse(readFileSync(siteFile, 'utf8'));

  // SiteData 的 slug 在 item 顶层，模板组件读 data.slug —— 统一补齐
  for (const coll of site.collections) {
    for (const item of coll.items) {
      if (item.data && item.slug) item.data.slug = item.slug;
    }
  }

  const items = (bundle.items ?? []).filter((i) => i.deletedAt === null);
  const packages = (bundle.packages ?? []).filter((p) => p.deletedAt === null);

  if (items.length) {
    const coll = site.collections.find((c) => c.id === 'destinations');
    if (coll) {
      // bundle 数据优先：同 slug 覆盖 baseline，新 slug 追加
      const extras = items
        .filter((i) => i.slug && i.name)
        .map((i) => ({
          id: i.id,
          slug: i.slug,
          data: {
            ...coll.items[0]?.data,
            name: i.name, slug: i.slug, tagline: i.tagline ?? '',
            description: i.description ?? '', location: i.location ?? i.category,
            cardImage: i.cardImage ?? i.heroImage ?? '', heroImage: i.heroImage ?? '',
            imageAlt: i.imageAlt ?? i.name, highlights: i.highlights ?? [],
            bestSeason: i.bestSeason ?? '', featured: i.featured ?? true, order: i.order ?? 10,
          },
        }));
      coll.items = [...extras, ...coll.items.filter((x) => !extras.some((e) => e.slug === x.slug))];
    }
  }

  if (packages.length) {
    const coll = site.collections.find((c) => c.id === 'packages');
    if (coll) {
      const extras = packages
        .filter((p) => p.slug && p.title)
        .map((p) => ({
          id: p.id,
          slug: p.slug,
          data: {
            ...coll.items[0]?.data,
            title: p.title, slug: p.slug, tagline: p.tagline ?? '',
            duration: `${p.days} Days`, price: p.price ?? '',
            cardImage: p.cardImage ?? p.heroImage ?? '', heroImage: p.heroImage ?? '',
            imageAlt: p.imageAlt ?? p.title, overview: p.overview ?? p.body ?? '',
            highlights: p.highlights ?? [], featured: p.featured ?? true, order: p.order ?? 10,
          },
        }));
      coll.items = [...extras, ...coll.items.filter((x) => !extras.some((e) => e.slug === x.slug))];
    }
  }

  // values 覆盖 globals 同名键（build 传入的 pageOverride values）
  Object.assign(site.globals, values.company ?? {});
  for (const [k, v] of Object.entries(values)) {
    if (k !== 'company' && k in site.globals) (site.globals)[k] = v;
  }
  return site;
}

/** 写唯一站点文件 */
export function writeSite(site, path) {
  writeFileSync(path, JSON.stringify(site, null, 2));
}

export function readSite(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}
