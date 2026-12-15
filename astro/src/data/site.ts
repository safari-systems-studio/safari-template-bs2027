import payload from './payload.json';

/** build/preview 时由外壳写入；Astro 组件只读这一处 */
export interface SitePayload {
  company: Record<string, any>;
  destinations: { data: Record<string, any> }[];
  packages: { data: Record<string, any> }[];
  values: Record<string, any>;
  /** 系统分配的 section 稳定 ID，按 页面 -> section type 索引 */
  sectionIds?: Record<string, Record<string, string>>;
}

export const site: SitePayload = payload as SitePayload;

export function getCompany(): Record<string, any> {
  return site.company ?? {};
}

export function getDestinations(): { data: Record<string, any> }[] {
  return site.destinations ?? [];
}

export function getPackages(): { data: Record<string, any> }[] {
  return site.packages ?? [];
}

export function value(key: string, fallback = ''): string {
  const v = site.values?.[key];
  return v === undefined || v === null ? fallback : String(v);
}

/** Frame（站点框架）文案：workspace 写回 values.frame，未写回时用 fallback */
export function frameValue(key: string, fallback = ''): string {
  const v = site.values?.frame?.[key];
  return v === undefined || v === null ? fallback : String(v);
}

/** 导航项文案：按索引从 values.frame.nav 读，未写回时用 fallback */
export function navLabel(index: number, fallback: string): string {
  const nav = site.values?.frame?.nav;
  return Array.isArray(nav) && nav[index] != null ? String(nav[index]) : fallback;
}

/** 按点路径从 values.frame 读任意 chrome 字段（workspace 写回的完整 chrome 对象） */
export function frameText(path: string, fallback = ''): string {
  const v = path.split('.').reduce<any>((o, k) => o?.[k], site.values?.frame);
  return v === undefined || v === null || typeof v === 'object' ? fallback : String(v);
}

/** section 文本：从 values.sections[sectionId][prop] 读，未写回时用 fallback */
export function sectionText(sectionId: string, prop: string, fallback = ''): string {
  const v = site.values?.sections?.[sectionId]?.[prop];
  return v === undefined || v === null ? fallback : String(v);
}

/** 字段级标记前缀：<pageId>.<sectionId>；未配置时返回空串，由 bridge 跳过标记 */
export function sectionFieldId(pageId: string, sectionType: string): string {
  const id = site.sectionIds?.[pageId]?.[sectionType];
  return id ? `${pageId}.${id}` : '';
}

/** section 原始稳定 id（查 values.sections 用） */
export function sectionRawId(pageId: string, sectionType: string): string {
  return site.sectionIds?.[pageId]?.[sectionType] ?? '';
}
