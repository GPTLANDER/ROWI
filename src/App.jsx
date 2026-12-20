import React, { useState, useEffect, useContext } from 'react'
import { ArrowRight, Play, Search, SlidersHorizontal, X, Heart } from 'lucide-react'
import { collections, products, productUrl, matches, byId } from './data.js'
import {
  Saved,
  Header,
  Footer,
  Cover,
  Grid,
  CollectionTiles,
  Heading,
  Contact,
  About,
  Modal,
} from './ui.jsx'
import { Film } from './Film.jsx'

import { Archive } from './Archive.jsx'
function Shelf({ title, items, url }) {
  if (!items.length) return null
  return (
    <section className="wrap section reveal">
      <div className="row shelf-title">
        <h2>{title}</h2>
        <a className="textlink" href={url}>
          View All <ArrowRight size={17} />
        </a>
      </div>
      <Grid items={items.slice(0, 4)} />
    </section>
  )
}
function Films() {
  const [selected, set] = useState(null)
  const list = products.filter((p) => p.media.some((m) => m.poster)).slice(0, 3)
  if (!list.length) return null
  return (
    <section className="films reveal">
      <div className="wrap">
        <Heading>Invitations in Motion</Heading>
        <div className="film-grid">
          {list.map((p) => (
            <button key={p.id} aria-label={'Play ' + p.name} onClick={() => set(p)}>
              <Cover p={p} />
              <span>
                <Play size={18} fill="currentColor" />
              </span>
              <strong>{p.name}</strong>
            </button>
          ))}
        </div>
        {selected && (
          <Modal kind="film" title={selected.name} close={() => set(null)}>
            <Film p={selected} m={selected.media.find((m) => m.poster)} play />
            <a className="textlink" href={productUrl(selected)}>
              View {selected.name} <ArrowRight size={17} />
            </a>
          </Modal>
        )}
      </div>
    </section>
  )
}
function Home() {
  return (
    <>
      <Archive />
      <section id="collections" className="wrap section collections">
        <Heading>Explore Collections</Heading>
        <CollectionTiles />
      </section>
      <p className="intro wrap reveal">
        From timeless traditions to contemporary elegance, discover wedding invitations that reflect your
        style, celebrate your traditions and respect your budget.
      </p>
      <Shelf
        title="New Arrivals"
        items={products.filter((p) => p.newArrival)}
        url="/cards/?newArrival=yes"
      />
      <Shelf
        title="Royal Selections"
        items={products.filter((p) => p.collections.includes('royal'))}
        url="/collections/royal/"
      />
      <Shelf
        title="Everyday Elegance"
        items={products.filter((p) => p.collections.includes('everyday'))}
        url="/collections/everyday/"
      />
      <Films />
      <About />
      <Contact />
    </>
  )
}

const fields = {
  collection: 'Collection',
  colour: 'Colour',
  price: 'Price per card',
  style: 'Style',
  material: 'Material',
  finish: 'Finish',
  format: 'Card format',
  availability: 'Availability',
}
const options = {
  collection: collections.map((c) => c.name),
  price: ['Under ₹30', '₹30 – ₹75', 'Above ₹75', 'Price on request'],
  availability: ['Available', 'Unavailable'],
  colour: [...new Set(products.flatMap((p) => p.variants))].sort(),
}
const tests = {
  collection: (p, v) => p.collections.some((k) => collections.find((c) => c.slug === k).name === v),
  colour: (p, v) => p.variants.includes(v),
  price: (p, v) => options.price[p.price == null ? 3 : p.price < 30 ? 0 : p.price <= 75 ? 1 : 2] === v,
  availability: (p, v) => p.available === (v === 'Available'),
  newArrival: (p) => p.newArrival,
  featured: (p) => p.featured,
  q: matches,
}
function FilterFields({ filters, update, collection }) {
  return (
    <>
      {Object.entries(fields).map(([k, label]) =>
        k === 'collection' && collection ? null : (
          <label key={k}>
            {label}
            <select value={filters[k] || ''} onChange={(e) => update(k, e.target.value)}>
              <option value="">All</option>
              {(options[k] || [...new Set(products.map((p) => p[k]))].sort()).map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
        ),
      )}
      <div className="checks">
        {['newArrival', 'featured'].map((k) => (
          <label key={k}>
            <input
              type="checkbox"
              checked={!!filters[k]}
              onChange={(e) => update(k, e.target.checked ? 'yes' : '')}
            />
            {k === 'featured' ? 'Featured designs' : 'New arrivals'}
          </label>
        ))}
      </div>
    </>
  )
}
function Catalogue({ collection, savedOnly }) {
  const { saved } = useContext(Saved)
  const [filters, set] = useState({})
  const [open, toggle] = useState(false)
  const update = (k, v) => {
    const f = k ? { ...filters, [k]: v } : {}
    if (!v) delete f[k]
    set(f)
    const qs = new URLSearchParams(f).toString()
    history.replaceState(null, '', location.pathname + (qs ? '?' + qs : ''))
  }
  useEffect(() => {
    set(
      Object.fromEntries(
        [...new URLSearchParams(location.search)].filter(
          ([k, v]) => v && [...Object.keys(fields), 'newArrival', 'featured', 'sort', 'q'].includes(k),
        ),
      ),
    )
  }, [])
  const base = products.filter(
    (p) =>
      (!collection || p.collections.includes(collection.slug)) && (!savedOnly || saved.includes(p.id)),
  )
  const applied = Object.entries(filters).filter(([k]) => k !== 'sort' && k !== 'q')
  const items = base.filter(
    (p) =>
      matches(p, filters.q || '') && applied.every(([k, v]) => (tests[k] ? tests[k](p, v) : p[k] === v)),
  )
  if (filters.sort === 'featured') items.sort((a, b) => Number(b.featured) - Number(a.featured))
  else if (['low', 'high'].includes(filters.sort))
    items.sort((a, b) =>
      a.price == null
        ? Number(b.price != null)
        : b.price == null
          ? -1
          : (a.price - b.price) * (filters.sort === 'low' ? 1 : -1),
    )
  else items.sort((a, b) => b.added.localeCompare(a.added))
  const label = savedOnly ? 'Saved Cards' : collection?.title || 'All Wedding Cards'
  const form = <FilterFields {...{ filters, update, collection }} />
  return (
    <div className="wrap catalogue section">
      <div className="page-title">
        <h1>{label}</h1>
        {collection && <p>{collection.description}</p>}
      </div>
      {savedOnly && base.length === 0 ? (
        <div className="empty">
          <Heart />
          <p>Tap the heart on a card to save it here on this device.</p>
          <a className="btn" href="/cards/">
            Browse All Cards
          </a>
        </div>
      ) : (
        <>
          <div className="toolbar">
            <label className="searchbox">
              <Search size={20} />
              <input
                type="search"
                aria-label="Search cards"
                placeholder="Search by name or catalogue ID"
                value={filters.q || ''}
                onChange={(e) => update('q', e.target.value)}
              />
            </label>
            <button className="btn outline" aria-expanded={open} onClick={() => toggle(!open)}>
              <SlidersHorizontal size={17} /> Filters {applied.length > 0 && '(' + applied.length + ')'}
            </button>
            <select
              aria-label="Sort by"
              value={filters.sort || ''}
              onChange={(e) => update('sort', e.target.value)}
            >
              <option value="">Recently added</option>
              <option value="featured">Featured</option>
              {base.some((p) => p.price != null) && (
                <>
                  <option value="low">Price: low to high</option>
                  <option value="high">Price: high to low</option>
                </>
              )}
            </select>
          </div>
          {open && (
            <div className="filters">
              {form}
              <button className="textlink" onClick={() => update()}>
                Reset all
              </button>
              <button className="btn" onClick={() => toggle(false)}>
                Show {items.length} designs
              </button>
            </div>
          )}
          <div className="summary">
            <span aria-live="polite">
              {items.length} {items.length === 1 ? 'design' : 'designs'}
            </span>
            {applied.map(([k, v]) => (
              <button key={k} onClick={() => update(k, '')}>
                {k === 'newArrival' ? 'New arrivals' : k === 'featured' ? 'Featured' : v}
                <X size={14} />
              </button>
            ))}
            {(applied.length > 0 || filters.q) && (
              <button className="textlink" onClick={() => update()}>
                Clear all
              </button>
            )}
          </div>
          {items.length ? (
            <Grid items={items} />
          ) : (
            <div className="empty">
              <h2>No matching cards</h2>
              <p>Try a different name or remove a filter.</p>
              <button className="btn" onClick={() => update()}>
                Show all designs
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
function Content({ path, p, Detail }) {
  const collection = collections.find((c) => c.url === path)
  if (p) return <Detail p={p} />
  if (collection || path === '/cards/' || path === '/saved/')
    return <Catalogue collection={collection} savedOnly={path === '/saved/'} />
  switch (path) {
    case '/':
      return <Home />
    case '/collections/':
      return (
        <section className="section wrap">
          <div className="page-title">
            <h1>Explore Collections</h1>
            <p>Every Style. Every Era. Every Budget.</p>
          </div>
          <CollectionTiles />
          <div className="center">
            <a className="btn" href="/cards/">
              Browse All Cards <ArrowRight size={18} />
            </a>
          </div>
        </section>
      )
    case '/contact/':
      return (
        <>
          <div className="page-title">
            <h1>Contact Royal Offsets</h1>
            <p>Have a design in mind? Include its catalogue ID when you get in touch.</p>
          </div>
          <Contact />
        </>
      )
    case '/about/':
      return (
        <>
          <div className="page-title">
            <h1>About Wedding Studio</h1>
          </div>
          <About />
          <Contact />
        </>
      )
    default:
      return (
        <div className="empty">
          <h1>Page not found</h1>
          <a href="/cards/" className="btn">
            Browse All Cards
          </a>
        </div>
      )
  }
}
export default function App({ path, Detail }) {
  const p = products.find((item) => productUrl(item) === path)
  const [saved, set] = useState([])
  useEffect(() => {
    try {
      const past = JSON.parse(localStorage.getItem('wedding-saved'))
      if (Array.isArray(past)) set(past.filter(byId))
    } catch {}
    if (!window.IntersectionObserver) return
    const observer = new IntersectionObserver((entries) =>
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('shown')
          observer.unobserve(e.target)
        }
      }),
    )
    document.querySelectorAll('.reveal').forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [])
  const toggle = (id) => {
    const next = saved.includes(id) ? saved.filter((k) => k !== id) : [...saved, id]
    set(next)
    try {
      localStorage.setItem('wedding-saved', JSON.stringify(next))
    } catch {}
  }
  return (
    <Saved.Provider value={{ saved, toggle }}>
      <a href="#main" className="skip">
        Skip to content
      </a>
      <Header path={path} />
      <main id="main">
        <Content path={path} p={p} Detail={Detail} />
      </main>
      <Footer p={p} />
    </Saved.Provider>
  )
}

export async function renderPage(path) {
  const Detail =
    path.startsWith('/cards/') && path !== '/cards/' ? (await import('./Detail.jsx')).Detail : null
  return <App path={path} Detail={Detail} />
}
