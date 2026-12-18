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

export function getDestinations(): ItemWithSlug[] {
  return withSlug(siteData.collections.find((c) => c.id === 'destinations')?.items ?? []);
}

export function getPackages(): ItemWithSlug[] {
  return withSlug(siteData.collections.find((c) => c.id === 'packages')?.items ?? []);
}

/** 唯一的 section 查找入口；缺 section 是非法 SiteData，直接报错而不是静默降级 */
export function getSection(
  pageId: string,
  sectionType: Section['type'],
  occurrence = 0,
): Section {
  const section = siteData.pages.find((p) => p.id === pageId)
    ?.sections.filter((s) => s.type === sectionType)[occurrence];
  if (!section) throw new Error(`Missing section ${pageId}.${sectionType}[${occurrence}]`);
  return section;
}
