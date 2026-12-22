const cache = new Map<string, { value: unknown; updatedAt: number }>()

export function getClientCache<T>(key: string): T | undefined {
  const entry = cache.get(key)
  return entry ? (entry.value as T) : undefined
}

export function setClientCache<T>(key: string, value: T): void {
  cache.set(key, { value, updatedAt: Date.now() })
}

export function deleteClientCache(key: string): void {
  cache.delete(key)
}

export function clearAllClientCache(): void {
  cache.clear()
}
