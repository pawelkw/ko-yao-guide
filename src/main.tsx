import { render } from 'preact'
import { App } from './app.tsx'
import { startOffline } from './lib/offline.ts'
import '@fontsource/mitr/latin-500.css'
import '@fontsource/mitr/latin-ext-500.css'
import '@fontsource/mitr/thai-500.css'
import '@fontsource-variable/anuphan/wght.css'
import './styles.css'

render(<App />, document.getElementById('app')!)
void startOffline()
