export class CacheStore {
  private entries = new Map<
    string,
    { expires: number; used: number; count: number; inserted: number }
  >();
  private order = 0;
  constructor(
    privateCapacity: number,
    privateTtl: number,
    privatePolicy: string,
  ) {
    this.capacity = Math.max(1, privateCapacity);
    this.ttl = privateTtl;
    this.policy = privatePolicy;
  }
  private capacity: number;
  private ttl: number;
  private policy: string;
  get(key: string, now: number): boolean {
    const value = this.entries.get(key);
    if (!value) return false;
    if (value.expires <= now) {
      this.entries.delete(key);
      return false;
    }
    value.used = ++this.order;
    value.count++;
    return true;
  }
  put(key: string, now: number): void {
    if (this.ttl === 0) return;
    for (const [id, item] of this.entries)
      if (item.expires <= now) this.entries.delete(id);
    if (!this.entries.has(key) && this.entries.size >= this.capacity) {
      let victim = "",
        lowest = Infinity;
      for (const [id, item] of this.entries) {
        const score =
          this.policy === "LRU"
            ? item.used
            : this.policy === "LFU"
              ? item.count
              : item.inserted;
        if (score < lowest) {
          lowest = score;
          victim = id;
        }
      }
      this.entries.delete(victim);
    }
    this.entries.set(key, {
      expires: now + this.ttl,
      used: ++this.order,
      count: 1,
      inserted: this.order,
    });
  }
}
