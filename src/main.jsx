import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import { registerSW } from 'virtual:pwa-register'

if (new URLSearchParams(window.location.search).get('medico') === '1') {
  document.querySelector('link[rel="manifest"]')?.setAttribute('href', `${import.meta.env.BASE_URL}medico.webmanifest`)
  document.title = 'Calculadora gestacional | LookaDoc'
}

registerSW({ immediate: true })

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
