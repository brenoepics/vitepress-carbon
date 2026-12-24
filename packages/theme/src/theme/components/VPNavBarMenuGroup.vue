<script lang="ts" setup>
import type { CarbonTheme } from '../CarbonTheme.js'
import { useData } from '../composables/data'
import { useActiveNavGroup } from '../composables/nav'
import VPFlyout from './VPFlyout.vue'

const props = defineProps<{
  item: CarbonTheme.NavItemWithChildren
}>()

const { theme } = useData()
const active = useActiveNavGroup(() => props.item)
</script>

<template>
  <VPFlyout
    class="VPNavBarMenuGroup"
    :class="{ active }"
    :button="item.text"
    :label="item.text ? undefined : theme.extraMenuLabel || 'More options'"
    :items="item.items"
  />
</template>
