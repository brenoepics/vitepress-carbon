import './styles/common.css'
import { type Theme } from 'vitepress'
import Layout from './Layout.vue'

export { useLayout, type CarbonLayout } from './composables/layout.js'
export { useSidebar } from './composables/sidebar.js'
export { useLocalNav } from './composables/local-nav.js'

const VPCarbon: Theme & { Layout: typeof Layout } = { Layout }

export { VPCarbon }

export type { ThemeConfig } from './config/baseConfig.js'
