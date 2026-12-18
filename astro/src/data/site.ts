import siteJson from './site.json';
import type { CollectionItem, Section, SiteData } from '@safari-systems-studio/template-engine';

/** 唯一真源：SiteData。workspace 编辑后经 /__site 写回本文件，Astro HMR 重建。 */
export const siteData = siteJson as SiteData;

/** 所有 section 组件共用的唯一 Props 形状。TItem 只区分集合数据，不区分 section 类型。 */
export interface SectionProps<TItem = CollectionItem> {
  pageId: string;
  section: Section;
  items?: TItem[];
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

const collectionsById = new Map(siteData.collections.map((collection) => [collection.id, collection]));

function getCollectionItems(id: string): CollectionItem[] {
  const items = collectionsById.get(id)?.items;
  if (!items) throw new Error(`Missing collection ${id}`);
  return items;
}

export function getDestinations(): ItemWithSlug[] {
  return withSlug(getCollectionItems('destinations'));
}

export function getPackages(): ItemWithSlug[] {
  return withSlug(getCollectionItems('packages'));
}

/** 一次性索引：查表确定性强，不依赖遍历顺序，也不丢 section 的文档顺序 */
const sectionsByPage = new Map<string, Map<Section['type'], Section[]>>();

for (const page of siteData.pages) {
  const byType = new Map<Section['type'], Section[]>();
  for (const section of page.sections) {
    const list = byType.get(section.type) ?? [];
    list.push(section);
    byType.set(section.type, list);
  }
  sectionsByPage.set(page.id, byType);
}

/** 唯一的 section props 入口；缺 section 是非法 SiteData，直接报错而不是静默降级 */
export function getSectionProps<TItem = CollectionItem>(
  pageId: string,
  sectionType: Section['type'],
  occurrence = 0,
  items?: TItem[],
): SectionProps<TItem> {
  const section = sectionsByPage.get(pageId)?.get(sectionType)?.[occurrence];
  if (!section) throw new Error(`Missing section ${pageId}.${sectionType}[${occurrence}]`);
  return { pageId, section, items };
}
