import { useLayout } from './layout.js'

export function useLocalNav() {
  const { headers, hasLocalNav } = useLayout()
  return { headers, hasLocalNav }
}
