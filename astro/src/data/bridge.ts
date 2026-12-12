/** 编辑桥接：preview 模式输出 data-field，发布模式输出空对象 */
const preview = typeof process !== 'undefined' && process.env?.PREVIEW === 'true';

export function isPreview(): boolean {
  return preview;
}

export function getFieldAttrs(id: string): Record<string, string> {
  return preview ? { 'data-field': id } : {};
}
