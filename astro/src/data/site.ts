import renderDataJson from './render-data.json';
import type {
  BlogItem,
  Collection,
  DestinationItem,
  DetailItem,
  LocalizedText,
  PackageItem,
  RenderData,
  Section,
} from '@safari-systems-studio/template-engine';
import { localizedText } from '@safari-systems-studio/template-engine';

/** 模板渲染真源：SiteData + 外部数据源注入的 collections。 */
const renderData = renderDataJson as RenderData;
export const siteData = renderData.site;
export const collections = renderData.collections;

/** 所有 section 组件共用的唯一 Props 形状；组件用具体 section 类型参数化。 */
export interface SectionProps<T extends Section = Section> {
  pageId: string;
  section: T;
  item?: DetailItem;
}

function getCollection<T extends Collection['id']>(id: T): Extract<Collection, { id: T }> {
  const collection = collections.find((c) => c.id === id);
  if (!collection || collection.id !== id) throw new Error(`Missing collection ${id}`);
  return collection as Extract<Collection, { id: T }>;
}

export function getDestinations(): DestinationItem[] {
  return getCollection('destinations').items;
}

export function getPackages(): PackageItem[] {
  return getCollection('packages').items;
}

export function getBlogPosts(): BlogItem[] {
  return getCollection('blogs').items;
}

export function displayText(value: LocalizedText): string {
  return localizedText(value, siteData.globals.locale);
}

export function displayList(values: LocalizedText[]): string[] {
  return values.map(displayText);
}
