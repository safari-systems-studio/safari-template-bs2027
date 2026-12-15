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
    assert.equal(payload.destinations.length, 1);
    assert.equal(payload.destinations[0].data.tagline, 'Endless plains');
    assert.equal(payload.journeys[0].data.price, 'From $4,500');
  });

  it('build command writes clean Astro dist', () => {
    const out = mkdtempSync(path.join(tmpdir(), 'sf-tpl-'));
    const written = build(sample, out);
    assert.ok(written.includes('index.html'));
    assert.ok(written.includes('about/index.html'), 'about route missing');
    assert.ok(written.includes('contact/index.html'), 'contact route missing');
    const html = readFileSync(path.join(out, 'index.html'), 'utf8');
    assert.match(html, /<!DOCTYPE html>/);
    assert.match(html, /Serengeti/);
    const aboutHtml = readFileSync(path.join(out, 'about/index.html'), 'utf8');
    assert.match(aboutHtml, /About Balbina Safari/);
    const contactHtml = readFileSync(path.join(out, 'contact/index.html'), 'utf8');
    assert.match(contactHtml, /Plan Your Safari/);
    // 发布产物零编辑痕迹
    for (const page of [html, aboutHtml, contactHtml]) {
      assert.doesNotMatch(page, /data-field=/);
      assert.doesNotMatch(page, /source: 'sf-template'/);
    }
    // Astro 资源产出
    assert.ok(existsSync(path.join(out, '_astro/index.CMXUT82r.css')) || html.includes('/_astro/'));
  });
});
