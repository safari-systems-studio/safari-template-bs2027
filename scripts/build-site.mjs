import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readCollectionFixtures } from './read-collections.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fragmentDir = path.join(root, 'astro/src/data/site');
const fixtureDir = path.join(root, 'astro/src/data/fixtures/collections');
const contractVersion = '1.5';
const fragmentNames = ['globals', 'layout', 'tokens', 'pages'];

const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
const site = {
  contractVersion,
  ...Object.fromEntries(fragmentNames.map((name) => [name, readJson(path.join(fragmentDir, `${name}.json`))])),
};
const collections = readCollectionFixtures(fixtureDir);

console.log(JSON.stringify({
  ok: true,
  contractVersion: site.contractVersion,
  fragments: fragmentNames.length,
  collections: collections.length,
  ids: collections.map((c) => c.id),
}));
