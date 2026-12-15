/** 编辑桥接：preview 模式输出 data-field，发布模式输出空对象 */
const preview = typeof process !== 'undefined' && process.env?.PREVIEW === 'true';

export function isPreview(): boolean {
  return preview;
}

export function getFieldAttrs(id: string): Record<string, string> {
  // 无有效前缀时不输出标记，避免生成 .title 这类孤儿 fieldId
  if (!id || id.startsWith('.')) return {};
  return preview ? { 'data-field': id, 'data-slot': id } : {};
}

/** 字段级标记：绑定到具体元素（老版 fieldAttrs 惯例） */
export const fieldAttrs = getFieldAttrs;
