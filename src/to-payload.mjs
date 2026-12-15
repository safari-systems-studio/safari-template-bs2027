import { readFileSync } from 'node:fs';

/** 系统分配的 section 稳定 ID（与 workspace fixture 同源生成） */
const sectionIds = JSON.parse(
  readFileSync(new URL('./section-ids.json', import.meta.url), 'utf8'),
);
/** workspace 里的完整集合数据，保证每个记录都有可预览的详情页 */
const defaultCollections = JSON.parse(
  readFileSync(new URL('./default-collections.json', import.meta.url), 'utf8'),
);
/** workspace chrome 数据，供 Frame 字段渲染初始值 */
const defaultChrome = JSON.parse(
  readFileSync(new URL('./default-chrome.json', import.meta.url), 'utf8'),
);

/** bundle 数据优先，缺失的记录用默认集合补齐（按 slug 去重） */
function withDefaults(fromBundle, defaults) {
  const seen = new Set(fromBundle.map((d) => d.data.slug));
  return [...fromBundle, ...defaults.filter((d) => !seen.has(d.data.slug))];
}

/** 把 ContentBundle (schema 0.2) 转成 Astro 组件期望的 site payload */
export function bundleToPayload(bundle, values = {}) {
  // pageOverrides 里 pageId='home' 的 values.company 是 workspace 编辑的真实公司数据
  const homeOverride = (bundle.pageOverrides ?? [])
    .filter((o) => o.deletedAt === null && o.pageId === 'home')
    .sort((a, b) => b.updatedAt - a.updatedAt)[0];
  const mergedValues = { ...(homeOverride?.values ?? {}), ...values };
  const company = mergedValues.company ?? {
    brandName: 'Balbina Safari',
    tagline: 'The Safari of Your Dreams',
    domain: 'balbinasafari.com',
    description: 'Tanzania\'s premier tailor-made safari operator.',
    phone: '+255 653 486 509',
    registeredIn: 'Arusha, Tanzania',
    socialMedia: {},
    values: [],
    stats: [],
  };

  const destinations = withDefaults((bundle.items ?? [])
    .filter((i) => i.deletedAt === null)
    .map((i) => ({
      data: {
        name: i.name,
        slug: i.slug,
        tagline: i.tagline ?? '',
        cardImage: i.cardImage ?? i.heroImage ?? '/images/photos/serengeti-card.jpg',
        heroImage: i.heroImage ?? '',
        imageAlt: i.imageAlt ?? i.name,
        location: i.location ?? i.category,
        description: i.description,
        highlights: i.highlights ?? [],
        bestSeason: i.bestSeason ?? '',
        featured: i.featured ?? true,
        order: i.order ?? 10,
      },
    })), defaultCollections.destinations ?? []);

  const packages = withDefaults((bundle.packages ?? [])
    .filter((p) => p.deletedAt === null)
    .map((p) => ({
      data: {
        title: p.title,
        slug: p.slug,
        tagline: p.tagline ?? '',
        duration: `${p.days} Days`,
        price: p.price ?? '',
        cardImage: p.cardImage ?? p.heroImage ?? '/images/photos/journey-northern-circuit.jpg',
        heroImage: p.heroImage ?? '',
        imageAlt: p.imageAlt ?? p.title,
        overview: p.overview ?? p.body,
        highlights: p.highlights ?? [],
        itinerary: p.itinerary ?? [],
        includes: p.includes ?? [],
        excludes: p.excludes ?? [],
        featured: p.featured ?? true,
        order: p.order ?? 10,
      },
    })), defaultCollections.packages ?? []);

  // Frame / globals 默认值（workspace 编辑后由写回通道覆盖）
  mergedValues.frame = {
    ...structuredClone(defaultChrome),
    headerCta: defaultChrome.header?.cta?.label ?? 'Plan Your Safari',
    footerDescription: defaultChrome.footer?.description ?? company.description ?? '',
    copyright: defaultChrome.copyright?.text ?? `© ${new Date().getFullYear()} ${company.brandName ?? 'Balbina Safari'}. All rights reserved.`,
    nav: (defaultChrome.header?.nav ?? []).map((n) => n.label),
    ...(mergedValues.frame ?? {}),
  };
  company.phone = company.phone ?? '+255 653 486 509';
  company.whatsapp = company.whatsapp ?? '+255 653 486 509';
  company.email = company.email ?? 'info@balbinasafari.com';

  return { company, destinations, packages, values: mergedValues, sectionIds };
}
