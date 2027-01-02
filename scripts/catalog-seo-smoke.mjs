import assert from 'node:assert/strict';

const base = new URL(process.argv[2] || 'http://localhost:3000');
const fetchPage = (path, options = {}) => fetch(new URL(path, base), {
  redirect: 'manual', signal: AbortSignal.timeout(12000), ...options
});

async function getText(path) {
  const response = await fetchPage(path);
  assert.equal(response.status, 200, path);
  return response.text();
}

const sitemap = await getText('/sitemap.xml');
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => new URL(url));
const productPaths = urls.map(url => url.pathname).filter(path => path.startsWith('/products/'));
const categories = productPaths.filter(path => path.split('/').length === 3);
const designs = productPaths.filter(path => path.split('/').length === 4);
assert.ok(categories.length && designs.length, 'Catalogue paths should be listed in the sitemap');
assert.equal(new Set(productPaths).size, productPaths.length, 'Sitemap catalogue paths must be unique');
assert.ok(!productPaths.some(path => path.includes('/binding-wire')));
const localProductPaths = urls.map(url => url.pathname).filter(path => /^\/areas\/[^/]+\/[^/]+$/.test(path));
assert.deepEqual(localProductPaths, ['/areas/gurugram/3d-fence'], 'Only the published local product guide belongs in the sitemap');
const fenceGuide = await getText('/areas/gurugram/3d-fence');
assert.doesNotMatch(fenceGuide, /<meta name="robots" content="noindex/);

const priorityCities = ['noida', 'greater-noida', 'delhi', 'gurugram'];
for (const city of priorityCities) {
  const html = await getText('/areas/' + city);
  assert.ok(html.includes('id="delivery-details"'), city);
  assert.ok(html.includes('id="area-quote-form"') && html.includes('name="pincode"'), city);
  for (const path of categories) {
    assert.ok(html.includes('href="' + path + '"'), city + ' is missing ' + path);
  }
}

const metadata = Object.fromEntries(['title', 'description'].map(name => [name, new Map()]));
const headings = new Map();
const imagePaths = new Set();
const designCategories = new Set();

for (const path of ['/products', ...productPaths]) {
  const html = await getText(path);
  const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
  const description = html.match(/<meta name="description" content="([^"]+)"/)?.[1];
  if (categories.includes(path)) {
    for (const city of priorityCities) {
      assert.ok(html.includes('href="/areas/' + city + '#delivery-details"'), path + ' is missing ' + city);
    }
  }
  const heading = html.match(/<h1[^>]*>([^<]+)<\/h1>/)?.[1]?.trim();
  assert.ok(heading, `Missing H1 on ${path}`);
  for (const [name, value] of Object.entries({ title, description })) {
    assert.ok(value, `Missing ${name} on ${path}`);
    assert.ok(!metadata[name].has(value), `Duplicate ${name} on ${path} and ${metadata[name].get(value)}`);
    metadata[name].set(value, path);
  }
  if (designs.includes(path)) {
    assert.ok(!headings.has(heading), `Duplicate design H1 on ${path} and ${headings.get(heading)}`);
    headings.set(heading, path);
    designCategories.add(path.split('/')[2]);
    assert.match(html, /name="specifications"/, path);
    assert.match(html, /name="quantity"/, path);
    assert.match(html, /name="pincode"/, path);
    assert.match(html, /name="_csrf"/, path);
  }
  const canonical = html.match(/rel="canonical" href="([^"]+)"/)?.[1];
  assert.ok(canonical, `Missing canonical on ${path}`);
  assert.equal(new URL(canonical).pathname, path);
  assert.equal(new URL(canonical).search, '');
  const schema = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map(([, json]) => JSON.parse(json));
  const breadcrumb = schema.find(item => item['@type'] === 'BreadcrumbList');
  assert.equal(new URL(breadcrumb.itemListElement.at(-1).item).pathname, path);
  assert.ok(!schema.some(item => item.offers || item.aggregateRating || item.review || item.manufacturer));
  if (!designs.includes(path)) {
    const catalogue = schema.find(item => item['@type'] === 'ItemList');
    assert.ok(catalogue?.itemListElement.length, `Missing ItemList on ${path}`);
    for (const item of catalogue.itemListElement) {
      const href = new URL(item.item).pathname;
      assert.ok(html.includes(`href="${href}"`), `Unlinked ItemList entry ${href} on ${path}`);
    }
  } else if (!path.startsWith('/products/laser-cut-panels/')) {
    assert.ok(schema.some(item => item['@type'] === 'Product' && item.url === canonical));
  }
  for (const [, src] of html.matchAll(/<img\b[^>]*?\ssrc="(\/[^"]+)"/g)) {
    imagePaths.add(src.replaceAll('&amp;', '&'));
  }
}
assert.equal(designCategories.size, categories.length, 'Every category should have tested RFQ fields');
assert.ok(imagePaths.size > categories.length, 'Check catalogue images as well as shared branding');

for (const imagePath of imagePaths) {
  const response = await fetchPage(imagePath, { method: 'HEAD' });
  assert.equal(response.status, 200, imagePath);
  assert.match(response.headers.get('content-type') || '', /^image\//, imagePath);
}

for (const [from, to] of [
  ['/products/perforated-sheets', '/products/perforated-ms-gi-ss-al'],
  ['/products/bird-monkey-spikes', '/products/bird-spikes']
]) {
  const response = await fetchPage(from);
  assert.equal(response.status, 301, from);
  assert.equal(response.headers.get('location'), to);
}
assert.equal((await fetchPage('/products/binding-wire')).status, 404);

const variant = await getText('/products/chain-link-mesh/chain-link-03?material=pvc-coated&color=blue');
assert.match(variant, /rel="canonical" href="[^"]+\/products\/chain-link-mesh\/chain-link-03"/);
const shaped = await getText('/products/perforated-ms-gi-ss-al?shape=round-60');
assert.match(shaped, /rel="canonical" href="[^"]+\/products\/perforated-ms-gi-ss-al"/);

for (const city of ['delhi', 'gurugram']) {
  for (const family of ['perforated-sheet', 'welded-wire-mesh', 'expanded-metal-mesh', 'chain-link-fencing']) {
    const html = await getText(`/areas/${city}/${family}`);
    assert.match(html, /<meta name="robots" content="noindex, follow">/);
  }
}

console.log(`Verified ${categories.length} categories, ${designs.length} design pages, ${imagePaths.size} image URLs, 8 local previews and catalogue redirects.`);
