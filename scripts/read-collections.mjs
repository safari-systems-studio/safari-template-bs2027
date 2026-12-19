import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

function singular(id) {
  if (id.endsWith('ies')) return `${id.slice(0, -3)}y`;
  if (id.endsWith('ses')) return id.slice(0, -2);
  if (id.endsWith('s')) return id.slice(0, -1);
  return id;
}

/** 文件名即 collection id；文件内容只放 items 数组，元数据由文件名派生。 */
export function readCollectionFixtures(dir) {
  return readdirSync(dir)
    .filter((file) => file.endsWith('.json'))
    .sort()
    .map((file) => {
      const id = path.basename(file, '.json');
      const items = JSON.parse(readFileSync(path.join(dir, file), 'utf8'));
      if (!Array.isArray(items)) throw new Error(`${file} must contain an array of collection items`);
      return { id, name: singular(id), pluralName: id, items };
    });
}
