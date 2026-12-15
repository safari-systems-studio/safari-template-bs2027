import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { emptyBundle, newItem, newPackage } from '@safari-systems-studio/schema';
import { manifest } from '../src/index.ts';
import { build } from '../src/build.mjs';
import { bundleToPayload } from '../src/to-payload.mjs';

const sample = {
  ...emptyBundle(),
  items: [newItem({ slug: 'serengeti', name: 'Serengeti', tagline: 'Endless plains', featured: true })],
  packages: [newPackage({ slug: 'northern-circuit', title: 'Northern Circuit', days: 7, body: 'Safari', featured: true, price: 'From $4,500' })],
};

describe('template contract (Astro)', () => {
  it('manifest declares versioned contract', () => {
    assert.equal(manifest.contract.contractVersion, '1.0');
    assert.equal(manifest.contract.protocolVersion, 'edit-bridge@1');
    assert.equal(manifest.contract.output.fieldAttribute, 'data-field');
  });

  it('converts bundle to site payload with rich fields', () => {
    const payload = bundleToPayload(sample);
    // bundle 数据优先，其余记录由默认集合补齐，保证每条记录都有详情页
    assert.equal(payload.destinations[0].data.tagline, 'Endless plains');
    assert.equal(payload.packages[0].data.price, 'From $4,500');
    assert.ok(payload.destinations.some((d) => d.data.slug === 'lake-manyara'));
    assert.ok(payload.packages.some((p) => p.data.slug === 'family-discovery'));
    assert.equal(new Set(payload.destinations.map((d) => d.data.slug)).size, payload.destinations.length);
  });

  it('build command writes clean Astro dist', () => {
    const out = mkdtempSync(path.join(tmpdir(), 'sf-tpl-'));
    const written = build(sample, out);
    const expected = [
      'index.html', 'about/index.html', 'contact/index.html',
      'destinations/index.html', 'packages/index.html',
      'destinations/serengeti/index.html', 'packages/northern-circuit/index.html',
      '404.html',
    ];
    for (const route of expected) {
      assert.ok(written.includes(route), `${route} route missing`);
    }
    const read = (route) => readFileSync(path.join(out, route), 'utf8');
    const html = read('index.html');
    assert.match(html, /<!DOCTYPE html>/);
    assert.match(html, /Serengeti/);
    const expectedText = {
      'about/index.html': /About Balbina Safari/,
      'contact/index.html': /Plan Your Safari/,
      'destinations/index.html': /Destinations/,
      'packages/index.html': /Safari Packages/,
      'destinations/serengeti/index.html': /Serengeti/,
      'packages/northern-circuit/index.html': /Northern Circuit/,
      '404.html': /Page not found/,
    };
    // 发布产物零编辑痕迹：全站逐页检查
    for (const route of expected) {
      const page = read(route);
      assert.match(page, /<!DOCTYPE html>/);
      if (expectedText[route]) assert.match(page, expectedText[route]);
      assert.doesNotMatch(page, /data-field=/);
      assert.doesNotMatch(page, /source: 'sf-template'/);
    }
    // Astro 资源产出
    assert.ok(existsSync(path.join(out, '_astro/index.CMXUT82r.css')) || html.includes('/_astro/'));
  });
});
