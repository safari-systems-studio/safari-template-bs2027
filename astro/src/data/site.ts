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

/**
 * grid section 的 collection 绑定解析：
 * - collectionId 指定用哪个集合（缺省回退 fallback）
 * - itemIds 指定显示哪些项及次序（空=全部，按集合原序）
 */
export function resolveCollectionItems<T extends CollectionItem>(
  collectionId: string | undefined,
  itemIds: string[] | undefined,
  fallback: T[],
): T[] {
  if (!collectionId) return fallback;
  const collection = collections.find((c) => c.id === collectionId);
  if (!collection) return fallback;
  const all = collection.items as T[];
  if (!itemIds?.length) return all;
  return itemIds
    .map((id) => all.find((item) => item.id === id))
    .filter((item): item is T => Boolean(item));
}

/** 通用 grid 渲染配置：collectionId → 字段映射（切换 collection 时按实际数据源选配置） */
export interface GridItemConfig {
  hrefPrefix: string;
  imageField: string;
  titleField: string;
  subtitleField?: string;
  overlineField?: string;
  metaFields?: { field: string; style: 'gold' | 'dark' }[];
  layout: 'overlay' | 'card';
}
export const GRID_CONFIG: Record<string, GridItemConfig> = {
  destinations: {
    hrefPrefix: '/destinations', imageField: 'cardImage', titleField: 'name',
    subtitleField: 'tagline', overlineField: 'location', layout: 'overlay',
  },
  packages: {
    hrefPrefix: '/packages', imageField: 'cardImage', titleField: 'title',
    subtitleField: 'tagline', overlineField: 'duration',
    metaFields: [{ field: 'price', style: 'dark' }], layout: 'card',
  },
  blogs: {
    hrefPrefix: '/blog', imageField: 'coverImage', titleField: 'title',
    subtitleField: 'excerpt', layout: 'card',
  },
};
/** 字段可能不存在或为 LocalizedText，安全取文本 */
export function safeText(item: any, path: string): string {
  const v = path.split('.').reduce((o: any, k) => o?.[k], item?.data);
  if (v == null) return '';
  if (Array.isArray(v)) return String(v[0] ?? '');
  return String(v);
}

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
