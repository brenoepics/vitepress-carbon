<script lang="ts" setup>
import { computed, useId } from 'vue'
import VPFlyout from './VPFlyout.vue'
import type { NavFit } from '../composables/nav-overflow'
import { useAppearanceSwitch } from '../composables/nav'
import VPMenuGroup from './VPMenuGroup.vue'
import VPMenuLink from './VPMenuLink.vue'
import VPSwitchAppearance from './VPSwitchAppearance.vue'
import VPSocialLinks from './VPSocialLinks.vue'
import { useData } from '../composables/data'
import { localeAttributes, useLanguages } from '../composables/langs'

const props = defineProps<{ fit?: NavFit }>()
const appearanceId = useId()
const hasAppearance = useAppearanceSwitch()
const { theme } = useData()
const { localeLinks, currentLang } = useLanguages({ correspondingLink: true })

const items = computed(
  () => theme.value.nav?.slice(props.fit?.count ?? Infinity) ?? []
)
const translations = computed(
  () =>
    !props.fit?.translations &&
    localeLinks.value.length &&
    currentLang.value.label
)
const appearance = computed(() => !props.fit?.appearance && hasAppearance.value)
const social = computed(
  () => !props.fit?.social && theme.value.socialLinks?.length
)
</script>

<template>
  <VPFlyout
    v-if="items.length || translations || appearance || social"
    class="VPNavBarExtra"
    :label="theme.extraMenuLabel || 'More options'"
  >
    <div v-if="items.length" class="group">
      <template v-for="(item, index) in items" :key="index">
        <VPMenuLink v-if="'link' in item" :item="item" />
        <component
          v-else-if="'component' in item"
          :is="item.component"
          v-bind="item.props"
          menu
        />
        <VPMenuGroup v-else :text="item.text" :items="item.items" />
      </template>
    </div>
    <div v-if="translations" class="group translations">
      <p class="trans-title">
        <bdi>{{ currentLang.label }}</bdi>
      </p>

      <template v-for="locale in localeLinks" :key="locale.link">
        <VPMenuLink :item="locale" v-bind="localeAttributes(locale)" />
      </template>
    </div>

    <div v-if="appearance" class="group">
      <div class="item appearance">
        <p :id="appearanceId" class="label">
          {{ theme.darkModeSwitchLabel || 'Appearance' }}
        </p>
        <div class="appearance-action">
          <VPSwitchAppearance :aria-labelledby="appearanceId" />
        </div>
      </div>
    </div>

    <div v-if="social && theme.socialLinks" class="group">
      <div class="item social-links">
        <VPSocialLinks class="social-links-list" :links="theme.socialLinks" />
      </div>
    </div>
  </VPFlyout>
</template>

<style scoped>
.VPNavBarExtra {
  display: none;
}

@media (min-width: 768px) {
  .VPNavBarExtra {
    display: block;
  }
}

.trans-title {
  padding-inline: var(--vp-space-12) var(--vp-space-24);
  line-height: var(--vp-space-32);
  font-size: var(--vp-font-size-sm);
  font-weight: 700;
  color: var(--vp-c-text-1);
}

.item.appearance,
.item.social-links {
  display: flex;
  align-items: center;
  padding: 0 12px;
}

.item.appearance {
  min-width: 176px;
  white-space: normal;
  overflow-wrap: anywhere;
}

.appearance-action {
  margin-inline-end: calc(-1 * var(--vp-space-2));
}

.social-links-list {
  flex-wrap: wrap;
  margin: -4px -8px;
}
</style>
