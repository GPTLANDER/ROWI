import React from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import './style.css'
import './archive.css'
import { renderPage } from './App.jsx'
import { pages } from './data.js'

const path = location.pathname.replace(/\/?$/, '/')
document.title = pages.find((p) => p.path === path)?.title || 'Page not found | Wedding Studio'
const container = document.getElementById('root')
const view = await renderPage(path)
if (container.hasChildNodes()) hydrateRoot(container, view)
else createRoot(container).render(view)
