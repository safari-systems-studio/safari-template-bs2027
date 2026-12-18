import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { build } from '../src/build.mjs';

const root = path.resolve(import.meta.dirname, '..');
const manifest = JSON.parse(readFileSync(path.join(root, 'template.manifest.json'), 'utf8'));
const sampleSite = JSON.parse(readFileSync(path.join(root, 'astro/src/data/site.json'), 'utf8'));

describe('template contract (Astro)', () => {
  it('manifest declares versioned contract with SiteData input', () => {
    assert.equal(manifest.contract.contractVersion, '1.1');
    assert.equal(manifest.contract.protocolVersion, 'edit-bridge@1');
    assert.equal(manifest.contract.input, 'SiteData@1');
    assert.equal(manifest.contract.output.fieldAttribute, 'data-field');
  });

  it('build command consumes SiteData and writes clean Astro dist', () => {
    const site = structuredClone(sampleSite);
    site.globals.brandName = 'Contract Test Tours';
    const out = mkdtempSync(path.join(tmpdir(), 'sf-tpl-'));
    const written = build(site, out);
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
    const home = readFileSync(path.join(out, 'index.html'), 'utf8');
    assert.match(home, /Contract Test Tours/);

    const homeSections = sampleSite.pages.find((p) => p.id === 'home').sections;
    const valueBody = homeSections.find((s) => s.type === 'valueProps').cards[0].body;
    const stats = homeSections.find((s) => s.type === 'testimonialStats').stats;
    assert.ok(home.includes(valueBody), 'valueProps cards should render from SiteData');
    assert.ok(home.includes(stats[0].value), 'stats should render from SiteData');
    assert.ok(home.includes('View All Destinations'), 'destinations section link should render');
    assert.ok(home.includes('View All Packages'), 'packages section link should render');

    // 构建不得污染模板运行数据
    const after = JSON.parse(readFileSync(path.join(root, 'astro/src/data/site.json'), 'utf8'));
    assert.equal(after.globals.brandName, sampleSite.globals.brandName);
  });

  it('CLI accepts --site input file', async () => {
    const { execFileSync } = await import('node:child_process');
    const work = mkdtempSync(path.join(tmpdir(), 'sf-tpl-cli-'));
    const site = structuredClone(sampleSite);
    site.globals.brandName = 'CLI Site Tours';
    const siteFile = path.join(work, 'site.json');
    writeFileSync(siteFile, JSON.stringify(site));
    const out = path.join(work, 'dist');
    const stdout = execFileSync('node', ['src/build.mjs', '--site', siteFile, '--out', out], { cwd: root, encoding: 'utf8' });
    const result = JSON.parse(stdout.trim().split('\n').pop());
    assert.equal(result.ok, true);
    assert.match(readFileSync(path.join(out, 'index.html'), 'utf8'), /CLI Site Tours/);
  });
});
