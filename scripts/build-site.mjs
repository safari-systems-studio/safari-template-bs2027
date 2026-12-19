import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readCollectionFixtures } from './read-collections.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataDir = path.join(root, 'astro/src/data');
const fragmentDir = path.join(dataDir, 'site');
const fixtureDir = path.join(dataDir, 'fixtures/collections');
const siteFile = path.join(dataDir, 'site.json');
const renderFile = path.join(dataDir, 'render-data.json');
const contractVersion = '1.5';

const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
const writeJson = (file, value) => {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
};

const fragmentNames = ['globals', 'layout', 'tokens', 'pages'];
const hasFragments = fragmentNames.every((name) => existsSync(path.join(fragmentDir, `${name}.json`)));

const current = readJson(siteFile);
const site = hasFragments
  ? {
      contractVersion,
      globals: readJson(path.join(fragmentDir, 'globals.json')),
      layout: readJson(path.join(fragmentDir, 'layout.json')),
      tokens: readJson(path.join(fragmentDir, 'tokens.json')),
      pages: readJson(path.join(fragmentDir, 'pages.json')),
    }
  : {
      contractVersion,
      globals: current.globals,
      layout: current.layout,
      tokens: current.tokens,
      pages: current.pages,
    };

if (!hasFragments) {
  for (const name of fragmentNames) writeJson(path.join(fragmentDir, `${name}.json`), site[name]);
}

const collections = readCollectionFixtures(fixtureDir);

writeJson(siteFile, site);
writeJson(renderFile, { contractVersion, site, collections });

console.log(JSON.stringify({
  ok: true,
  siteFile: path.relative(root, siteFile),
  renderFile: path.relative(root, renderFile),
  collections: collections.length,
}));
