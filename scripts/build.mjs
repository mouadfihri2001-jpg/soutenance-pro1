import { build } from 'esbuild';
import { buildCampaignMedia } from './campaign-media.mjs';
import { checkCampaignAssets } from './check-campaign-assets.mjs';
import { mkdir, copyFile, cp, rm, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { pages } from '../content/catalog.mjs';
import { campaignPages, indexingMetadata, metadata, renderPage, renderGuides, renderNotFound, publicPaths, escapeHtml } from './seo.mjs';
import { renderLibrary, renderEditorialMethod, renderInstitutions } from './library.mjs';
import { buildTemplates } from './templates.mjs';
import { documents } from '../content/documents.mjs';
import { disciplines } from '../content/disciplines.mjs';
import { services } from '../content/services.mjs';
import { renderDocument, renderDiscipline, renderCataloguePage, cataloguePageCount, documentPath, disciplinePath, pagePath, documentIndexPaths, searchEntries, referenceFiles } from './documents.mjs';
import { renderServices, renderService, renderResearch, renderTools, renderTool, renderPricing, toolDefinitions, toolsPublicPaths } from './tools-pages.mjs';
import { renderHomeDiscovery } from './discovery.mjs';
import { renderProductDemo, renderStartHub } from './start-hub.mjs';
import { assertProductionConfiguration } from '../server/runtime-config.js';
import { advertisingConfiguration, advertisingVerification, adsTxt } from './advertising.mjs';
import { renderCheckout } from './checkout.mjs';
import { renderPrivacy } from './privacy.mjs';
assertProductionConfiguration();
const production = process.env.VERCEL_ENV === 'production';
const site = new URL(process.env.SITE_URL?.trim() || 'https://soutenancepro.com');
if (site.protocol !== 'https:' || site.username || site.password || site.pathname !== '/' || site.search || site.hash) {
  throw new Error('SITE_URL must be the public HTTPS origin, without credentials, path, query or fragment.');
}
const canonical = site.origin + '/';
const advertising=advertisingConfiguration();
const context={origin:site.origin,production,advertising};
const html = await readFile('index.html','utf8');
const title=html.match(/<title>([^<]+)<\/title>/)?.[1];
const description=html.match(/<meta name="description" content="([^"]+)"/)?.[1];
if (!title || !description) throw new Error('The public homepage must define its title and description.');
const seo=metadata({...context,title,description})+advertisingVerification(advertising);
const seoMarker = '<!-- SEO_DEPLOYMENT_META -->';
if (!html.includes(seoMarker)) throw new Error('SEO metadata insertion point is missing.');
await rm('dist', { recursive: true, force: true });
await mkdir('dist/assets', { recursive: true });
await cp('public/accompagnement/assets', 'dist/accompagnement/assets', { recursive: true });
await buildCampaignMedia();
await cp('public/fr', 'dist/fr', { recursive: true });
for (const { path, source } of campaignPages) {
  let template = await readFile(source, 'utf8');
  if (path === '/accompagnement') {
    await checkCampaignAssets(template);
    template = template.replaceAll('assets/', '/accompagnement/assets/');
  }
  if (!template.includes(seoMarker)) throw new Error(`Missing SEO metadata insertion point in ${source}`);
  await page(path, template.replace(seoMarker, indexingMetadata(site.origin + path, production)));
}
await writeFile('dist/index.html', html.replace(seoMarker,seo).replace('<!-- HOME_DISCOVERY -->',renderHomeDiscovery()).replace('<!-- PRODUCT_DEMO -->',renderProductDemo()).replace('<!-- START_HUB -->',renderStartHub()));
for(const page of pages){const file=`dist/${page.slug}.html`;await mkdir(dirname(file),{recursive:true});await writeFile(file,renderPage(page,context));}
await writeFile('dist/guides.html',renderGuides(context));
await writeFile('dist/bibliotheque.html',renderLibrary(context));
await writeFile('dist/methode-editoriale.html',renderEditorialMethod(context));
await writeFile('dist/confidentialite.html',renderPrivacy(context));
await writeFile('dist/etablissements.html',renderInstitutions(context));
await writeFile('dist/404.html',renderNotFound(context));
async function page(path,html){const target='dist'+path+'.html';await mkdir(dirname(target),{recursive:true});await writeFile(target,html);}
await mkdir('dist/references',{recursive:true});
for(const d of documents){await page(documentPath(d),renderDocument(d,context));const files=referenceFiles(d);await writeFile(`dist/references/${d.id}.ris`,files.ris);await writeFile(`dist/references/${d.id}.bib`,files.bib);}
for(const d of disciplines)await page(disciplinePath(d),renderDiscipline(d,context));
for(let n=1;n<=cataloguePageCount;n++)await page(pagePath(n),renderCataloguePage(n,context));
await page('/recherche',renderResearch(context));await page('/outils',renderTools(context));await page('/services',renderServices(context));await page('/tarifs',renderPricing(context));
for(const t of toolDefinitions)await page('/outils/'+t.id,renderTool(t,context));
for(const s of services)await page('/services/'+s.slug,renderService(s,context));
await page('/checkout', renderCheckout());
await copyFile('src/checkout.css','dist/assets/checkout.css');
await writeFile('dist/assets/catalogue-index.json',JSON.stringify(searchEntries()));
await buildTemplates('dist/modeles');
// Allow crawlers to read the noindex meta tag on previews. Disallow would hide it.
await writeFile('dist/robots.txt',`User-agent: *\nAllow: /\n${production ? `Sitemap: ${canonical}sitemap.xml\n` : ''}`);
if(advertising.mode!=='off')await writeFile('dist/ads.txt',adsTxt(advertising));
const indexPaths=[...publicPaths,...documentIndexPaths,...toolsPublicPaths];
await writeFile('dist/sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${production ? indexPaths.map(path=>`\n  <url><loc>${escapeHtml(site.origin+path)}</loc></url>`).join('')+'\n' : ''}</urlset>\n`);
await copyFile('src/app.css', 'dist/assets/app.css');
await copyFile('src/site.css','dist/assets/site.css');
await copyFile('src/home.css','dist/assets/home.css');
await copyFile('src/research.css','dist/assets/research.css');
await copyFile('src/discovery.css','dist/assets/discovery.css');
await copyFile('src/public-polish.css','dist/assets/public-polish.css');
await copyFile('src/library-polish.css','dist/assets/library-polish.css');
await copyFile('src/home-polish.css','dist/assets/home-polish.css');
await copyFile('src/start-hub.css','dist/assets/start-hub.css');
await copyFile('src/advertising.css','dist/assets/advertising.css');
await copyFile('public/brand-logo.jpg','dist/assets/brand-logo.jpg');
await copyFile('public/library-reading-room.webp','dist/assets/library-reading-room.webp');
await copyFile('public/favicon.svg','dist/assets/favicon.svg');
await copyFile('public/share.png','dist/assets/share.png');
await build({
  entryPoints: { checkout: 'src/checkout.js', app: 'src/app.js', library: 'src/library.js',catalogue:'src/catalogue.js','research-tools':'src/research-tools.js','public-motion':'src/public-motion.js' }, outdir: 'dist/assets', bundle: true,
  minify: true, splitting: true, format: 'esm', platform: 'browser',
  target: ['es2022'], entryNames: '[name]', chunkNames: 'chunk-[hash]',
  legalComments: 'eof'
});

