import { describe, expect, it } from "vitest";
import { loadReferenceBlock } from "../referenceBlocks";
import { PERSONAS, STEPS, THRESH } from "./data";
import { bootState, journeyReducer, newState, predEvalRows, respond, step } from "./engine";
import type { JourneyState, PersonaKey } from "./types";

type Api = {
  newState: (pk: PersonaKey) => JourneyState;
  step: (S: JourneyState) => void;
  respond: (S: JourneyState, ok: boolean) => void;
  predEvalRows: (S: JourneyState) => unknown[];
};

const ref = loadReferenceBlock<Api>("/*ENGINE-START*/", "/*ENGINE-END*/", ["newState", "step", "respond", "predEvalRows"]);
const port: Api = { newState, step, respond, predEvalRows };

function run(api: Api, pk: PersonaKey, decisions: boolean[]) {
  const S = api.newState(pk);
  let d = 0, guard = 0;
  while (S.phase !== "done" && guard++ < 200) {
    if (S.phase === "await") {
      api.respond(S, decisions[d++] ?? true);
      continue;
    }
    api.step(S);
  }
  return S;
}

const plain = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
const cases: [PersonaKey, boolean[]][] = [];
for (const pk of Object.keys(PERSONAS) as PersonaKey[])
  for (const a of [true, false]) for (const b of [true, false]) cases.push([pk, [a, b]]);

describe("journey engine matches the reference prototype", () => {
  it.each(cases)("%s with decisions %j", (pk, decisions) => {
    const a = run(ref, pk, decisions);
    const b = run(port, pk, decisions);
    expect(b.phase).toBe("done");
    expect(plain(b)).toEqual(plain(a));
    // the reference left `ref` undefined when no intervention existed; the port stores false
    const refRows = (ref.predEvalRows(a) as { ref?: boolean }[]).map((r) => ({ ...r, ref: !!r.ref }));
    expect(plain(port.predEvalRows(b))).toEqual(plain(refRows));
  });
});

describe("journey engine rules", () => {
  it.each(cases)("%s %j: intervenes exactly when the probability crosses the threshold", (pk, decisions) => {
    const S = run(port, pk, decisions);
    for (const pr of Object.values(S.preds)) expect(!!S.iv[pr.i]).toBe(pr.p >= THRESH);
    for (const iv of Object.values(S.iv)) {
      if (iv.status === "accepted") expect(PERSONAS[pk].steps[STEPS[iv.i].id][iv.key]).toBeDefined();
    }
    expect(S.done).toHaveLength(7);
  });

  it("logs every decision on a level 2 or 3 intervention as an audit entry", () => {
    const S = run(port, "khaled", [false]);
    const audits = S.log.filter((e) => e.kind === "audit").map((e) => e.text);
    expect(audits.some((t) => t.includes("المستوى 1"))).toBe(true);
    expect(audits.some((t) => t.includes("المستوى 3") && t.includes("الموظف المختص") && t.includes("رفض"))).toBe(true);
  });

  it("never intervenes for Noura", () => {
    expect(Object.keys(run(port, "noura", []).iv)).toHaveLength(0);
  });

  it("opens Sara's journey at the step-4 consent prompt", () => {
    const S = bootState("sara", true);
    expect(S.phase).toBe("await");
    expect(S.i).toBe(3);
    expect(S.iv[3].key).toBe("automate");
    expect(S.iv[2].status).toBe("accepted");
  });

  it("reducer does not mutate the previous state, so StrictMode double calls are safe", () => {
    const S = bootState("sara", true);
    const before = plain(S);
    const once = journeyReducer(S, { type: "respond", ok: true });
    const twice = journeyReducer(S, { type: "respond", ok: true });
    expect(plain(S)).toEqual(before);
    expect(plain(once)).toEqual(plain(twice));
    expect(once.phase).toBe("execute");
  });
});
