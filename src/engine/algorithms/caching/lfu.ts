import { CacheStore } from "./CacheStore";
export function lfu(capacity: number, ttl: number): CacheStore {
  return new CacheStore(capacity, ttl, "LFU");
}
