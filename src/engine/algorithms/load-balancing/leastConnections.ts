export function leastConnections<T extends { active: number }>(
  items: T[],
  cursor: number,
): T {
  let winner = items[cursor % items.length];
  for (let i = 1; i < items.length; i++) {
    const item = items[(cursor + i) % items.length];
    if (item.active < winner.active) winner = item;
  }
  return winner;
}
