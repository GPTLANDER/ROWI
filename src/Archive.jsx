import React, { useRef, useState, useEffect } from 'react'
import { ArrowLeft, ArrowRight, ArrowDown, ArrowUpRight, Play, Plus } from 'lucide-react'
import { products, collections, mediaUrl, productUrl, priceOf } from './data.js'
import { Modal, Stock, Logo, Actions, Cover, Favourite } from './ui.jsx'
import { Film } from './Film.jsx'

const palette = {
  Emerald: ['#063b34', '#efd098'],
  Ivory: ['#eee0c1', '#653f22'],
  Blush: ['#efbdb3', '#682634'],
  Red: ['#a31d19', '#ffda88'],
  Sage: ['#bac6ac', '#304b37'],
  Navy: ['#112347', '#f1dfc4'],
  Burgundy: ['#751f2c', '#f7d892'],
  Blue: ['#a6c5df', '#133969'],
  Yellow: ['#eda739', '#6b2911'],
  Lilac: ['#b09ab9', '#422944'],
  Terracotta: ['#b35338', '#ffebca'],
}
const count = products.length
const initial = Math.max(
  products.findIndex((p) => p.id === 'RC-021'),
  0,
)
const wrap = (i) => ((i % count) + count) % count
function showLabel(i, limit) {
  const steps = Math.min(limit - 1, count - 1)
  return Array.from({ length: steps + 1 }, (_, k) =>
    Math.round((k * (count - 1)) / Math.max(1, steps)),
  ).includes(i)
}
const radius = Math.min(10, Math.max(0, count - 1))
const slots = Array.from({ length: radius * 2 + 1 }, (_, i) => i - radius)
const smooth = (x) => x * x * (3 - 2 * x)

// Distances are measured in book heights. Integrate the depth falloff
// along the curve to keep the spines evenly spaced in perspective.
function pose(offset) {
  const distance = Math.abs(offset)
  const face = smooth(Math.max(0, 1 - distance))
  const arc =
    distance * 0.207 + 0.31 * (distance < 1 ? distance + Math.sin(Math.PI * distance) / Math.PI : 1)
  const scaleAt = (u) => 1 / (1 + Math.pow(u / 1.46, 1.7))
  const scale = scaleAt(arc)
  let x = 0
  for (let i = 0; i < 24; i++) x += (scaleAt(((i + 0.5) * arc) / 24) * arc) / 24
  const yaw = Math.sign(offset) * Math.min(1, arc / 1.45) * 24 * (1 - face) - 90 * face
  return {
    '--x': (Math.sign(offset) * x).toFixed(5),
    '--y': ((1 - scale) * 0.22).toFixed(5),
    '--scale': scale.toFixed(5),
    '--turn': yaw.toFixed(3) + 'deg',
    '--shade': (0.34 * (1 - scale) + face * 0.52).toFixed(3),
    '--dim': ((1 - face) * 0.8).toFixed(3),
    zIndex: Math.round(1000 * scale),
  }
}

function Preview({ p, close, origin, video }) {
  const clip =
    'inset(' +
    [origin.top, innerWidth - origin.right, innerHeight - origin.bottom, origin.left]
      .map((n) => Math.round(n) + 'px')
      .join(' ') +
    ' round 2px)'
  const [closing, setClosing] = useState(false)
  const [playing, play] = useState(video)
  const movie = p.media.find((m) => m.poster)
  const dismiss = () => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return close()
    setClosing(true)
  }
  return (
    <Modal
      title={p.name}
      close={dismiss}
      kind={'preview-sheet' + (closing ? ' closing' : '')}
      style={{ '--start': clip }}
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget && closing) close()
      }}
    >
      <Logo />
      <div className="sheet-text">
        <span className="archive-label">
          {collections.find((c) => c.slug === p.collections[0]).title} / {p.id}
        </span>
        <div className="row">
          <h2>{p.name}</h2>
          <Favourite p={p} />
        </div>
        <div className="archive-label">
          {p.colour} / {p.material} / {p.finish}
        </div>
        <p>{p.description}</p>
        <div className="sheet-price">
          {priceOf(p)} <Stock p={p} />
        </div>
        <a className="btn" href={productUrl(p)}>
          View full details <ArrowUpRight size={17} />
        </a>
        <Actions p={p} />
      </div>
      <div className="sheet-art">
        {playing && movie ? (
          <Film p={p} m={movie} play />
        ) : (
          <>
            <svg viewBox="0 0 500 500" aria-label={p.media[0].alt} role="img">
              <defs>
                <filter id="edge">
                  <feTurbulence type="fractalNoise" baseFrequency=".017" numOctaves="3" seed="7" />
                  <feDisplacementMap
                    in="SourceGraphic"
                    scale="84"
                    xChannelSelector="R"
                    yChannelSelector="G"
                  />
                </filter>
                <mask id="ink" maskUnits="userSpaceOnUse" x="-100" y="-100" width="700" height="700">
                  <g filter="url(#edge)">
                    {[
                      [140, 180],
                      [330, 320],
                      [250, 50],
                      [65, 390],
                      [450, 80],
                    ].map(([x, y], i) => (
                      <circle key={i} cx={x} cy={y} fill="white" r="540" style={{ '--i': i }} />
                    ))}
                  </g>
                </mask>
              </defs>
              <image href={mediaUrl(p)} width="500" height="500" mask="url(#ink)" />
            </svg>
            {movie && (
              <button className="btn" onClick={() => play(true)}>
                <Play size={15} />
                Play film
              </button>
            )}
          </>
        )}
      </div>
    </Modal>
  )
}

export function Archive() {
  const [position, setPosition] = useState(initial)
  const [preview, show] = useState(null)
  const track = useRef(null),
    cursor = useRef(null)
  const current = useRef(initial),
    target = useRef(initial),
    raf = useRef(0),
    drag = useRef(null),
    moved = useRef(false)
  const middle = Math.round(position),
    index = wrap(middle),
    active = products[index]
  const film = active.media.find((m) => m.poster)

  function go(to) {
    target.current = to
    if (raf.current) return
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    let last = performance.now()
    function step(now) {
      const speed = 1 - Math.exp(-Math.max(4, now - last) * (drag.current?.moving ? 0.025 : 0.01))
      last = now
      const delta = target.current - current.current
      const done = reduce || Math.abs(delta) < 0.001
      current.current = done ? target.current : current.current + delta * speed
      setPosition(current.current)
      raf.current = done ? 0 : requestAnimationFrame(step)
    }
    if (reduce) step(last)
    else raf.current = requestAnimationFrame(step)
  }
  function move(n) {
    go(Math.round(target.current) + n)
  }
  function jump(i) {
    const from = Math.round(target.current)
    let step = wrap(i - from)
    if (step > count / 2) step -= count
    go(from + step)
  }
  function open(video = false) {
    const cover = track.current.querySelector('.selected .binding-cover')
    if (!cover) return
    go(middle)
    show({ p: active, origin: cover.getBoundingClientRect(), video })
  }
  useEffect(() => {
    const el = track.current
    let timer
    const wheel = (e) => {
      if (e.ctrlKey || (!e.shiftKey && Math.abs(e.deltaY) >= Math.abs(e.deltaX))) return
      e.preventDefault()
      go(target.current + Math.max(-1, Math.min(1, (e.deltaX || e.deltaY) / 130)))
      clearTimeout(timer)
      timer = setTimeout(() => move(0), 130)
    }
    el.addEventListener('wheel', wheel, { passive: false })
    const keys = (e) => {
      if (
        document.querySelector('dialog[open]') ||
        el.getBoundingClientRect().bottom < 0 ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey
      )
        return
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault()
        move(e.key === 'ArrowRight' ? 1 : -1)
      }
      if (e.key === 'Enter' && e.target === document.body) el.querySelector('.selected')?.click()
    }
    window.addEventListener('keydown', keys)
    return () => {
      el.removeEventListener('wheel', wheel)
      window.removeEventListener('keydown', keys)
      cancelAnimationFrame(raf.current)
      clearTimeout(timer)
    }
  }, [])
  function point(e) {
    if (drag.current) {
      const dx = e.clientX - drag.current.x
      if (Math.abs(dx) > 5 && !moved.current) {
        e.currentTarget.setPointerCapture(e.pointerId)
        moved.current = true
        drag.current.moving = true
      }
      if (moved.current) go(drag.current.from - dx / Math.max(55, e.currentTarget.offsetHeight * 0.22))
    }
    if (e.pointerType !== 'mouse' || !cursor.current) return
    const box = track.current.getBoundingClientRect()
    const x = e.clientX - box.left,
      y = e.clientY - box.top
    cursor.current.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)'
    const over = e.target.closest('.selected')
    cursor.current.className = 'archive-cursor visible' + (over ? ' over' : '')
    const tilt = over && !moved.current
    track.current.style.setProperty(
      '--tiltY',
      tilt ? ((x - box.width / 2) / box.height) * 15 + 'deg' : '0deg',
    )
    track.current.style.setProperty('--tiltX', tilt ? (y / box.height - 0.5) * -9 + 'deg' : '0deg')
  }
  function end() {
    if (!drag.current) return
    drag.current = null
    if (moved.current) move(0)
  }
  return (
    <section className="archive" aria-label="Invitation archive" aria-roledescription="carousel">
      <h1>
        A World of <em>Beautiful</em> Invitations.
      </h1>
      <div className="monogram left" aria-hidden="true">
        W
      </div>
      <div className="monogram right" aria-hidden="true">
        S
      </div>
      <div className="shelf-floor" />
      <div
        className="archive-track"
        ref={track}
        onPointerDown={(e) => {
          if (e.button === 0) {
            moved.current = false
            drag.current = { x: e.clientX, from: current.current }
          }
        }}
        onPointerMove={point}
        onPointerUp={end}
        onPointerCancel={end}
        onPointerLeave={() => {
          cursor.current.className = 'archive-cursor'
          track.current.style.removeProperty('--tiltY')
          track.current.style.removeProperty('--tiltX')
          if (!moved.current) end()
        }}
      >
        {slots.map((slot) => {
          const key = middle + slot,
            p = products[wrap(key)]
          const [paper, foil] = palette[p.colour] || ['#efe7cb', '#3b3026']
          return (
            <button
              key={key}
              className={'binding' + (slot === 0 ? ' selected' : '')}
              aria-label={(slot ? 'Select ' : 'Preview ') + p.name}
              tabIndex={slot === 0 ? 0 : -1}
              aria-hidden={slot !== 0 || undefined}
              style={{ ...pose(key - position), '--binding': paper, '--foil': foil }}
              onClick={(e) => {
                if (e.detail && moved.current) return
                slot ? go(key) : open()
              }}
            >
              <span className="binding-volume" aria-hidden="true">
                <span
                  className="binding-spine"
                  style={{ '--art': 'url(' + mediaUrl(p, p.thumbnail || p.media[0].file) + ')' }}
                >
                  <span className="stamp">✧</span>
                  <span className="binding-title">{p.name}</span>
                  <span className="binding-id">{p.id}</span>
                </span>
                <span className="binding-cover">
                  {Math.abs(slot) <= 1 && (
                    <Cover
                      key={p.id}
                      p={p}
                      draggable={false}
                      loading="eager"
                      fetchPriority={slot ? 'low' : 'high'}
                      sizes="(max-width: 760px) 58vw, 32vw"
                    />
                  )}
                </span>
                <span className="binding-back" />
              </span>
            </button>
          )
        })}
        <span ref={cursor} className="archive-cursor" aria-hidden="true">
          <span>Open</span>
        </span>
      </div>
      <button
        className="archive-open"
        aria-label={film ? 'Play ' + active.name + ' film' : 'Open ' + active.name}
        onClick={() => open(!!film)}
      >
        {film ? <Play size={14} fill="currentColor" /> : <Plus size={17} />}
      </button>
      <div className="archive-caption">
        <div className="archive-title">
          <button aria-label="Previous slide" onClick={() => move(-1)}>
            <ArrowLeft />
          </button>
          <div className="caption-line" aria-live="polite">
            <button key={middle} onClick={() => open()}>
              {active.name}
            </button>
          </div>
          <button aria-label="Next slide" onClick={() => move(1)}>
            <ArrowRight />
          </button>
        </div>
        <div className="caption-line archive-label">
          <a key={middle} href={'/collections/' + active.collections[0] + '/'}>
            {collections.find((c) => c.slug === active.collections[0]).title} / {active.id}
          </a>
        </div>
        <i />
        <div className="caption-line archive-meta">
          <span key={middle}>
            {active.colour} — {active.finish}
          </span>
        </div>
      </div>
      <div className="ruler">
        <div className="marks" style={{ '--steps': Math.max(1, count - 1) }}>
          {products.map((p, i) => (
            <span
              key={p.id}
              className={[
                i === index ? 'chosen' : '',
                showLabel(i, 12) ? '' : 'sparse',
                showLabel(i, 6) ? 'mobile-mark' : '',
              ].join(' ')}
              style={{ left: (i / Math.max(1, count - 1)) * 100 + '%' }}
            >
              {p.id}
            </span>
          ))}
          <i style={{ left: (index / Math.max(1, count - 1)) * 100 + '%' }} />
          <input
            type="range"
            aria-label="Choose invitation"
            min="0"
            max={count - 1}
            value={index}
            aria-valuetext={active.name}
            onChange={(e) => jump(+e.target.value)}
            onKeyDown={(e) => e.stopPropagation()}
          />
        </div>
        <div className="archive-bottom archive-label">
          <a href="#collections">
            Explore Collections <ArrowDown size={16} />
          </a>
          <span>Every Style. Every Era. Every Budget.</span>
          <a href="/cards/">
            Browse All Cards <ArrowUpRight size={16} />
          </a>
        </div>
      </div>
      {preview && <Preview {...preview} close={() => show(null)} />}
    </section>
  )
}
