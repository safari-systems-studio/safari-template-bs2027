import siteJson from './site.json';
import type { CollectionItem, Page, Section, SiteData } from '@safari-systems-studio/template-engine';

/** 唯一真源：SiteData。workspace 编辑后经 /__site 写回本文件，Astro HMR 重建。 */
export const siteData = siteJson as SiteData;

export interface DetailItineraryDay {
  day?: string;
  title?: string;
  description?: string;
}

export interface DetailItem {
  id?: string;
  slug?: string;
  name?: string;
  title?: string;
  tagline?: string;
  location?: string;
  description?: string;
  overview?: string;
  content?: string;
  excerpt?: string;
  highlights?: string[];
  heroImage?: string;
  cardImage?: string;
  imageAlt?: string;
  duration?: string;
  price?: string;
  bestSeason?: string;
  itinerary?: DetailItineraryDay[];
  includes?: string[];
  excludes?: string[];
  accommodation?: string;
  suitableFor?: string[];
  destinations?: string[];
  author?: string;
  publishedAt?: string;
  tags?: string[];
  category?: string;
}

/** 所有 section 组件共用的唯一 Props 形状。 */
export interface SectionProps {
  pageId: string;
  section: Section;
  item?: DetailItem;
}

export interface PageView extends Page {
  id: string;
  layoutProps: { title: string; description?: string; image?: string };
}

/** pages 是对象映射，pageId 就是 key；缺页面是非法 SiteData */
export function getPage(pageId: string): PageView {
  const page = siteData.pages[pageId];
  if (!page) throw new Error(`Missing page ${pageId}`);
  return {
    id: pageId,
    ...page,
    layoutProps: {
      title: page.title,
      description: page.description,
      image: page.image,
    },
  };
}

/** 归一化：SiteData 的 slug 在顶层，组件统一读 data.slug */
type ItemWithSlug = CollectionItem & { data: CollectionItem['data'] & { slug: string } };

function withSlug(items: CollectionItem[]): ItemWithSlug[] {
  return items.map((i) => ({
    ...i,
    data: {
      ...i.data,
      slug: typeof i.data?.slug === 'string' ? i.data.slug : i.slug,
    },
  }));
}

export function getCollectionItems(id: string): CollectionItem[] {
  const items = siteData.collections.find((c) => c.id === id)?.items;
  if (!items) throw new Error(`Missing collection ${id}`);
  return items;
}

export function getDestinations(): ItemWithSlug[] {
  return withSlug(getCollectionItems('destinations'));
}

export function getPackages(): ItemWithSlug[] {
  return withSlug(getCollectionItems('packages'));
}

/** 唯一的 section props 入口；缺 section 是非法 SiteData，直接报错而不是静默降级 */
export function getSectionProps(
  pageId: string,
  sectionType: Section['type'],
  occurrence = 0,
  item?: DetailItem,
): SectionProps {
  const section = siteData.pages[pageId]?.sections.filter((s) => s.type === sectionType)[occurrence];
  if (!section) throw new Error(`Missing section ${pageId}.${sectionType}[${occurrence}]`);
  return { pageId, section, item };
}
