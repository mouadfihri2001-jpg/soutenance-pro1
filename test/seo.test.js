import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { institutions } from '../content/institutions.mjs';
import { publicPaths } from '../scripts/seo.mjs';
import { documentPublicPaths, documentIndexPaths } from '../scripts/documents.mjs';
import { toolsPublicPaths } from '../scripts/tools-pages.mjs';
import { pages,templateResources } from '../content/catalog.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const expected=['/checkout',...publicPaths,...documentPublicPaths,...toolsPublicPaths];
const indexable=[...publicPaths,...documentIndexPaths,...toolsPublicPaths];
const templates = templateResources.map(resource=>resource.path);
const file = path => root + 'dist/' + (path === '/' ? 'index.html' : path.slice(1) + '.html');
const read = path => readFileSync(root + 'dist/' + path, 'utf8');
// Nonfunctional fixtures for offline builds. These are not service credentials.
const fixtures={SUPABASE_URL:'https://example.supabase.co',SUPABASE_ANON_KEY:'sb_publishable_offline-test',SUPABASE_SERVICE_ROLE_KEY:'sb_secret_offline-test',ANTHROPIC_API_KEY:'offline-provider-test'};
const build = (environment, overrides={}) => execFileSync(process.execPath, ['scripts/build.mjs'], {
  cwd:root, env:{...process.env,...fixtures,ADSENSE_MODE:'off',VERCEL_ENV:environment,SITE_URL:'https://soutenancepro.com',...overrides}, stdio:'pipe'
});

test('production builds stop on missing configuration or a misplaced secret without logging its value',()=>{
  for(const overrides of [{SUPABASE_ANON_KEY:''},{SUPABASE_ANON_KEY:'sb_secret_misplaced-fixture'}]){
    let failure;
    try{build('production',overrides);}catch(error){failure=error;}
    assert.ok(failure,'an incomplete Production build must not succeed');
    const output=String(failure.stderr);
    assert.match(output,/Production configuration incomplete/);
    assert.match(output,/SUPABASE_ANON_KEY/);
    assert.doesNotMatch(output,/sb_secret_misplaced-fixture|sb_secret_offline-test|offline-provider-test/);
  }
});

test('AdSense verification never requests ads, and active ads stay confined to original guides',()=>{
  const advertising={ADSENSE_MODE:'verify',ADSENSE_CLIENT_ID:'ca-pub-0000000000000000',ADSENSE_GUIDE_SLOT_ID:'0000000000'};
  build('production',advertising);
  assert.match(read('index.html'),/<meta name="google-adsense-account" content="ca-pub-0000000000000000">/);
  assert.equal(read('ads.txt'),'google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0\n');
  for(const path of expected)assert.doesNotMatch(readFileSync(file(path),'utf8'),/adsbygoogle|fundingchoicesmessages/,'no ad requests during verification: '+path);

  build('production',{...advertising,ADSENSE_MODE:'ads'});
  const eligible=pages.filter(page=>page.kind==='guide'&&page.slug.startsWith('guides/')).map(page=>'/'+page.slug);
  assert.equal(eligible.length,35,'review newly added guides before changing the ad perimeter');
  for(const path of [...expected,'/404']){
    const html=readFileSync(file(path),'utf8');
    if(eligible.includes(path)){
      assert.equal([...html.matchAll(/<ins class="adsbygoogle"/g)].length,1,path);
      assert.ok(html.indexOf('class="guide-ad"')>html.indexOf('class="article-end"'),'ads follow the full article: '+path);
      assert.match(html,/href="\/confidentialite"/);
    }else{
      assert.doesNotMatch(html,/adsbygoogle|fundingchoicesmessages/,'no ad scripts in account, policy, directory or tool pages: '+path);
    }
  }
});

test('preview builds stay out of search; production exposes the library and all public pages with working links', () => {
  build('preview',{ADSENSE_MODE:'ads',ADSENSE_CLIENT_ID:'ca-pub-0000000000000000',ADSENSE_GUIDE_SLOT_ID:'0000000000'});
  assert.ok(!existsSync(root+'dist/ads.txt'),'Preview never contains ads.txt');
  for(const path of expected)assert.doesNotMatch(readFileSync(file(path),'utf8'),/adsbygoogle|name="google-adsense-account"/,'no ads in Preview: '+path);
  for (const path of expected) assert.match(readFileSync(file(path),'utf8'), /name="robots" content="noindex,follow"/, path);
  assert.doesNotMatch(read('sitemap.xml'), /<loc>/);
  assert.doesNotMatch(read('robots.txt'), /Disallow:\s*\/$/m);

  build('production');
  assert.ok(!existsSync(root+'dist/ads.txt'),'unconfigured Production never publishes a fictitious publisher');
  const locations = [...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(x=>x[1]);
  assert.deepEqual(locations,indexable.map(path=>'https://soutenancepro.com'+path));
  assert.match(read('robots.txt'), /Sitemap: https:\/\/soutenancepro\.com\/sitemap.xml/);
  const campaigns = ['/accompagnement', '/fr/accompagnement', '/formation-pfe'];
  for (const path of campaigns) {
    assert.equal(locations.filter(url=>url==='https://soutenancepro.com'+path).length,1,'campaign in sitemap: '+path);
    const landing = readFileSync(file(path),'utf8');
    assert.equal((landing.match(/<link rel="canonical"/g) || []).length,1,path);
    assert.equal((landing.match(/<meta name="robots"/g) || []).length,1,path);
  }
  assert.match(read('services.html'), /href="\/fr\/accompagnement"/);
  assert.match(read('services.html'), /href="\/formation-pfe"/);
  const titles = new Set();
  for(const path of expected) {
    const html=readFileSync(file(path),'utf8');
    assert.ok(html.includes(`name="robots" content="${indexable.includes(path)?'index':'noindex'},follow"`),path);
    assert.doesNotMatch(html,/instagram\.com\/soutenancepro\.co\//,path);
    if(path==='/checkout')continue;
    assert.ok(html.includes(`rel="canonical" href="https://soutenancepro.com${path}"`),path);
    assert.equal([...html.matchAll(/<h1\b/g)].length,1,path);
    const title=html.match(/<title>(.*?)<\/title>/s)?.[1];
    assert.ok(title && !titles.has(title),'distinct title for '+path);titles.add(title);
    for(const [,raw] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
      const data=JSON.parse(raw);assert.equal(data['@context'],'https://schema.org');
      assert.equal(data['@graph'][0].url,'https://soutenancepro.com'+path);
    }
    for(const [,href] of html.matchAll(/\bhref="([^"]+)"/g)) {
      const url=new URL(href,'https://soutenancepro.com'+path);
      if(url.origin!=='https://soutenancepro.com')continue;
      if(['/assets/', '/accompagnement/assets/', '/fr/media/'].some(prefix=>url.pathname.startsWith(prefix))) { assert.ok(existsSync(root+'dist'+url.pathname),href);continue; }
      if(url.pathname.startsWith('/modeles/')) { assert.ok(templates.includes(url.pathname),href);assert.ok(existsSync(root+'dist'+url.pathname),href);continue; }
      if(url.pathname.startsWith('/references/')){assert.ok(existsSync(root+'dist'+url.pathname),href);continue;}
      assert.ok(expected.includes(url.pathname),'public link: '+href+' from '+path);
      if(url.hash && !['#inscription','#connexion','#workspace'].includes(url.hash)) {
        const target=readFileSync(file(url.pathname),'utf8');
        assert.ok(target.includes(`id="${url.hash.slice(1)}"`),'anchor: '+href+' from '+path);
      }
    }
  }
  assert.match(read('404.html'),/name="robots" content="noindex,follow"/);
  const library=read('bibliotheque.html');
  assert.equal([...library.matchAll(/\sdata-resource(?:\s|>)/g)].length,pages.length+templateResources.length,'all guides and templates have default-visible resource cards');
  assert.match(library,/"@type":"CollectionPage"/);
  assert.match(library,/"@type":"ItemList"/);
  assert.match(library,/src="\/assets\/catalogue.js"/);
  assert.ok(existsSync(root+'dist/assets/catalogue.js'));
  assert.ok(indexable.includes('/memoire'),'the complete memoir guide is a canonical editorial page');
  assert.match(read('memoire.html'), /Situation entièrement fictive/);
  assert.match(library, /id="ressources-soutenance-pro"/,'original reading pathways are available without JavaScript');
  assert.match(library, /href="\/memoire"/);
  assert.ok(library.indexOf('id="modeles"')>library.indexOf('</noscript>'),'template shelf stays outside the search fallback hidden by JavaScript');
  const guideDirectory=read('guides.html').split('id="tous-les-guides"')[1];
  assert.ok(guideDirectory,'a complete guide directory supplements suggested steps');
  for(const page of pages)assert.ok(guideDirectory.includes(`href="/${page.slug}"`),'guide is discoverable: '+page.slug);
  assert.equal(new Set(locations).size, locations.length, 'no duplicate URLs');
  assert.ok(!locations.some(url=>url.includes('/checkout')), 'checkout is not a public search result');
  assert.equal(locations.filter(url=>url.includes('/bibliotheque/document/')).length,documentPublicPaths.filter(path=>path.startsWith('/bibliotheque/document/')).length);
  const checkout=read('checkout.html');
  assert.match(checkout,/name="robots" content="noindex,follow"/);
  assert.ok(existsSync(root+'dist/assets/checkout.js'));
  const recordPage=readFileSync(file(documentPublicPaths.find(path=>path.startsWith('/bibliotheque/document/'))),'utf8');
  assert.match(recordPage,/href="#mes-notes"/,'a document offers an on-site working step');
  const noteData=JSON.parse(recordPage.match(/<script type="application\/json" data-library-note-record>(.*?)<\/script>/s)[1]);
  assert.ok(noteData.id && noteData.title && noteData.sourceUrl,'the worksheet has bibliographic context');
  for(const template of templates) assert.ok(library.includes(`href="${template}" download`),template);
  for(const location of locations) assert.doesNotMatch(location,/modeles|\?|#/,'only canonical HTML routes enter the sitemap');
  assert.doesNotMatch(library,/adsbygoogle|ca-pub-/,'no invented publisher setup');
  const directory=read('etablissements.html');
  assert.match(directory,/"@type":"CollectionPage"/);
  assert.deepEqual([...new Set(institutions.map(item=>item.country))].sort(),['DZ','FR','MA','TN']);
  for (const institution of institutions) {
    assert.equal(new URL(institution.sourceUrl).protocol,'https:','HTTPS official source');
    assert.ok(directory.includes(institution.sourceUrl.replaceAll('&','&amp;')),'official source is present without JavaScript');
    assert.ok(directory.includes(institution.name),'institution name is present without JavaScript');
    assert.ok(institution.scope && institution.checkedAt && institution.guidePath,'scope, date and next step are explicit');
  }
  const home=read('index.html');
  assert.match(home,/action="\/bibliotheque"/,'homepage search reaches the library');
  assert.match(home,/name="q"/);
  assert.match(home,/\/assets\/home.css/);
  const headers=JSON.parse(readFileSync(root+'vercel.json','utf8')).headers;
  assert.ok(headers.find(rule=>rule.source==='/modeles/(.*)').headers.some(h=>h.key==='X-Robots-Tag'&&h.value==='noindex'));
  const png=readFileSync(root+'dist/assets/share.png');
  assert.equal(png.readUInt32BE(16),1200);assert.equal(png.readUInt32BE(20),630);
});
