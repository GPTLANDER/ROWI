import React, { useState, useRef } from 'react'
import { Play, Maximize2, ZoomIn, ZoomOut, ChevronLeft, ChevronRight, Share2 } from 'lucide-react'
import { collections, products, mediaUrl, priceOf } from './data.js'
import { Actions, Favourite, Grid, Heading, Modal, Photo, Stock } from './ui.jsx'

import { Film } from './Film.jsx'
function Gallery({ p }) {
  const [idx, set] = useState(0)
  const [zoom, magnify] = useState(false)
  const [full, expand] = useState(false)
  const swipe = useRef(null)
  const m = p.media[idx]
  const select = (i) => {
    magnify(false)
    set((i + p.media.length) % p.media.length)
  }
  const deck = (large) => (
    <div
      className="deck"
      onKeyDown={(e) => {
        if (e.target.tagName === 'VIDEO') return
        if (e.key === 'ArrowLeft') select(idx - 1)
        if (e.key === 'ArrowRight') select(idx + 1)
      }}
    >
      <div
        className="stage"
        onTouchStart={(e) => {
          swipe.current = e.touches[0].clientX
        }}
        onTouchEnd={(e) => {
          const delta = e.changedTouches[0].clientX - swipe.current
          if (!zoom && !m.poster && Math.abs(delta) > 60) select(idx + (delta < 0 ? 1 : -1))
        }}
      >
        {m.poster ? (
          <Film key={m.file} p={p} m={m} play={large} />
        ) : (
          <div key={m.file} className={'viewport' + (zoom ? ' enlarged' : '')}>
            <button aria-label={zoom ? 'Zoom out' : 'Zoom in'} onClick={() => magnify(!zoom)}>
              <Photo src={mediaUrl(p, m.file)} alt={m.alt} loading="eager" />
            </button>
          </div>
        )}
        {!m.poster && (
          <div className="zoom-actions">
            <button
              className="circle"
              aria-label={zoom ? 'Reduce image size' : 'Magnify image'}
              onClick={() => magnify(!zoom)}
            >
              {zoom ? <ZoomOut /> : <ZoomIn />}
            </button>
            {!large && (
              <button
                aria-label="Full screen"
                className="circle"
                onClick={() => {
                  magnify(false)
                  expand(true)
                }}
              >
                <Maximize2 size={18} />
              </button>
            )}
          </div>
        )}
        {p.media.length > 1 && (
          <>
            <button className="circle back" aria-label="Previous media" onClick={() => select(idx - 1)}>
              <ChevronLeft />
            </button>
            <button className="circle next" aria-label="Next media" onClick={() => select(idx + 1)}>
              <ChevronRight />
            </button>
          </>
        )}
      </div>
      <div className="thumbnails">
        {p.media.map((item, i) => (
          <button
            key={item.file}
            onClick={() => select(i)}
            aria-pressed={i === idx}
            aria-label={(item.poster ? 'Video: ' : 'Image: ') + item.alt}
          >
            <Photo src={mediaUrl(p, item.poster || item.file)} alt="" />
            {item.poster && <Play fill="white" />}
          </button>
        ))}
      </div>
    </div>
  )
  return (
    <div className="gallery">
      {!full && deck(false)}
      {full && (
        <Modal
          title={p.name}
          kind="lightbox"
          close={() => {
            expand(false)
            magnify(false)
          }}
        >
          {deck(true)}
        </Modal>
      )}
    </div>
  )
}
function Share({ p }) {
  const [msg, set] = useState('')
  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: p.name, url: location.href })
        return
      } catch (e) {
        if (e.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(location.href)
      set('Link copied')
    } catch {
      set(location.href)
    }
  }
  return (
    <div className="share">
      <button className="circle" aria-label="Share design" onClick={share}>
        <Share2 size={18} />
      </button>
      <span aria-live="polite">{msg}</span>
    </div>
  )
}
export function Detail({ p }) {
  const related = products.filter((d) => d !== p)
  const score = (d) =>
    d.collections.filter((c) => p.collections.includes(c)).length * 3 +
    Number(p.colour === d.colour) +
    Number(p.format === d.format) +
    Number(p.style === d.style) * 2
  related.sort((a, b) => score(b) - score(a))
  const c = collections.find((c) => c.slug === p.collections[0])
  const specs = {
    Dimensions: p.dimensions,
    'Card format': p.format,
    Material: p.material,
    'Paper type': p.paper,
    Finish: p.finish,
    Colours: p.variants.join(', '),
    'Minimum order': p.minimum && p.minimum + ' cards',
  }
  return (
    <div className="wrap detail">
      <nav aria-label="Breadcrumb" className="crumb">
        <a href="/cards/">All Cards</a> / <a href={c.url}>{c.name}</a> / {p.name}
      </nav>
      <div className="product">
        <Gallery p={p} />
        <section className="info">
          <div className="row">
            <span className="mini">{p.id}</span>
            <Stock p={p} />
          </div>
          <div className="row">
            <h1>{p.name}</h1>
            <Favourite p={p} />
            <Share p={p} />
          </div>
          <p>{p.description}</p>
          <strong>{priceOf(p)}</strong>
          <Actions p={p} />
          <dl>
            {Object.entries(specs)
              .filter(([, v]) => v)
              .map(([key, v]) => (
                <div key={key}>
                  <dt>{key}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
          </dl>
          {p.customisation && (
            <details>
              <summary>Customisation</summary>
              <p>{p.customisation}</p>
            </details>
          )}
        </section>
      </div>
      {!!related.length && (
        <section className="section">
          <Heading>Similar Invitations</Heading>
          <Grid items={related.slice(0, 4)} />
        </section>
      )}
    </div>
  )
}
