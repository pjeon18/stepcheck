import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './styles/tokens.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)

// Dev-only handle for jumping between screens from the console: sc.getState().home('ladder', { subject: 'algebra' })
if (import.meta.env.DEV) import('./lib/store').then((m) => ((window as any).sc = m.useStore))
