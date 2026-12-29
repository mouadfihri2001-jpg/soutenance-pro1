import test from 'node:test';
import assert from 'node:assert/strict';
import { documents } from '../content/documents.mjs';
import { cataloguePageCount, documentIndexPaths, documentPath, documentPublicPaths, pagePath, renderCataloguePage, renderDocument } from '../scripts/documents.mjs';

const origin = 'https://soutenancepro.com';
const live = { origin, production: true };
const preview = { origin, production: false };

test('public reading sheets link to their source and three distinct comparison records', () => {
  const descriptions = new Set();
  const byPath = new Map(documents.map(d => [documentPath(d), d]));
  for (const d of documents) {
    const html = renderDocument(d, live);
    assert.ok(html.includes(`rel="canonical" href="${origin}${documentPath(d)}"`));
    assert.ok(html.includes(`name="dcterms.source" content="${d.url}"`));
    assert.match(html, /name="robots" content="index,follow"/);
    const description = html.match(/<meta name="description" content="([^"]+)"/)[1];
    assert.ok(!descriptions.has(description), d.id);
    descriptions.add(description);
    const suggestions = html.split('<section class="related-section">')[1].split('</section>')[0];
    const paths = new Set([...suggestions.matchAll(/<h3><a href="([^"]+)"/g)].map(m => m[1]));
    assert.equal(paths.size, 3);
    assert.ok(!paths.has(documentPath(d)));
    for (const path of paths) assert.equal(byPath.get(path).discipline, d.discipline);
    assert.equal([...suggestions.matchAll(/class="document-origin">[^<]+</g)].length, 3);
  }
  assert.match(renderDocument(documents[0], preview), /name="robots" content="noindex,follow"/);
});

test('the public catalogue is crawlable page by page with self-canonicals and distinct records', () => {
  assert.deepEqual(documentIndexPaths, documentPublicPaths);
  assert.equal(new Set(documentIndexPaths).size, documentIndexPaths.length);
  const listed = [];
  for (let n = 1; n <= cataloguePageCount; n++) {
    const html = renderCataloguePage(n, live);
    assert.match(html, /name="robots" content="index,follow"/);
    assert.ok(html.includes(`rel="canonical" href="${origin}${pagePath(n)}"`));
    assert.match(renderCataloguePage(n, preview), /name="robots" content="noindex,follow"/);
    listed.push(...[...html.matchAll(/<h3><a href="(\/bibliotheque\/document\/[^"]+)"/g)].map(m => m[1]));
  }
  assert.deepEqual(listed, documents.map(documentPath));
});
