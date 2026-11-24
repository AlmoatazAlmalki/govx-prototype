import { describe, expect, it } from "vitest";
import { loadReferenceBlock } from "../referenceBlocks";
import { TRIAL_METRICS, compare, desc, power, simulate, tq, type TrialMetricKey } from "./stats";

type RefApi = {
  simulate: typeof simulate;
  compare: typeof compare;
  power: typeof power;
};
const ref = loadReferenceBlock<RefApi>("/*TRIAL-START*/", "/*TRIAL-END*/", ["simulate", "compare", "power"]);
const metrics = Object.keys(TRIAL_METRICS) as TrialMetricKey[];

describe("trial statistics", () => {
  it("t quantiles match tables", () => {
    expect(tq(5)).toBeCloseTo(2.5706, 1);
    expect(tq(11)).toBeCloseTo(2.201, 2);
    expect(tq(22)).toBeCloseTo(2.0739, 2);
  });

  it("describes a sample", () => {
    const d = desc([1, 2, 3, 4, 5]);
    expect(d.m).toBe(3);
    expect(d.sd).toBeCloseTo(1.5811, 3);
  });

  it("allocates participants equally to the four groups", () => {
    const data = simulate("time", 0.3, 12, 1095);
    const counts: Record<string, number> = {};
    data.forEach((p) => (counts[p.g] = (counts[p.g] || 0) + 1));
    expect(counts).toEqual({ A: 12, B: 12, C: 12, D: 12 });
  });

  it.each(metrics)("keeps false positives near the nominal rate when GOVX has no effect (%s)", (m) => {
    expect(power(m, 0, 12, 1000, 777).pA).toBeLessThan(0.06);
  });

  it("returns finite results across the slider range", () => {
    for (const m of metrics)
      for (let e = 0; e <= 0.6; e += 0.05)
        for (const seed of [1, 1095, 9999]) {
          const data = simulate(m, e, 12, seed);
          const A = data.filter((p) => p.g === "A").map((p) => p.v);
          const D = data.filter((p) => p.g === "D").map((p) => p.v);
          const c = compare(A, D);
          for (const v of [c.d, c.lo, c.hi, c.g, c.gLo, c.gHi, c.rel]) expect(Number.isFinite(v)).toBe(true);
        }
  });
});

describe("trial statistics match the reference prototype", () => {
  it.each(metrics)("simulate and power give identical output (%s)", (m) => {
    for (const n of [12, 30]) {
      const eff = TRIAL_METRICS[m].target;
      expect(simulate(m, eff, n, 1095)).toEqual(ref.simulate(m, eff, n, 1095));
      expect(power(m, eff, n, 300, 777)).toEqual(ref.power(m, eff, n, 300, 777));
    }
  });
});
