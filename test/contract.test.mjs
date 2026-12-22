import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { build } from '../src/build.mjs';
import { readCollectionFixtures } from '../scripts/read-collections.mjs';

const root = path.resolve(import.meta.dirname, '..');
const manifest = JSON.parse(readFileSync(path.join(root, 'template.manifest.json'), 'utf8'));
const fragmentDir = path.join(root, 'astro/src/data/site');
const fixtureDir = path.join(root, 'astro/src/data/fixtures/collections');
const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));

const site = {
  contractVersion: '1.5',
  globals: readJson(path.join(fragmentDir, 'globals.json')),
  layout: readJson(path.join(fragmentDir, 'layout.json')),
  tokens: readJson(path.join(fragmentDir, 'tokens.json')),
  pages: readJson(path.join(fragmentDir, 'pages.json')),
};
const renderData = {
  contractVersion: '1.5',
  site,
  collections: readCollectionFixtures(fixtureDir),
};

describe('template contract (Astro)', () => {
  it('manifest declares versioned contract with RenderData input', () => {
    assert.equal(manifest.contract.contractVersion, '1.5');
    assert.equal(manifest.contract.protocolVersion, 'edit-bridge@1');
    assert.equal(manifest.contract.input, 'RenderData@1');
    assert.equal(manifest.contract.output.fieldAttribute, 'data-field');
  });

  it('build command consumes RenderData and writes clean Astro dist', () => {
    const input = structuredClone(renderData);
    input.site.globals.brandName = 'Contract Test Tours';
    const out = mkdtempSync(path.join(tmpdir(), 'sf-tpl-'));
    const written = build(input, out);
    const expected = [
      'index.html', 'about/index.html', 'contact/index.html',
      'destinations/index.html', 'packages/index.html',
      'destinations/serengeti/index.html', 'packages/classic-northern-circuit/index.html',
      '404.html',
    ];
    for (const route of expected) {
      assert.ok(written.includes(route), `${route} route missing`);
    }
    for (const route of expected) {
      const page = readFileSync(path.join(out, route), 'utf8');
      assert.match(page, /<!DOCTYPE html>/);
      assert.doesNotMatch(page, /data-field=/, `${route} leaks editor attribute`);
      assert.doesNotMatch(page, /source: 'sf-template'/, `${route} leaks editor bridge`);
    }
    assert.ok(existsSync(path.join(out, 'images/photos/hero.jpg')), 'static images must be copied');
    assert.ok(existsSync(path.join(out, 'favicon.svg')), 'favicon must be copied');
    const home = readFileSync(path.join(out, 'index.html'), 'utf8');
    assert.match(home, /Contract Test Tours/);

    const sections = site.pages.home.sections;
    const valueBody = sections.find((s) => s.type === 'valueProps').cards[0].body;
    const stats = sections.find((s) => s.type === 'testimonialStats').stats;
    assert.ok(home.includes(valueBody), 'valueProps cards should render from SiteData');
    assert.ok(home.includes(stats[0].value), 'stats should render from SiteData');
    assert.ok(home.includes('View All Destinations'), 'destinations section link should render');
    assert.ok(home.includes('View All Packages'), 'packages section link should render');

    const after = readJson(path.join(fragmentDir, 'globals.json'));
    assert.equal(after.brandName, site.globals.brandName);
  });

  it('rejects invalid RenderData before running Astro', () => {
    assert.throws(
      () => build({ contractVersion: '1.5', site: {} }, path.join(tmpdir(), 'sf-invalid-render')),
      /RenderData@1/,
    );
  });

  it('CLI accepts --render input file', async () => {
    const { execFileSync } = await import('node:child_process');
    const work = mkdtempSync(path.join(tmpdir(), 'sf-tpl-cli-'));
    const input = structuredClone(renderData);
    input.site.globals.brandName = 'CLI Site Tours';
    const renderFile = path.join(work, 'render-data.json');
    writeFileSync(renderFile, JSON.stringify(input));
    const out = path.join(work, 'dist');
    const stdout = execFileSync('node', ['src/build.mjs', '--render', renderFile, '--out', out], { cwd: root, encoding: 'utf8' });
    const result = JSON.parse(stdout.trim().split('\n').pop());
    assert.equal(result.ok, true);
    assert.match(readFileSync(path.join(out, 'index.html'), 'utf8'), /CLI Site Tours/);
  });
});
