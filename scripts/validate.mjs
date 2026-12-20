import assert from 'node:assert/strict'
import { stat } from 'node:fs/promises'
import sharp from 'sharp'
import { allProducts, products, collections, byId, mediaUrl } from '../src/data.js'

const ids = new Set(),
  slugs = new Set()
const nonempty = (s) => typeof s === 'string' && s.trim().length > 0
async function checkFile(file, video = false) {
  const info = await stat(file)
  assert(info.isFile() && info.size > 0, 'Missing or empty: ' + file)
  if (!video) await sharp(file).metadata()
}
for (const p of allProducts) {
  assert(/^[A-Z0-9]+(?:-[A-Z0-9]+)*$/.test(p.id) && !ids.has(p.id), 'Invalid or duplicate ID: ' + p.id)
  assert(
    nonempty(p.slug) && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.slug) && !slugs.has(p.slug),
    'Invalid or duplicate slug: ' + p.slug,
  )
  ids.add(p.id)
  slugs.add(p.slug)
  for (const field of [
    'name',
    'description',
    'style',
    'material',
    'paper',
    'format',
    'finish',
    'dimensions',
    'colour',
  ])
    assert(nonempty(p[field]), p.id + ' missing ' + field)
  for (const field of ['available', 'hidden', 'featured', 'newArrival'])
    assert.equal(typeof p[field], 'boolean', p.id + ' invalid ' + field)
  for (const field of ['collections', 'categories', 'variants'])
    assert(
      Array.isArray(p[field]) && p[field].length && p[field].every(nonempty),
      p.id + ' invalid ' + field,
    )
  assert(
    p.collections.every((slug) => collections.some((c) => c.slug === slug)),
    p.id + ' unknown collection',
  )
  assert(p.variants.includes(p.colour), p.id + ' missing primary colour')
  assert(
    /^\d{4}-\d{2}-\d{2}$/.test(p.added) && Number.isFinite(Date.parse(p.added)),
    p.id + ' invalid added date',
  )
  assert(p.price === null || (Number.isFinite(p.price) && p.price >= 0), p.id + ' invalid price')
  assert(p.minimum == null || (Number.isInteger(p.minimum) && p.minimum > 0), p.id + ' invalid minimum')
  assert(p.customisation == null || nonempty(p.customisation), p.id + ' invalid customisation')
  if (p.hidden) continue
  assert(Array.isArray(p.media) && p.media.length && !p.media[0].poster, p.id + ' needs a cover photo')
  const files = new Set()
  const photo = async (file) => {
    assert(/^[\w-]+\.(webp|jpe?g|png|avif)$/i.test(file), p.id + ' invalid image path')
    await checkFile('public' + mediaUrl(p, file))
  }
  if (p.thumbnail) await photo(p.thumbnail)
  for (const m of p.media) {
    assert(nonempty(m.alt) && !files.has(m.file), p.id + ' duplicate media or missing alt text')
    files.add(m.file)
    if (m.poster) {
      assert(/^[\w-]+\.(mp4|webm)$/i.test(m.file), p.id + ' invalid video path')
      await photo(m.poster)
      await checkFile('public' + mediaUrl(p, m.file), true)
    } else await photo(m.file)
  }
}
for (const c of collections)
  assert(byId(c.cover)?.collections.includes(c.slug), c.name + ' needs a visible collection cover')
for (const banner of ['royal-1280', 'royal-2000', 'royal-mobile'])
  await checkFile('public/' + banner + '.webp')
console.log(
  'Validated ' + products.length + ' visible invitations and ' + collections.length + ' collections.',
)
