import React, { useState, useEffect, useRef, createContext, useContext } from 'react'
import { Heart, Phone, X, ArrowRight, Search, Menu, ChevronDown, ImageOff } from 'lucide-react'
import {
  brand,
  collections,
  products,
  byId,
  productUrl,
  mediaUrl,
  phone,
  whatsapp,
  matches,
  priceOf,
} from './data.js'

export const Saved = createContext(null)

export function Wa({ size = 19 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path
        d="M2.1 22L3.6 16.6A10 10 0 1 1 7.4 20.5ZM7.6 18.5l.4.25A8.2 8.2 0 1 0 5.25 16l.25.4-.9 3.15Z"
        fillRule="evenodd"
      />
      <path d="M8.3 7.2c-.6.1-1.5 1.1-1.5 2.6 0 1.7 2.6 5.6 6.6 7 2 .7 3.8-.2 4.1-1.5l.1-1c-.1-.3-2.6-1.5-2.9-1.5-.4.1-1 1.5-1.4 1.5-1 0-3.6-2.4-3.6-3.1 0-.3 1-1 1-1.4l-1-2.4c-.1-.3-.9-.3-1.4-.2Z" />
    </svg>
  )
}
export function Actions({ p, compact = false }) {
  return (
    <div className={compact ? 'quick' : 'actions'}>
      <a
        className="btn"
        href={whatsapp(p)}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={'Enquire on WhatsApp' + (p ? ' about ' + p.name : '')}
      >
        <Wa />
        {!compact && 'Enquire on WhatsApp'}
      </a>
      <a className="btn outline" href={phone} aria-label="Call Royal Offsets">
        <Phone size={17} />
        {!compact && 'Call Royal Offsets'}
      </a>
    </div>
  )
}
export function Photo({ src, alt, loading = 'lazy', ...props }) {
  const [error, setError] = useState(false)
  if (error)
    return (
      <span className="missing">
        <ImageOff />
        Image unavailable
      </span>
    )
  return (
    <img
      width="508"
      height="508"
      {...props}
      alt={alt}
      src={src}
      loading={loading}
      onError={() => setError(true)}
    />
  )
}
export function Cover({ p, ...props }) {
  const small = p.thumbnail
  return (
    <Photo
      src={mediaUrl(p)}
      alt={p.media[0].alt}
      srcSet={
        small
          ? mediaUrl(p, small) + ' 384w, ' + mediaUrl(p) + ' ' + (p.coverWidth || 508) + 'w'
          : undefined
      }
      sizes="(max-width: 760px) 44vw, (max-width:1150px) 30vw, 22vw"
      {...props}
    />
  )
}
export function Logo() {
  return (
    <a className="logo" href="/">
      {brand}
      <i aria-hidden="true" />
      <span>Powered by Royal Offsets</span>
    </a>
  )
}
export function Modal({ title, children, close, kind = '', ...dialogProps }) {
  const ref = useRef(null)
  useEffect(() => {
    const d = ref.current
    d.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      d.close()
      document.body.style.overflow = ''
    }
  }, [])
  return (
    <dialog
      ref={ref}
      {...dialogProps}
      className={kind}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="modal-inner">
        <button className="circle close" aria-label="Close" onClick={close}>
          <X />
        </button>
        {children}
      </div>
    </dialog>
  )
}
function SearchPanel({ close }) {
  const [q, setQ] = useState('')
  const results = products.filter((p) => (q ? matches(p, q) : p.featured))
  const input = useRef(null)
  useEffect(() => {
    requestAnimationFrame(() => input.current?.focus())
  }, [])
  return (
    <Modal title="Search cards" close={close} kind="search-panel">
      <h2>Search invitations</h2>
      <form action="/cards/" className="searchbox">
        <Search size={21} />
        <input
          ref={input}
          type="search"
          name="q"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Search cards"
          placeholder="Search by name or catalogue ID"
        />
        <button aria-label="See all results">
          <ArrowRight />
        </button>
      </form>
      <div className="mini" aria-live="polite">
        {q ? results.length + ' matching designs' : 'Featured designs'}
      </div>
      {results.length === 0 && <p>Try another name or catalogue number.</p>}
      {results.map((p) => (
        <a href={productUrl(p)} className="result" key={p.id}>
          <Cover p={p} />
          <span>
            {p.name}
            <small>
              {p.id} · {priceOf(p)}
            </small>
          </span>
          <ArrowRight size={18} />
        </a>
      ))}
    </Modal>
  )
}
export function Header({ path }) {
  const [panel, setPanel] = useState('')
  const { saved } = useContext(Saved)
  const close = () => setPanel('')
  const toggle = (k) => setPanel(panel === k ? '' : k)
  const drop = useRef(null)
  useEffect(() => {
    const hide = (e) => {
      if (!drop.current?.contains(e.target)) setPanel((k) => (k === 'drop' ? '' : k))
    }
    const escape = (e) => {
      if (e.key === 'Escape') close()
    }
    document.addEventListener('pointerdown', hide)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', hide)
      document.removeEventListener('keydown', escape)
    }
  }, [])
  const nav = [
    ['/', 'Home'],
    ['/collections/', 'Collections'],
    ['/cards/', 'All Cards'],
    ['/about/', 'About'],
    ['/contact/', 'Contact'],
  ]
  const links = (mobile) =>
    nav.map(([url, name]) => {
      const link = (
        <a
          key={url}
          href={url}
          className={path === url || (url !== '/' && path.startsWith(url)) ? 'current' : ''}
        >
          {name}
        </a>
      )
      if (name !== 'Collections') return link
      const list = collections.map((c) => (
        <a key={c.slug} href={c.url}>
          {c.name}
        </a>
      ))
      return mobile ? (
        <React.Fragment key={url}>
          {link}
          <div>{list}</div>
        </React.Fragment>
      ) : (
        <div
          key={url}
          className="dropdown"
          ref={drop}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) close()
          }}
        >
          {link}
          <button
            aria-label="Collection menu"
            aria-expanded={panel === 'drop'}
            onClick={() => toggle('drop')}
          >
            <ChevronDown size={14} />
          </button>
          {panel === 'drop' && <div>{list}</div>}
        </div>
      )
    })
  return (
    <header>
      <div className="wrap header">
        <Logo />
        <nav aria-label="Main">{links(false)}</nav>
        <div className="tools">
          <button aria-label="Search" onClick={() => toggle('search')}>
            <Search />
          </button>
          <a href="/saved/" className="saved" aria-label={'Saved cards, ' + saved.length}>
            <Heart />
            {saved.length > 0 && <b>{saved.length}</b>}
          </a>
          <a className="btn" href={whatsapp()} target="_blank" rel="noreferrer">
            <Wa size={20} />
            WhatsApp
          </a>
          <button className="menu" aria-label="Open navigation" onClick={() => toggle('menu')}>
            <Menu />
          </button>
        </div>
      </div>
      {panel === 'search' && <SearchPanel close={close} />}
      {panel === 'menu' && (
        <Modal kind="drawer" title="Navigation" close={close}>
          <Logo />
          <nav>{links(true)}</nav>
          <Actions />
        </Modal>
      )}
    </header>
  )
}
export function Favourite({ p }) {
  const { saved, toggle } = useContext(Saved)
  const active = saved.includes(p.id)
  return (
    <button
      className="circle like"
      aria-label={(active ? 'Unsave ' : 'Save ') + p.name}
      aria-pressed={active}
      onClick={() => toggle(p.id)}
    >
      <Heart size={19} fill={active ? 'currentColor' : 'none'} />
    </button>
  )
}
export function Stock({ p }) {
  return (
    <span className={'stock' + (p.available ? '' : ' out')}>
      {p.available ? 'Available' : 'Unavailable'}
    </span>
  )
}
export function Grid({ items }) {
  return (
    <div className="grid">
      {items.map((p, i) => (
        <article key={p.id} style={{ '--i': i % 4 }}>
          <a className="frame" href={productUrl(p)}>
            <Cover p={p} />
          </a>
          <Favourite p={p} />
          <div className="row meta">
            <span>{p.id}</span>
            <Stock p={p} />
          </div>
          <h3>
            <a href={productUrl(p)}>{p.name}</a>
          </h3>
          <div className="tags">
            {p.collections.map((slug) => {
              const c = collections.find((c) => c.slug === slug)
              return (
                <a key={slug} href={c.url}>
                  {c.name}
                </a>
              )
            })}
          </div>
          <div className="price">{priceOf(p)}</div>
          <div className="row card-buttons">
            <a className="textlink" href={productUrl(p)}>
              View Details <ArrowRight size={15} />
            </a>
            <Actions compact p={p} />
          </div>
        </article>
      ))}
    </div>
  )
}
export function Heading({ children }) {
  return (
    <h2 className="heading">
      <i aria-hidden="true" />
      {children}
      <i aria-hidden="true" />
    </h2>
  )
}
export function CollectionTiles() {
  return (
    <div className="tiles">
      {collections.map((c) => (
        <a key={c.slug} href={c.url}>
          <Cover p={byId(c.cover)} />
          <span>
            {c.name}
            <ArrowRight size={20} />
          </span>
        </a>
      ))}
    </div>
  )
}
export function Contact() {
  return (
    <section className="contact wrap">
      <Heading>Get in Touch</Heading>
      <p>For prices, paper samples or a personalised invitation, talk to Royal Offsets.</p>
      <a className="number" href={phone}>
        +91 79948 83772
      </a>
      <Actions />
    </section>
  )
}
export function About() {
  return (
    <section className="about wrap">
      <Cover p={byId('CC-018') || products[0]} />
      <div>
        <span className="mini">Behind Wedding Studio</span>
        <h2>Royal Offsets</h2>
        <p>
          An invitation is the first glimpse your guests have of your wedding. At Royal Offsets, we help
          you choose the paper, print and finishing touches that make it yours.
        </p>
        <p>
          From a simple printed card to a foil-stamped keepsake, our collections bring different
          traditions, styles and budgets together in one place.
        </p>
        <a className="textlink" href="/cards/">
          Browse All Cards <ArrowRight size={17} />
        </a>
      </div>
    </section>
  )
}
export function Footer({ p }) {
  return (
    <>
      <footer>
        <div className="wrap">
          <Logo />
          <div>
            <a href="/collections/">Collections</a>
            <a href="/cards/">All Cards</a>
            <a href="/about/">About</a>
            <a href="/contact/">Contact</a>
          </div>
          <small>© Royal Offsets</small>
        </div>
      </footer>
      <div className="mobile-bar">
        <Actions p={p} />
      </div>
    </>
  )
}
