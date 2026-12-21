import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import AppProviders from './AppProviders.jsx'
import './styles/tokens.css'
import './styles/base.css'
import './styles/landing.css'
import './styles/landing-motion.css'
import './styles/workspace.css'
import './styles/events.css'
import './styles/roles.css'
import './styles/calendar.css'
import './styles/dashboard.css'
import './styles/theme.css'
import './styles/refine.css'
import './styles/featured.css'
import './styles/content.css'
import './styles/motion.css'
import './styles/auth.css'
import './styles/dark.css'

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AppProviders>
        <App />
      </AppProviders>
    </BrowserRouter>
  </React.StrictMode>,
)
