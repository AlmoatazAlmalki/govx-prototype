export type StepId = "s1" | "s2" | "s3" | "s4" | "s5" | "s6" | "s7";

export interface Step {
  id: StepId;
  name: string;
  /** median minutes for this step, used for the dwell signal */
  median: number;
  /** step-specific log-odds prior */
  prior: number;
  /** extra log-odds when the beneficiary has struggled in similar past sessions */
  ll: number;
}

export type DimKey = "st" | "er" | "wt" | "ho" | "rp" | "dc" | "ef" | "hp";

export interface Dim {
  k: DimKey;
  ar: string;
  en: string;
  stepCap?: number;
  jCap?: number;
  unit?: string;
  effort?: boolean;
}

export interface Notes {
  errs?: string[];
  help?: string;
  handoff?: [string, string];
  wait?: string;
  docs?: string[];
  rpNote?: string;
  extra?: [string, string][];
}

/** t = minutes, st = screens/actions, er = errors, wt = waiting minutes, ho = handoffs,
 *  rp = re-entered fields, dc = documents uploaded, ef = perceived effort 1-7, hp = help requests */
export interface Metrics {
  t: number;
  st: number;
  er: number;
  wt: number;
  ho: number;
  rp: number;
  dc: number;
  ef: number;
  hp: number;
  n: Notes;
}

export type Totals = Omit<Metrics, "n">;

export type IvKey = "inform" | "assist" | "recommend" | "prefill" | "automate" | "escalate";
export type VariantKey = "base" | IvKey | `after_${IvKey}`;
export type StepVariants = { base: Metrics } & Partial<Record<Exclude<VariantKey, "base">, Metrics>>;

export type PersonaKey = "sara" | "khaled" | "noura";

export interface Persona {
  name: string;
  role: string;
  full: string;
  id: string;
  phone: string;
  addr: string;
  mail: string;
  expiry: string;
  docNo: string;
  traits: string[];
  f: { first: number; addr: number; extDoc: number; lowlit: number };
  docOnFile: boolean;
  steps: Record<StepId, StepVariants>;
}

export type FrictionType = "data_error" | "ext_doc" | "usability" | "abandon" | "review_error";
export type Level = 1 | 2 | 3 | 4;

export interface Term {
  k: string;
  ar: string;
  v: number;
}

export interface Prediction {
  i: number;
  z: number;
  p: number;
  terms: Term[];
  type: FrictionType;
}

export interface Option {
  k: IvKey;
  est: number;
  n: number;
  level: Level;
}

export type IvStatus = "pending" | "accepted" | "declined";
export type Actor = "system" | "beneficiary" | "employee";

export interface Intervention {
  i: number;
  key: IvKey;
  type: FrictionType;
  level: Level;
  est: number;
  opts: Option[];
  status: IvStatus;
  actor: Actor;
}

export type LogKind = "event" | "model" | "policy" | "audit";

export interface LogEntry {
  kind: LogKind;
  code: string;
  text: string;
  /** minutes since the journey started */
  t: number;
}

export type Phase = "predict" | "decide" | "await" | "execute" | "evaluate" | "final" | "done";
export type Stage = "observe" | "measure" | "predict" | "intervene" | "evaluate" | "learn";

export interface DoneStep {
  i: number;
  vk: VariantKey;
  m: Metrics;
}

export interface StepEval {
  cf: Metrics;
  act: Metrics;
  resolved: boolean;
}

export interface LearnEntry {
  i: number;
  key: IvKey;
  type: FrictionType;
  skipped?: boolean;
  ok?: boolean;
  before?: number;
  after?: number;
  n0?: number;
  n1?: number;
}

export type Estimates = Record<FrictionType, Partial<Record<IvKey, [number, number]>>>;

export interface JourneyState {
  pk: PersonaKey;
  /** index of the next step to predict or execute */
  i: number;
  phase: Phase;
  stage: Stage[];
  view: { i: number; mode: "upcoming" | "done" };
  preds: Record<number, Prediction>;
  iv: Record<number, Intervention>;
  done: DoneStep[];
  log: LogEntry[];
  clock: number;
  est: Estimates;
  learn: LearnEntry[];
  evals: Record<number, StepEval>;
  status: string;
  statusWait: boolean;
}

export type Verdict = "hit" | "tn" | "fa" | "miss";

export interface PredEvalRow {
  i: number;
  p: number;
  flag: boolean;
  fr: boolean;
  /** true when judged against the reference path because GOVX intervened */
  ref: boolean;
  verdict: Verdict;
}
