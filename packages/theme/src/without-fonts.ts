import type { Theme } from 'vitepress'
import { VPCarbon } from './theme/index.js'
import VPBadge from './theme/components/VPBadge.vue'

export * from './theme/index.js'
export type {
  CarbonTheme,
  CarbonTheme as DefaultTheme
} from './theme/CarbonTheme.js'
export { VPBadge }

// The default theme follows VitePress conventions. The named VPCarbon
// export stays registration-free for existing sites with a custom Badge.
const theme: typeof VPCarbon & {
  enhanceApp: NonNullable<Theme['enhanceApp']>
} = {
  ...VPCarbon,
  enhanceApp({ app }) {
    if (!app.component('Badge')) app.component('Badge', VPBadge)
  }
}

export default theme
export { default as VPButton } from './theme/components/VPButton.vue'
export { default as VPDocAsideSponsors } from './theme/components/VPDocAsideSponsors.vue'
export { default as VPFeatures } from './theme/components/VPFeatures.vue'
export { default as VPHomeContent } from './theme/components/VPHomeContent.vue'
export { default as VPHomeFeatures } from './theme/components/VPHomeFeatures.vue'
export { default as VPHomeHero } from './theme/components/VPHomeHero.vue'
export { default as VPHomeSponsors } from './theme/components/VPHomeSponsors.vue'
export { default as VPIcon } from './theme/components/VPIcon.vue'
export { default as VPImage } from './theme/components/VPImage.vue'
export { default as VPLink } from './theme/components/VPLink.vue'
export { default as VPNavBarSearch } from './theme/components/VPNavBarSearch.vue'
export { default as VPSocialLink } from './theme/components/VPSocialLink.vue'
export { default as VPSocialLinks } from './theme/components/VPSocialLinks.vue'
export { default as VPSponsors } from './theme/components/VPSponsors.vue'
export { default as VPTeamMembers } from './theme/components/VPTeamMembers.vue'
export { default as VPTeamPage } from './theme/components/VPTeamPage.vue'
export { default as VPTeamPageSection } from './theme/components/VPTeamPageSection.vue'
export { default as VPTeamPageTitle } from './theme/components/VPTeamPageTitle.vue'
