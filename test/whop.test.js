import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { paidOffers, checkoutPath, checkoutState } from '../src/offers.js';
import { renderCheckout } from '../scripts/checkout.mjs';
import { renderPricing } from '../scripts/tools-pages.mjs';
import { INSTAGRAM_URL } from '../src/contact.js';

test('paid CTAs keep each offer distinct, and the free offer leads to signup', () => {
  const pricing = renderPricing({ origin:'https://soutenancepro.com', production:true });
  const home = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(pricing, /href="\/#inscription">Créer mon compte gratuit/);
  assert.deepEqual(paidOffers.map(o => [o.id,o.price,o.projects,o.generations]), [['offre',19,5,60],['max',29,20,150]]);
  assert.equal(new Set(paidOffers.map(o => o.whop)).size, 2);
  for (const offer of paidOffers) {
    const href = checkoutPath(offer.id);
    assert.equal(checkoutState(href.slice(href.indexOf('?'))).offer, offer);
    assert.match(offer.whop,/^https:\/\/whop\.com\/checkout\/ch_[A-Za-z0-9]+\/$/);
    for (const html of [pricing, home]) assert.ok(html.includes('href="'+href+'">Choisir '+offer.name));
  }
  assert.equal(INSTAGRAM_URL,'https://www.instagram.com/soutenancepro.academy/');
  for (const html of [pricing,home,renderCheckout()]) {
    assert.ok(html.includes(INSTAGRAM_URL));
    assert.doesNotMatch(html,/Stripe|soutenancepro\.co\//);
  }
});
test('return parameters only show instructions, unknown and duplicate offers have no destination', () => {
  const html = renderCheckout();
  assert.match(html,/content="noindex,follow"/);
  assert.match(html,/Activation manuelle/);
  assert.match(html,/30 jours/);
  for (const query of ['', '?offre=free','?offre=max&offre=offre','?offre=https://example.org']) {
    assert.equal(checkoutState(query).offer, undefined);
  }
  assert.equal(checkoutState('?offre=max&retour=whop').returning, true);
  assert.equal(checkoutState('?offre=offre').returning, false);
});
