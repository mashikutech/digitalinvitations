import ClientPortal from './components/pages/ClientPortal.jsx'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { PermissionsProvider } from './context/PermissionsProvider.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/^\/track\/?$/.test(window.location.pathname) ? <ClientPortal /> : <PermissionsProvider>
    <App />
    </PermissionsProvider>}
  </StrictMode>,
)
