import catalogue from './products.json' with { type: 'json' }

export const collections = [
  ['royal', 'Royal', 'Regal colours, ornate borders and the glint of metallic foil.', 'RC-025'],
  ['vintage', 'Vintage', 'Antique illustrations, deckled edges and old-world lettering.', 'VC-012'],
  ['contemporary', 'Contemporary', 'Modern lettering, sculptural shapes and soft colours.', 'CC-014'],
  ['traditional', 'Traditional', 'Indian wedding motifs in the colours of celebration.', 'TC-009'],
  [
    'everyday',
    'Everyday Elegance',
    'Beautiful, budget-friendly invitations with simple finishes.',
    'EE-008',
  ],
].map(([slug, name, description, cover]) => ({
  slug,
  name,
  description,
  cover:
    catalogue.find((p) => !p.hidden && p.id === cover && p.collections.includes(slug))?.id ??
    catalogue.find((p) => !p.hidden && p.collections.includes(slug))?.id,
  title: slug === 'everyday' ? name : 'The ' + name + ' Collection',
  url: '/collections/' + slug + '/',
}))

export const allProducts = catalogue
export const products = catalogue.filter((p) => !p.hidden)
export const byId = (id) => products.find((p) => p.id === id)
export const productUrl = (p) => '/cards/' + p.slug + '/'
export const mediaUrl = (p, file = p.media[0].file) =>
  '/products/' + p.collections[0] + '/' + p.id + '/' + file
export const phone = 'tel:+917994883772'
export const whatsapp = (p) =>
  'https://wa.me/917994883772?text=' +
  encodeURIComponent(
    p
      ? 'Hello Royal Offsets!\n\nI am interested in your wedding invitation.\n\nProduct: ' +
          p.name +
          '\nCatalogue ID: ' +
          p.id +
          '\n\nCould you please share the pricing and additional details?'
      : 'Hello Royal Offsets! I would like to know more about your wedding invitations.',
  )
export const priceOf = (p) => (p.price == null ? 'Price on request' : '₹' + p.price + ' per card')
export const matches = (p, q) =>
  [p.name, p.slug, p.id].some((s) =>
    s.toLowerCase().replace(/[-\s]/g, '').includes(q.toLowerCase().replace(/[-\s]/g, '')),
  )
export const brand = 'Wedding Studio'
export const pages = [
  [
    '/',
    'Wedding Studio | A World of Beautiful Invitations',
    'Explore wedding invitations by Royal Offsets, from ornate traditional designs to contemporary cards for every budget.',
  ],
  [
    '/cards/',
    'All Wedding Cards',
    'Browse the complete Wedding Studio catalogue. Find wedding cards by colour, style, finish, price and more.',
  ],
  [
    '/collections/',
    'Explore Collections',
    'Discover five curated wedding invitation collections from Royal Offsets.',
  ],
  [
    '/about/',
    'About Royal Offsets',
    'Discover the people and printing choices behind Wedding Studio by Royal Offsets.',
  ],
  [
    '/contact/',
    'Contact Royal Offsets',
    'Speak to Royal Offsets on WhatsApp or by phone for wedding invitation pricing and customisation.',
  ],
  ['/saved/', 'Saved Cards', 'Your favourite wedding invitations saved on this device.'],
  ...collections.map((c) => [c.url, c.title, c.description, byId(c.cover)]),
  ...products.map((p) => [productUrl(p), p.name + ' · ' + p.id, p.description, p]),
].map(([path, title, description, cover]) => ({
  path,
  title: path === '/' ? title : title + ' | Wedding Studio',
  description,
  cover,
}))
