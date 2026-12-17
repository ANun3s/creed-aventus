import { createRoot, hydrateRoot } from 'react-dom/client'
import './styles/main.css'
import App from './App'

const root = document.getElementById('root')!
if (root.firstElementChild) hydrateRoot(root, <App />)
else createRoot(root).render(<App />)
