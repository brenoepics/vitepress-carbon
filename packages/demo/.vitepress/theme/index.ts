import type { EnhanceAppContext } from 'vitepress'
import { VPCarbon } from 'vitepress-carbon'

// uncomment to test CSS variables override
// import './override.css'
import { h } from 'vue'
import CreateRepoComponent from './components/CreateRepoComponent.vue'
import ContributorWall from './components/ContributorWall.vue'
import ScrollReveal from './components/ScrollReveal.vue'

export default {
  ...VPCarbon,
  Layout: () => {
    return h(VPCarbon.Layout!, null, {
      'nav-bar-content-menu-after': () => h(CreateRepoComponent)
    })
  },
  enhanceApp({ app, router }: EnhanceAppContext) {
    // Enter and leave the key-handling page in a fresh document, including
    // history navigation. VitePress has already updated location at this point.
    if (typeof window !== 'undefined') {
      const onGenerator = () =>
        /\/generate(?:\.html)?\/?$/.test(location.pathname)
      const initial = onGenerator()
      router.onBeforePageLoad = () => {
        if (initial !== onGenerator()) {
          location.reload()
          return false
        }
      }
    }
    app.component('ContributorWall', ContributorWall)
    app.component('ScrollReveal', ScrollReveal)
  }
}
