/** entry with the highest step index, or null */
export function latest<T>(obj: Record<number, T>): T | null {
  const ks = Object.keys(obj).map(Number).sort((a, b) => b - a);
  return ks.length ? obj[ks[0]] : null;
}
