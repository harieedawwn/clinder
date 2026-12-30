import { mount } from 'svelte'
import './styles/fonts-ui.css'
import './styles/fonts-lora.css'
import './styles/tokens.css'
import './styles/motion.css'
import './styles/desk.css'
import './styles/base.css'
import './styles/feedback.css'
import './styles/rich.css'
import App from './App.svelte'
import { loadSettings } from './state/settings.svelte'

// The v3 taste gate is its own page, not a view: it brings its own tokens and must not touch the app (dropped in P33).
const isLook = () => location.hash.startsWith('#/lab/look')
const look = isLook()
window.addEventListener('hashchange', () => { if (isLook() !== look) location.reload() })

// Load settings before first paint so the saved theme never flashes.
void loadSettings().finally(async () => {
  const Root = look ? (await import('./lab/look/LookLab.svelte')).default : App
  mount(Root, { target: document.getElementById('app')! })
})
