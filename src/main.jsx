import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import { ErrorBoundary } from './components/ui/ErrorBoundary.jsx'
import { BloubProvider } from './components/bloub/BloubContext.jsx'
import './index.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <BloubProvider>
        <App />
      </BloubProvider>
    </ErrorBoundary>
  </StrictMode>,
)
