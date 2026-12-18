import siteJson from './site.json';
import type { Section, SiteData } from '@safari-systems-studio/template-engine';

/** 唯一真源：SiteData。workspace 编辑后经 /__site 写回本文件，Astro HMR 重建。 */
export const site = siteJson as SiteData;

export function getSite(): SiteData { return site; }

/** 兼容名：组件统一从 SiteData.globals 读（不再有 company 中间格式） */
export function getCompany(): Record<string, any> {
  return site.globals as Record<string, any>;
}

/** 归一化：SiteData 的 slug 在顶层，组件统一读 data.slug */
function withSlug(items: any[]) {
  return items.map((i) => ({ ...i, data: { ...i.data, slug: i.data?.slug ?? i.slug } }));
}

export function getDestinations() {
  return withSlug(site.collections.find((c) => c.id === 'destinations')?.items ?? []);
}

export function getPackages() {
  return withSlug(site.collections.find((c) => c.id === 'packages')?.items ?? []);
}

export function value(key: string, fallback = ''): string {
  const v = (site.globals as any)[key];
  return v === undefined || v === null ? fallback : String(v);
}

/** chrome 字段按点路径读取（替代 frameValue/frameText/navLabel） */
export function frameText(path: string, fallback = ''): string {
  const v = path.split('.').reduce<any>((o, k) => o?.[k], site.chrome);
  return v === undefined || v === null || typeof v === 'object' ? fallback : String(v);
}

export function frameValue(key: string, fallback = ''): string {
  const frame: Record<string, any> = {
    headerCta: (site.chrome as any).header?.cta?.label,
    footerDescription: (site.chrome as any).footer?.description,
    copyright: (site.chrome as any).copyright?.text,
  };
  return frame[key] ?? fallback;
}

export function navLabel(index: number, fallback: string): string {
  return (site.chrome as any).header?.nav?.[index]?.label ?? fallback;
}

/** section 文本直接从 SiteData.pages[].sections[] 读（不再有 values.sections 副本） */
type TextProp = 'eyebrow' | 'title' | 'subtitle' | 'body';

export function sectionText(sectionId: string, prop: TextProp, fallback = ''): string {
  for (const page of site.pages) {
    const sec = page.sections.find((s) => s.id === sectionId);
    const text = sec?.[prop];
    if (text !== undefined) return text;
  }
  return fallback;
}

/** 唯一的 section 查找入口；返回具体 Section 类型，同类型多区块显式传 occurrence */
export function getSection<T extends Section['type']>(
  pageId: string,
  type: T,
  occurrence = 0,
): Extract<Section, { type: T }> | undefined {
  const page = site.pages.find((p) => p.id === pageId);
  return page?.sections.filter(
    (s): s is Extract<Section, { type: T }> => s.type === type,
  )[occurrence];
}

export function sectionFieldId(pageId: string, sectionType: Section['type'], occurrence = 0): string {
  const sec = getSection(pageId, sectionType, occurrence);
  return sec ? `${pageId}.${sec.id}` : '';
}

export function sectionRawId(pageId: string, sectionType: Section['type'], occurrence = 0): string {
  return getSection(pageId, sectionType, occurrence)?.id ?? '';
}
