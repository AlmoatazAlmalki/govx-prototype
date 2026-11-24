import { DIMS, EST0, FRICTION, INTERCEPT, IV, PERSONAS, SCOPE, STEPS, THRESH } from "./data";
import type {
  Dim,
  FrictionType,
  Intervention,
  IvKey,
  JourneyState,
  LogKind,
  Metrics,
  Option,
  PersonaKey,
  PredEvalRow,
  Prediction,
  Term,
  Totals,
  VariantKey,
  Persona,
} from "./types";

export const fmt2 = (x: number) => x.toFixed(2);

export function newState(pk: PersonaKey): JourneyState {
  return {
    pk, i: 0, phase: "predict", stage: [], view: { i: 0, mode: "upcoming" }, preds: {}, iv: {}, done: [], log: [], clock: 0,
    est: structuredClone(EST0), learn: [], evals: {}, status: "", statusWait: false,
  };
}

function addLog(S: JourneyState, kind: LogKind, code: string, text: string, t?: number) {
  S.log.push({ kind, code, text, t: t == null ? S.clock : t });
}

export function sumM(list: Metrics[]): Totals {
  const o: Totals = { t: 0, st: 0, er: 0, wt: 0, ho: 0, rp: 0, dc: 0, ef: 0, hp: 0 };
  list.forEach((m) => {
    for (const k in o) o[k as keyof Totals] += m[k as keyof Totals];
  });
  o.ef = list.length ? o.ef / list.length : 0;
  return o;
}

export function normDim(d: Dim, v: number, level: "step" | "j") {
  if (d.effort) return Math.max(0, Math.min(1, (v - 1) / 6));
  return Math.min(1, v / ((level === "step" ? d.stepCap : d.jCap) as number));
}

export function score(m: Totals, level: "step" | "j") {
  return Math.round((100 * DIMS.reduce((a, d) => a + normDim(d, m[d.k], level), 0)) / DIMS.length);
}

/** a step counts as friction when it had an error, a handoff, a help request, or a wait of 10+ minutes */
export function friction(m: Totals) {
  return m.er > 0 || m.ho > 0 || m.hp > 0 || m.wt >= 10;
}

export function resolved(type: FrictionType, m: Totals) {
  switch (type) {
    case "data_error": return m.er === 0;
    case "ext_doc": return m.ho === 0;
    case "usability": return m.er === 0 && m.hp === 0;
    case "abandon": return m.er === 0 && m.hp === 0;
    case "review_error": return m.er === 0;
  }
}

function ctx(S: JourneyState) {
  const last = S.done[S.done.length - 1];
  if (!last) return { errLast: 0, dwell: 1 };
  return { errLast: last.m.er, dwell: last.m.t / STEPS[last.i].median };
}

function frictionType(top: Term | undefined, i: number): FrictionType {
  if (!top) return "usability";
  switch (top.k) {
    case "addr": return "data_error";
    case "extDoc": return "ext_doc";
    case "lowlit": return i === 2 ? "usability" : "abandon";
    case "err": return i === 5 ? "review_error" : "usability";
  }
  return "usability";
}

/** transparent logistic scoring rule with assumed weights; not a trained model */
export function predict(P: Persona, i: number, c: { errLast: number; dwell: number }): Prediction {
  const s = STEPS[i], f = P.f, T: Term[] = [];
  if (s.prior) T.push({ k: "prior", ar: "طبيعة خطوة «" + s.name + "»", v: s.prior });
  if (f.first) T.push({ k: "first", ar: "أول تجديد لهذه الوثيقة", v: 0.7 });
  if (i === 2 && f.addr) T.push({ k: "addr", ar: "العنوان الوطني تغيّر منذ آخر معاملة", v: 1.6 });
  if (i === 3 && f.extDoc) T.push({ k: "extDoc", ar: "الخطوة تطلب إفادة غير متوفرة من الجهة (ب)", v: 1.9 });
  if (f.lowlit && s.ll) T.push({ k: "lowlit", ar: "تعثّر مسجّل في جلسات سابقة مشابهة", v: s.ll });
  if (c.errLast) T.push({ k: "err", ar: c.errLast === 1 ? "خطأ في الخطوة السابقة" : "أخطاء متعددة في الخطوة السابقة", v: 0.8 * Math.min(c.errLast, 2) });
  const dw = Math.min(c.dwell, 2);
  if (dw > 1.05) T.push({ k: "dwell", ar: "بطء في الخطوة السابقة مقارنة بالوسيط", v: Math.round(80 * (dw - 1)) / 100 });
  const z = INTERCEPT + T.reduce((a, t) => a + t.v, 0);
  const p = 1 / (1 + Math.exp(-z));
  const pos = T.filter((t) => t.v > 0).sort((a, b) => b.v - a.v);
  return { i, z, p, terms: T, type: frictionType(pos[0], i) };
}

function options(S: JourneyState, type: FrictionType): Option[] {
  return (Object.entries(S.est[type]) as [IvKey, [number, number]][])
    .map(([k, [a, b]]) => ({ k, est: a / (a + b), n: a + b, level: IV[k].level }))
    .sort((x, y) => y.est - x.est);
}

/** variant used for step i; ignoreOwn = counterfactual without this step's own intervention */
export function variantFor(S: JourneyState, i: number, ignoreOwn: boolean): VariantKey {
  const sv = PERSONAS[S.pk].steps[STEPS[i].id], iv = S.iv[i];
  if (!ignoreOwn && iv && iv.status === "accepted" && sv[iv.key]) return iv.key;
  for (const k of Object.keys(sv) as VariantKey[]) {
    if (!k.startsWith("after_")) continue;
    const dep = k.slice(6);
    if (Object.values(S.iv).some((x) => x.i < i && x.status === "accepted" && x.key === dep)) return k;
  }
  return "base";
}

export function metricsFor(pk: PersonaKey, i: number, vk: VariantKey): Metrics {
  return PERSONAS[pk].steps[STEPS[i].id][vk] as Metrics;
}

export function fieldsWord(n: number) {
  return n === 1 ? "حقل واحد" : n === 2 ? "حقلين" : n <= 10 ? n + " حقول" : n + " حقلًا";
}

function eventsFor(i: number, m: Metrics): [string, string][] {
  const s = STEPS[i], n = m.n, ev: [string, string][] = [];
  ev.push(["step.start", "بدء خطوة «" + s.name + "»"]);
  (n.extra || []).forEach((e) => ev.push(e));
  if (m.rp) ev.push(["data.reentry", n.rpNote || "إعادة إدخال " + fieldsWord(m.rp) + " موجودة لدى الجهات"]);
  (n.errs || []).forEach((e) => ev.push(["validation.error", e]));
  if (m.hp) ev.push(["help.request", n.help || "طلب مساعدة"]);
  if (n.handoff) ev.push(["handoff.out", n.handoff[0]]);
  if (m.wt) ev.push(["wait", (n.wait || "انتظار") + " · " + m.wt + " د"]);
  (n.docs || []).forEach((d) => ev.push(["doc.upload", "رفع: " + d]));
  if (n.handoff) ev.push(["handoff.in", n.handoff[1]]);
  ev.push(["step.complete", "اكتمال الخطوة في " + m.t + " د"]);
  return ev;
}

/** advances one phase; mutates S */
export function step(S: JourneyState) {
  const P = PERSONAS[S.pk];
  S.statusWait = false;
  switch (S.phase) {
    case "predict": {
      S.view = { i: S.i, mode: "upcoming" };
      if (S.i === 0) {
        S.stage = ["observe"];
        S.status = "بدأت الرحلة. يرصد GOVX الأحداث من أول خطوة، ويبدأ التنبؤ قبل الخطوة الثانية.";
        S.phase = "execute";
        return;
      }
      const pr = predict(P, S.i, ctx(S));
      S.preds[S.i] = pr;
      addLog(S, "model", "predict.score", "احتمال التعثر في «" + STEPS[S.i].name + "»: " + fmt2(pr.p));
      S.stage = ["predict"];
      if (pr.p >= THRESH) {
        S.phase = "decide";
        S.status = "الاحتمال " + fmt2(pr.p) + " تجاوز العتبة 0.50، والتعثر المتوقع: " + FRICTION[pr.type] + ".";
      } else {
        S.phase = "execute";
        S.status = "الاحتمال " + fmt2(pr.p) + " تحت العتبة 0.50، فلا تدخل ويستمر القياس.";
        addLog(S, "policy", "policy.none", "لا تدخل: الاحتمال تحت العتبة");
      }
      return;
    }
    case "decide": {
      const pr = S.preds[S.i], opts = options(S, pr.type), ch = opts[0];
      const lvl = IV[ch.k].level;
      const iv: Intervention = {
        i: S.i, key: ch.k, type: pr.type, level: lvl, est: ch.est, opts, status: "pending",
        actor: lvl === 3 ? "employee" : lvl === 2 ? "beneficiary" : "system",
      };
      S.iv[S.i] = iv;
      S.stage = ["intervene"];
      addLog(S, "policy", "policy.select", "اختيار «" + IV[ch.k].ar + "» · المستوى " + iv.level + " · فعالية مقدّرة " + fmt2(ch.est));
      addLog(S, "policy", "policy.scope", SCOPE[ch.k]);
      if (iv.level === 1) {
        iv.status = "accepted";
        addLog(S, "audit", "audit.auto", "المستوى 1 · النظام · تنفيذ آلي وفق قاعدة معتمدة");
        S.phase = "execute";
        S.status = "اختار GOVX «" + IV[ch.k].ar + "» (المستوى 1)، ويُنفَّذ آليًا دون انتظار.";
      } else if (iv.level === 2) {
        S.phase = "await";
        S.statusWait = true;
        S.status = "بانتظار موافقة المستفيد على «" + IV[ch.k].ar + "» (المستوى 2). اختر من شاشة الخدمة.";
      } else {
        addLog(S, "policy", "ai.prepare", "جهّز الذكاء الاصطناعي ملف المعاملة للموظف المختص");
        S.phase = "await";
        S.statusWait = true;
        S.status = "بانتظار اعتماد الموظف المختص (المستوى 3). اختر من شاشة الموظف في لوحة التدخل.";
      }
      return;
    }
    case "await":
      S.statusWait = true;
      return;
    case "execute": {
      const i = S.i, vk = variantFor(S, i, false), m = metricsFor(S.pk, i, vk);
      const ev = eventsFor(i, m);
      ev.forEach((e, j) => addLog(S, "event", e[0], e[1], S.clock + m.t * (j / Math.max(ev.length - 1, 1))));
      S.clock += m.t;
      S.done.push({ i, vk, m });
      S.view = { i, mode: "done" };
      S.stage = ["observe", "measure"];
      S.status = "اكتملت «" + STEPS[i].name + "» في " + m.t + " د، وعبء الخطوة " + score(m, "step") + " من 100.";
      const iv = S.iv[i];
      if (iv && iv.status === "accepted") S.phase = "evaluate";
      else {
        S.i++;
        S.phase = S.i >= STEPS.length ? "final" : "predict";
      }
      return;
    }
    case "evaluate": {
      const i = S.i, iv = S.iv[i], d = S.done.find((x) => x.i === i)!;
      const cf = metricsFor(S.pk, i, variantFor(S, i, true));
      S.evals[i] = { cf, act: d.m, resolved: resolved(iv.type, d.m) };
      addLog(S, "model", "evaluate.step", "أثر «" + IV[iv.key].ar + "»: الزمن " + cf.t + " ← " + d.m.t + " د، والعبء " + score(cf, "step") + " ← " + score(d.m, "step"));
      S.stage = ["evaluate"];
      S.status = "قِيس أثر «" + IV[iv.key].ar + "»: " + (S.evals[i].resolved ? "عالج التعثر المتوقع." : "لم يعالج التعثر المتوقع.") + " الزمن " + cf.t + " ← " + d.m.t + " د.";
      S.i++;
      S.phase = S.i >= STEPS.length ? "final" : "predict";
      return;
    }
    case "final": {
      S.stage = ["learn"];
      Object.values(S.iv).forEach((iv) => {
        if (iv.status !== "accepted") {
          S.learn.push({ i: iv.i, key: iv.key, type: iv.type, skipped: true });
          return;
        }
        const m = S.done.find((x) => x.i === iv.i)!.m, ok = resolved(iv.type, m), ab = S.est[iv.type][iv.key]!;
        const before = ab[0] / (ab[0] + ab[1]), n0 = ab[0] + ab[1];
        if (ok) ab[0]++;
        else ab[1]++;
        const after = ab[0] / (ab[0] + ab[1]);
        S.learn.push({ i: iv.i, key: iv.key, type: iv.type, ok, before, after, n0, n1: n0 + 1 });
        addLog(S, "model", "learn.update", "تحديث فعالية «" + IV[iv.key].ar + "»: " + before.toFixed(3) + " ← " + after.toFixed(3));
      });
      S.phase = "done";
      S.status = "اكتملت الرحلة. راجع المقارنة، ودقة التنبؤ، وما نجح وما لم ينجح في قسم التقييم.";
      return;
    }
  }
}

/** records the beneficiary's or employee's decision on a pending intervention; mutates S */
export function respond(S: JourneyState, ok: boolean) {
  if (S.phase !== "await") return;
  const iv = S.iv[S.i];
  iv.status = ok ? "accepted" : "declined";
  const who = iv.actor === "employee" ? "الموظف المختص" : "المستفيد";
  addLog(S, "audit", ok ? "audit.approve" : "audit.decline", "المستوى " + iv.level + " · " + who + " · " + (ok ? "موافقة على" : "رفض") + " «" + IV[iv.key].ar + "»");
  S.phase = "execute";
  S.statusWait = false;
  S.status = ok
    ? "سُجّلت موافقة " + who + ". يُنفَّذ «" + IV[iv.key].ar + "» في الخطوة التالية."
    : "سُجّل رفض " + who + ". تكمل الخطوة بالمسار المعتاد دون تدخل.";
}

export function predEvalRows(S: JourneyState): PredEvalRow[] {
  const rows: PredEvalRow[] = [];
  Object.values(S.preds)
    .sort((a, b) => a.i - b.i)
    .forEach((pr) => {
      const d = S.done.find((x) => x.i === pr.i);
      if (!d) return;
      const iv = S.iv[pr.i], intervened = !!iv && iv.status === "accepted";
      const om = intervened ? metricsFor(S.pk, pr.i, variantFor(S, pr.i, true)) : d.m;
      const fr = friction(om), flag = pr.p >= THRESH;
      rows.push({ i: pr.i, p: pr.p, flag, fr, ref: intervened, verdict: flag && fr ? "hit" : !flag && !fr ? "tn" : flag ? "fa" : "miss" });
    });
  return rows;
}

/** Opening state for a persona. With fastForward, Sara's journey stops at the step-4 consent prompt
 *  after her step-3 consent has been recorded. */
export function bootState(pk: PersonaKey, fastForward: boolean): JourneyState {
  const S = newState(pk);
  if (fastForward) {
    let g = 0;
    while (!(S.phase === "await" && S.i === 3) && S.phase !== "done" && g++ < 60) {
      if (S.phase === "await") respond(S, true);
      else step(S);
    }
  }
  return S;
}

export type JourneyAction =
  | { type: "step" }
  | { type: "respond"; ok: boolean }
  | { type: "load"; pk: PersonaKey; fastForward?: boolean };

/** pure reducer: clones before the mutating engine runs, so StrictMode double calls stay safe */
export function journeyReducer(S: JourneyState, a: JourneyAction): JourneyState {
  if (a.type === "load") return bootState(a.pk, !!a.fastForward);
  const next = structuredClone(S);
  if (a.type === "step") step(next);
  else respond(next, a.ok);
  return next;
}
