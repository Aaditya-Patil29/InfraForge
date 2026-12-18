export function random<T>(items: T[], sample: number): T {
  return items[Math.floor(sample * items.length)];
}
