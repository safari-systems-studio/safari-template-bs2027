import siteJson from './site.json';
import type {
  BlogItem,
  Collection,
  DestinationItem,
  DetailItem,
  LocalizedText,
  PackageItem,
  Section,
  SiteData,
} from '@safari-systems-studio/template-engine';
import { localizedText } from '@safari-systems-studio/template-engine';

/** 唯一真源：SiteData。workspace 编辑后经 /__site 写回本文件，Astro HMR 重建。 */
export const siteData = siteJson as SiteData;

/** 所有 section 组件共用的唯一 Props 形状。 */
export interface SectionProps {
  pageId: string;
  section: Section;
  item?: DetailItem;
}

function getCollection<T extends Collection['id']>(id: T): Extract<Collection, { id: T }> {
  const collection = siteData.collections.find((c) => c.id === id);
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
  return getCollection('blog').items;
}

export function displayText(value: LocalizedText): string {
  return localizedText(value, siteData.globals.locale);
}

export function displayList(values: LocalizedText[]): string[] {
  return values.map(displayText);
}
