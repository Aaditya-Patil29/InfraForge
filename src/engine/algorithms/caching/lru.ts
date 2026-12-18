import { CacheStore } from "./CacheStore";
export function lru(capacity: number, ttl: number): CacheStore {
  return new CacheStore(capacity, ttl, "LRU");
}
