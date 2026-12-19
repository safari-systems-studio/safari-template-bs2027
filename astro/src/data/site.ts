import renderData from 'virtual:sf-render-data';
import type {
  BlogItem,
  Collection,
  CollectionItem,
  DestinationItem,
  DetailItem,
  LocalizedText,
  PackageItem,
  RenderData,
  Section,
} from '@safari-systems-studio/template-engine';
import { localizedText } from '@safari-systems-studio/template-engine';

/** 模板渲染真源：SiteData + 外部数据源注入的 collections。 */
const data = renderData as RenderData;
export const siteData = data.site;
export const collections = data.collections;

function items(id: Collection['id']): CollectionItem[] {
  const collection = collections.find((c) => c.id === id);
  if (!collection || collection.id !== id) throw new Error(`Missing collection ${id}`);
  return collection.items;
}

export const destinations = items('destinations') as DestinationItem[];
export const packages = items('packages') as PackageItem[];
export const blogs = items('blogs') as BlogItem[];

/** 所有 section 组件共用的唯一 Props 形状；组件用具体 section 类型参数化。 */
export interface SectionProps<T extends Section = Section> {
  pageId: string;
  section: T;
  item?: DetailItem;
}

export function displayText(value: LocalizedText): string {
  return localizedText(value, siteData.globals.locale);
}

export function displayList(values: LocalizedText[]): string[] {
  return values.map(displayText);
}
