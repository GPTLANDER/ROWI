import { build } from 'vite'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { renderToString } from 'react-dom/server'
import { pages, mediaUrl, products, productUrl } from '../src/data.js'

await build({
  build: {
    ssr: 'src/App.jsx',
    outDir: 'tmp/server',
    copyPublicDir: false,
    emptyOutDir: true,
    rolldownOptions: { output: { entryFileNames: 'app.mjs' } },
  },
})
const { renderPage } = await import('../tmp/server/app.mjs')
const template = await readFile('dist/index.html', 'utf8')
const origin = new URL(process.env.SITE_URL || 'http://localhost:4173').origin
if (!process.env.SITE_URL)
  console.warn('Preview build. Set SITE_URL to the public origin before deploying.')
const esc = (s) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;').replaceAll('>', '&gt;')
for (const { path, title, description, cover } of [
  ...pages,
  {
    path: '/404/',
    title: 'Page not found | Wedding Studio',
    description: 'Find your way back to Wedding Studio.',
  },
]) {
  const url = origin + path
  const image = origin + (cover ? mediaUrl(cover) : '/royal-1280.webp')
  const p = products.find((item) => productUrl(item) === path)
  const schema = {
    '@context': 'https://schema.org',
    '@type': p
      ? 'Product'
      : path === '/'
        ? 'WebSite'
        : path === '/cards/' || path.startsWith('/collections/')
          ? 'CollectionPage'
          : 'WebPage',
    name: p?.name || title,
    description,
    image,
    url,
  }
  if (p) {
    schema.sku = p.id
    schema.brand = { '@type': 'Brand', name: 'Royal Offsets' }
    if (p.price != null)
      schema.offers = {
        '@type': 'Offer',
        price: p.price,
        priceCurrency: 'INR',
        url,
        availability: 'https://schema.org/' + (p.available ? 'InStock' : 'OutOfStock'),
      }
  }
  const meta = [
    '<meta name="description" content="' + esc(description) + '">',
    '<link rel="canonical" href="' + esc(url) + '">',
    ...Object.entries({
      title,
      description,
      image,
      url,
      type: p ? 'product' : 'website',
      site_name: 'Wedding Studio',
    }).map(([k, v]) => '<meta property="og:' + k + '" content="' + esc(v) + '">'),
    '<meta name="twitter:card" content="summary_large_image">',
    '<script type="application/ld+json">' +
      JSON.stringify(schema).replaceAll('<', '\\u003c') +
      '</script>',
    ...(['/saved/', '/404/'].includes(path) ? ['<meta name="robots" content="noindex">'] : []),
  ].join('\n')
  const markup = renderToString(await renderPage(path))
  const html = template
    .replace(/<title>.*?<\/title>/, () => '<title>' + esc(title) + '</title>\n' + meta)
    .replace('<div id="root"></div>', () => '<div id="root">' + markup + '</div>')
  const directory = resolve('dist', path === '/404/' ? '.' : '.' + path)
  await mkdir(directory, { recursive: true })
  await writeFile(resolve(directory, path === '/404/' ? '404.html' : 'index.html'), html)
}
const paths = pages
  .filter((p) => p.path !== '/saved/')
  .map(({ path }) => '<url><loc>' + esc(origin + path) + '</loc></url>')
await writeFile(
  'dist/sitemap.xml',
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    paths.join('\n') +
    '\n</urlset>',
)
await writeFile('dist/robots.txt', 'User-agent: *\nAllow: /\nSitemap: ' + origin + '/sitemap.xml\n')
console.log('Rendered ' + pages.length + ' pages, 404, sitemap and robots.txt.')
