import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { mkdir, readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { products, productUrl, phone, whatsapp, pages, collections } from '../src/data.js'

const server = await preview({ preview: { host: '127.0.0.1', port: 4190 } })
const base = server.resolvedUrls.local[0]
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })
const errors = []
await mkdir('tmp', { recursive: true })
try {
  for (const route of pages) {
    const html = await readFile('dist' + route.path + 'index.html', 'utf8')
    assert(
      html.includes('property="og:title"') &&
        html.includes('application/ld+json') &&
        html.includes('<h1'),
      route.path,
    )
  }
  for (const width of [1440, 390]) {
    const page = await browser.newPage({
      baseURL: base,
      viewport: { width, height: 900 },
      isMobile: width < 500,
      hasTouch: width < 500,
      reducedMotion: 'reduce',
    })
    page.setDefaultTimeout(5500)
    page.on('pageerror', (e) => errors.push(String(e)))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    page.on('response', (res) => {
      if (res.status() >= 400) errors.push(res.url())
    })
    const el = (q) => page.locator(q)
    const btn = (name) => page.getByRole('button', { name, exact: true })
    const test = async (name) => {
      await page.evaluate(() => document.fonts.ready)
      assert(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        name + ' overflow at ' + width,
      )
      await page.screenshot({ path: 'tmp/' + name + width + '.jpg', quality: 83 })
      await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' })
      const issues = await page.evaluate(async () =>
        (
          await window.axe.run(document, {
            runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa'] },
          })
        ).violations.map((v) => [v.id, v.nodes[0].target, v.nodes[0].failureSummary]),
      )
      if (issues.length) errors.push([name, width, issues])
      console.log(width, name, issues.length + ' accessibility issues')
    }
    await page.goto('/')
    await test('home')
    const title = () => el('.archive-title .caption-line').innerText()
    const first = await title()
    await btn('Next slide').click()
    assert.notEqual(await title(), first)
    await btn('Previous slide').click()
    assert.equal(await title(), first)
    await el('.binding.selected').click()
    await el('.preview-sheet').waitFor()
    await test('preview')
    await btn('Close').click()
    await el('.preview-sheet').waitFor({ state: 'hidden' })
    await el('.marks input').focus()
    await page.keyboard.press('Home')
    assert.equal(await title(), products[0].name)
    await page.keyboard.press('End')
    assert.equal(await title(), products.at(-1).name)
    await btn('Next slide').click()
    assert.equal(await title(), products[0].name)
    if (width === 390) {
      await btn('Open navigation').click()
      assert.equal(await el('dialog nav a').count(), 10)
      await page.keyboard.press('Escape')
    }
    const p = products[0]
    await btn('Search').click()
    await el('dialog input').fill(p.id.replace('-', ''))
    await el('dialog .result').first().click()
    await page.waitForURL('**' + productUrl(p))
    await test('detail')
    assert.equal(await el('.info a[href^="tel"]').getAttribute('href'), phone)
    assert.equal(await el('.info a[href^="https://wa.me"]').getAttribute('href'), whatsapp(p))
    assert(
      decodeURIComponent(whatsapp(p)).includes(p.name) && decodeURIComponent(whatsapp(p)).includes(p.id),
    )
    if (width === 390) assert(await el('.mobile-bar a[href^="tel"]').isVisible())
    await btn('Full screen').click()
    await btn('Zoom in').click()
    assert.equal(await el('.enlarged').count(), 1)
    await page.keyboard.press('Escape')
    if (p.media.some((m) => m.poster)) {
      await el('.thumbnails button[aria-label^="Video"]').first().click()
      await el('video').evaluate((v) => v.play())
      await page.waitForFunction(() => document.querySelector('video').currentTime > 0)
      await btn('Next media').click()
    }
    await el('.info .like').click()
    await el('header .saved').click()
    await page.waitForURL('**/saved/')
    await el('article').first().waitFor()
    assert.equal(await el('article').count(), 1)
    await page.goto('/cards/')
    await test('catalogue')
    await el('.toolbar input').fill(p.name)
    assert.equal(await el('article').count(), 1)
    await el('.toolbar input').fill('')
    await btn('Filters').click()
    await page.getByRole('combobox', { name: 'Availability' }).selectOption({ label: 'Available' })
    assert.equal(await el('article').count(), products.filter((p) => p.available).length)
    await test('filters')
    await btn('Reset all').click()
    await el('.toolbar select').selectOption('low')
    const prices = await el('article .price').allTextContents()
    assert.deepEqual(
      prices.map((v) => Number(v.match(/\d+/)?.[0] || Infinity)),
      products.map((p) => p.price ?? Infinity).sort((a, b) => a - b),
    )
    await el('.toolbar input').fill('zzzzzzz')
    assert.equal(await el('article').count(), 0)
    await btn('Show all designs').click()
    await page.goto('/collections/')
    assert.equal(await el('.tiles a').count(), 5)
    await el('.tiles a').first().click()
    await page.waitForURL('**' + collections[0].url)
    assert.equal(
      await el('article').count(),
      products.filter((p) => p.collections.includes(collections[0].slug)).length,
    )
    await page.goto('/contact/')
    await test('contact')
    await page.close()
  }
  const p = await browser.newPage({ baseURL: base })
  for (const path of pages.map((p) => p.path)) {
    await p.goto(path)
    const invalid = await p.evaluate(async () => {
      const images = [...document.images]
      return (
        await Promise.all(
          images.map(async (i) => {
            i.loading = 'eager'
            try {
              await i.decode()
            } catch {
              return i.src
            }
          }),
        )
      ).filter(Boolean)
    })
    errors.push(...invalid)
  }
  assert.deepEqual(errors, [])
  console.log(
    'Passed navigation, search, filters, saved items, gallery, enquiry links, SEO, all page images and accessibility checks.',
  )
} finally {
  await browser.close()
  await server.close()
}
