interface RateLimitEntry {
  count: number
  resetAt: number
}

const rateLimitStore = new Map<string, RateLimitEntry>()

export function checkRateLimit(userId: string, action: string, maxRequests: number = 3, windowMs: number = 60000): boolean {
  const key = `${userId}:${action}`
  const now = Date.now()
  const entry = rateLimitStore.get(key)

  if (!entry || now > entry.resetAt) {
    rateLimitStore.set(key, {
      count: 1,
      resetAt: now + windowMs,
    })
    return true
  }

  if (entry.count >= maxRequests) {
    return false
  }

  entry.count++
  return true
}

export function getRemainingTime(userId: string, action: string): number {
  const key = `${userId}:${action}`
  const entry = rateLimitStore.get(key)

  if (!entry) return 0

  const remaining = entry.resetAt - Date.now()
  return remaining > 0 ? Math.ceil(remaining / 1000) : 0
}
