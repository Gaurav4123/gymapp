import { createRoot } from 'react-dom/client'
import '@fontsource-variable/archivo/standard.css'
import { App } from './App'
import { Update } from './components/Update'
import './style.css'

createRoot(document.getElementById('root')!).render(<><App /><Update /></>)
