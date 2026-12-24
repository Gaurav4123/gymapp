import { createRoot } from 'react-dom/client'
import '@fontsource-variable/archivo/standard.css'
import { App } from './App'
import { saveForOffline } from './offline'
import './style.css'

createRoot(document.getElementById('root')!).render(<App />)
void saveForOffline()
