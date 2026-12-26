import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

/** A filter kept in the address (?area=Web), so it survives going back, reloading and sharing. */
export function useFilterQuery<T extends string>(key: string, options: readonly T[]) {
  const route = useRoute()
  const router = useRouter()
  return computed<T>({
    get: () => options.find((o) => o.toLowerCase() === String(route.query[key] ?? '').toLowerCase()) ?? options[0]!,
    set: (v) => void router.replace({ query: { ...route.query, [key]: v === options[0] ? undefined : v } }),
  })
}
