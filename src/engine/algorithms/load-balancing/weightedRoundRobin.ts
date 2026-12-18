export function weightedRoundRobin<T extends { id: string; weight: number }>(
  items: T[],
  scores: Map<string, number>,
): T {
  let winner = items[0],
    best = -Infinity,
    total = 0;
  for (const item of items) {
    const score = (scores.get(item.id) ?? 0) + item.weight;
    scores.set(item.id, score);
    total += item.weight;
    if (score > best) {
      best = score;
      winner = item;
    }
  }
  scores.set(winner.id, best - total);
  return winner;
}
