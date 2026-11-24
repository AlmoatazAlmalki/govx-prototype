export type GroupKey = "A" | "B" | "C" | "D";
export type TrialMetricKey = "time" | "repeated" | "errors" | "effort";

export interface TrialMetric {
  ar: string;
  unit: string;
  /** assumed mean for group A */
  a: number;
  sd: number;
  /** assumed relative reduction for groups B and C */
  B: number;
  C: number;
  /** GOVX target from the idea deck */
  target: number;
  min: number;
  max?: number;
  int: boolean;
  dec: number;
}

export const TRIAL_GROUPS: { k: GroupKey; ar: string; sub: string }[] = [
  { k: "A", ar: "الخدمة التقليدية", sub: "الخدمة كما هي اليوم" },
  { k: "B", ar: "بوابة موحدة", sub: "تجمع الخدمات، دون تنبؤ" },
  { k: "C", ar: "مساعد ذكاء اصطناعي", sub: "تفاعلي: يجيب عند السؤال" },
  { k: "D", ar: "GOVX", sub: "قياس وتنبؤ ومساعدة استباقية" },
];

export const TRIAL_METRICS: Record<TrialMetricKey, TrialMetric> = {
  time: { ar: "زمن الإنجاز", unit: "دقيقة", a: 42, sd: 11, B: 0.1, C: 0.12, target: 0.3, min: 5, int: false, dec: 1 },
  repeated: { ar: "تكرار إدخال البيانات", unit: "حقل", a: 14, sd: 4.5, B: 0.2, C: 0.05, target: 0.5, min: 0, int: true, dec: 1 },
  errors: { ar: "أخطاء المستفيد", unit: "خطأ", a: 3.2, sd: 1.8, B: 0.05, C: 0.2, target: 0.35, min: 0, int: true, dec: 2 },
  effort: { ar: "الجهد المُدرَك", unit: "درجة من 7", a: 4.4, sd: 1.3, B: 0.1, C: 0.15, target: 0.3, min: 1, max: 7, int: true, dec: 2 },
};

export function mulberry32(a: number) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gauss(r: () => number) {
  let u = 0;
  while (u === 0) u = r();
  const v = r();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export function groupMeans(metric: TrialMetricKey, effD: number): Record<GroupKey, number> {
  const M = TRIAL_METRICS[metric];
  return { A: M.a, B: M.a * (1 - M.B), C: M.a * (1 - M.C), D: M.a * (1 - effD) };
}

function drawVal(M: TrialMetric, mu: number, r: () => number) {
  let v = mu + M.sd * gauss(r);
  if (M.int) v = Math.round(v);
  if (v < M.min) v = M.min;
  if (M.max != null && v > M.max) v = M.max;
  return v;
}

export interface Participant {
  id: number;
  g: GroupKey;
  v: number;
  /** vertical jitter for the dot plot, 0..1 */
  jit: number;
}

/** equal allocation, shuffled order = random assignment */
export function simulate(metric: TrialMetricKey, effD: number, n: number, seed: number): Participant[] {
  const M = TRIAL_METRICS[metric], mu = groupMeans(metric, effD), r = mulberry32(seed), labels: GroupKey[] = [];
  (["A", "B", "C", "D"] as GroupKey[]).forEach((g) => {
    for (let j = 0; j < n; j++) labels.push(g);
  });
  for (let j = labels.length - 1; j > 0; j--) {
    const k = Math.floor(r() * (j + 1));
    const t = labels[j];
    labels[j] = labels[k];
    labels[k] = t;
  }
  return labels.map((g, j) => ({ id: j + 1, g, v: drawVal(M, mu[g], r), jit: r() }));
}

/** two-sided 95% t quantile (Cornish-Fisher expansion) */
export function tq(df: number) {
  const z = 1.959964, z3 = z ** 3, z5 = z ** 5, z7 = z ** 7;
  return z + (z3 + z) / (4 * df) + (5 * z5 + 16 * z3 + 3 * z) / (96 * df * df) + (3 * z7 + 19 * z5 + 17 * z3 - 15 * z) / (384 * df ** 3);
}

export interface Desc {
  n: number;
  m: number;
  sd: number;
  lo: number;
  hi: number;
}

export function desc(xs: number[]): Desc {
  const n = xs.length, m = xs.reduce((a, b) => a + b, 0) / n;
  const sd = Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (n - 1)), h = (tq(n - 1) * sd) / Math.sqrt(n);
  return { n, m, sd, lo: m - h, hi: m + h };
}

export interface Comparison {
  d: number;
  lo: number;
  hi: number;
  df: number;
  base: number;
  rel: number;
  relLo: number;
  relHi: number;
  g: number;
  gLo: number;
  gHi: number;
}

/** y minus x: Welch CI for the mean difference, Hedges' g with approximate CI */
export function compare(x: number[], y: number[]): Comparison {
  const a = desc(x), b = desc(y), d = b.m - a.m, va = a.sd ** 2 / a.n, vb = b.sd ** 2 / b.n, se = Math.sqrt(va + vb);
  const df = va + vb > 0 ? (va + vb) ** 2 / ((va * va) / (a.n - 1) + (vb * vb) / (b.n - 1)) : a.n + b.n - 2;
  const h = tq(Math.max(df, 1)) * se;
  const sp = Math.sqrt(((a.n - 1) * a.sd ** 2 + (b.n - 1) * b.sd ** 2) / (a.n + b.n - 2));
  const J = 1 - 3 / (4 * (a.n + b.n) - 9), g = sp > 0 ? (J * d) / sp : 0;
  const seg = Math.sqrt((a.n + b.n) / (a.n * b.n) + (g * g) / (2 * (a.n + b.n)));
  return { d, lo: d - h, hi: d + h, df, base: a.m, rel: d / a.m, relLo: (d - h) / a.m, relHi: (d + h) / a.m, g, gLo: g - 1.96 * seg, gHi: g + 1.96 * seg };
}

export interface PowerResult {
  pA: number;
  pC: number;
  relLo: number;
  relHi: number;
}

/** share of repeated trials where D shows a reduction whose whole 95% CI is below zero */
export function power(metric: TrialMetricKey, effD: number, n: number, reps: number, seed: number): PowerResult {
  const M = TRIAL_METRICS[metric], mu = groupMeans(metric, effD), r = mulberry32(seed), rels: number[] = [];
  let hitA = 0, hitC = 0;
  for (let k = 0; k < reps; k++) {
    const A: number[] = [], C: number[] = [], D: number[] = [];
    for (let j = 0; j < n; j++) {
      A.push(drawVal(M, mu.A, r));
      C.push(drawVal(M, mu.C, r));
      D.push(drawVal(M, mu.D, r));
    }
    const ca = compare(A, D), cc = compare(C, D);
    if (ca.hi < 0) hitA++;
    if (cc.hi < 0) hitC++;
    rels.push(ca.rel);
  }
  rels.sort((a, b) => a - b);
  return { pA: hitA / reps, pC: hitC / reps, relLo: rels[Math.floor(reps * 0.025)], relHi: rels[Math.floor(reps * 0.975)] };
}

export function niceTicks(lo: number, hi: number, count: number) {
  const raw = (hi - lo) / count, p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p;
  const step = (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * p, out: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(+v.toFixed(6));
  return out;
}
