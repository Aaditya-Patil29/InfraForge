export function roundRobin<T>(items: T[], cursor: number): T {
  return items[cursor % items.length];
}
