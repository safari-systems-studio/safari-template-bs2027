import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { collectionFromItems } from '@safari-systems-studio/template-engine';

/** 文件名即 collection id；文件内容只放 items 数组，元数据由文件名派生。 */
export function readCollectionFixtures(dir) {
  return readdirSync(dir)
    .filter((file) => file.endsWith('.json'))
    .sort()
    .map((file) => {
      const id = path.basename(file, '.json');
      const items = JSON.parse(readFileSync(path.join(dir, file), 'utf8'));
      if (!Array.isArray(items)) throw new Error(`${file} must contain an array of collection items`);
      return collectionFromItems(id, items);
    });
}
