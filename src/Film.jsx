import React, { useState } from 'react'
import { mediaUrl } from './data.js'
export function Film({ p, m, play }) {
  const [error, set] = useState(false)
  return error ? (
    <span className="missing">Video unavailable. Please try again later.</span>
  ) : (
    <video
      aria-label={m.alt}
      muted
      playsInline
      controls
      autoPlay={play}
      preload="metadata"
      poster={mediaUrl(p, m.poster)}
      src={mediaUrl(p, m.file)}
      onError={() => set(true)}
    />
  )
}
