import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { renderPage } from '@safari-systems-studio/template-engine';
import { emptyBundle, newBlog } from '@safari-systems-studio/schema';
import { manifest, render } from '../src/index.ts';
import { build } from '../src/build.mjs';

const sample = {
  ...emptyBundle(),
  blogs: [newBlog({ slug: 'hello', title: 'Hello', body: '# Hi', published: true })],
};

describe('template contract', () => {
  it('manifest declares versioned contract', () => {
    assert.equal(manifest.contract.contractVersion, '1.0');
    assert.equal(manifest.contract.protocolVersion, 'edit-bridge@1');
    assert.equal(manifest.contract.output.fieldAttribute, 'data-field');
  });

  it('preview render includes field markers and bridge', () => {
    const { html } = renderPage(manifest, sample, 'home', (ctx) => render(ctx, true));
    assert.match(html, /class="sf-editor"/);
    assert.match(html, /data-field="hero\.title"/);
    assert.match(html, /source: 'sf-template'/);
    assert.match(html, /--sf-editor-focus/);
  });

  it('publish render excludes editor traces', () => {
    const { html } = renderPage(manifest, sample, 'home', (ctx) => render(ctx, false));
    assert.doesNotMatch(html, /data-field=/);
    assert.doesNotMatch(html, /sf-editor/);
    assert.doesNotMatch(html, /postMessage/);
  });

  it('build command writes clean dist', () => {
    const out = mkdtempSync(path.join(tmpdir(), 'sf-tpl-'));
    const written = build(sample, out);
    assert.ok(written.includes('blogs/hello/index.html'));
    const html = readFileSync(path.join(out, 'blogs/hello/index.html'), 'utf8');
    assert.match(html, /Hello/);
    assert.doesNotMatch(html, /data-field=/);
  });
});
