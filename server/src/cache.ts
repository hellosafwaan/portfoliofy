import { LRUCache } from 'lru-cache';

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const cache = new LRUCache<string, any>({
  max: 500,
  ttl: ONE_DAY_MS,
});

export function cacheGet<T>(key: string): T | undefined {
  return cache.get(key) as T | undefined;
}

export function cacheSet(key: string, value: unknown): void {
  cache.set(key, value);
}

export function cacheDelete(key: string): void {
  cache.delete(key);
}

export function cacheInvalidateUser(userId: string): void {
  cache.delete(`resumes:${userId}`);
  cache.delete(`users:${userId}`);
}

export function cacheInvalidateUsername(username: string): void {
  cache.delete(`usernames:${username}`);
}
