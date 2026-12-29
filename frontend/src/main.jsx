import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import AuthProvider from './context/AuthProvider.jsx'
import { configureAuth } from './services/authService.js'

const configurationError = configureAuth()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {configurationError ? (
      <main role="alert" className="mx-auto max-w-xl p-8 text-red-800">{configurationError}</main>
    ) : (
      <AuthProvider><App /></AuthProvider>
    )}
  </StrictMode>,
)
