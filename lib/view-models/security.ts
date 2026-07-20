export function classifyFindingSeverity(maximum: number, current: number, category: string, threats: string[]) {
  const remaining = Math.max(0, maximum - current);
  const sensitive = /identity|authentication|privilege|data|information protection/i.test(`${category} ${threats.join(" ")}`);
  return remaining >= 10 || (remaining >= 5 && sensitive) ? "Critical" as const : remaining >= 5 || sensitive ? "High" as const : remaining >= 2 ? "Significant" as const : null;
}
