/** signed number with a true minus sign, e.g. "+1.90" / "−0.50" */
export const sgn = (v: number, dec: number) => (v < 0 ? "−" : v > 0 ? "+" : "") + Math.abs(v).toFixed(dec);

/** signed whole percent, e.g. "−29%" */
export const fpc = (v: number) => {
  const r = Math.round(v * 100);
  return (r < 0 ? "−" : r > 0 ? "+" : "") + Math.abs(r) + "%";
};

/** minutes as mm:ss */
export function mmss(min: number) {
  const s = Math.round(min * 60);
  return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
}

export function band(score: number): ["low" | "mid" | "high", string] {
  return score < 30 ? ["low", "منخفض"] : score < 55 ? ["mid", "متوسط"] : ["high", "مرتفع"];
}
