import { CacheStore } from "./CacheStore";
export function fifo(capacity: number, ttl: number): CacheStore {
  return new CacheStore(capacity, ttl, "FIFO");
}
