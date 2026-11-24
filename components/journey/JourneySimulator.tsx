"use client";

import { useEffect, useReducer, useState } from "react";
import { STEPS } from "@/lib/journey/data";
import { bootState, journeyReducer } from "@/lib/journey/engine";
import type { JourneyState, PersonaKey, Stage } from "@/lib/journey/types";
import { EventLog } from "./EventLog";
import { ComparisonTable, CriteriaList, OutcomePanel, PredictionEval } from "./EvaluationSection";
import { GsfsPanel } from "./GsfsPanel";
import { InterventionPanel } from "./InterventionPanel";
import { JourneyGraph } from "./JourneyGraph";
import { PersonaPicker } from "./PersonaPicker";
import { PredictionPanel } from "./PredictionPanel";
import { ServiceScreen } from "./ServiceScreen";
import { StageStrip } from "./StageStrip";

const AUTOPLAY_MS = 1300;

function nextLabel(S: JourneyState) {
  const n = S.i < STEPS.length ? "«" + STEPS[S.i].name + "»" : "";
  switch (S.phase) {
    case "predict": return S.i === 0 ? "ابدأ الرحلة" : "تنبّأ قبل " + n;
    case "decide": return "اختر التدخل المناسب";
    case "execute": return "نفّذ " + n;
    case "evaluate": return "قِس أثر التدخل";
    case "final": return "حدّث تقديرات الفعالية";
    case "await": return "بانتظار القرار";
    default: return "اكتملت الرحلة";
  }
}

function Panel({ stage, active, title, extra, children }: { stage: Stage; active: Stage[]; title: React.ReactNode; extra?: React.ReactNode; children: React.ReactNode }) {
  return (
    <article className={"panel" + (active.includes(stage) ? " on" : "")} data-stage={stage}>
      <header className="ph"><span className="pdotc" />{title}{extra}</header>
      {children}
    </article>
  );
}

/** Opens mid-journey: Sara has accepted pre-fill at step 3, and GOVX is asking consent to fetch the certificate at step 4. */
export function JourneySimulator() {
  const [S, dispatch] = useReducer(journeyReducer, undefined, () => bootState("sara", true));
  const [playing, setPlaying] = useState(false);
  const isPlaying = playing && S.phase !== "done";

  // autoplay advances one phase per tick and waits at consent or approval prompts
  useEffect(() => {
    if (!isPlaying || S.phase === "await") return;
    const id = setTimeout(() => dispatch({ type: "step" }), AUTOPLAY_MS);
    return () => clearTimeout(id);
  }, [isPlaying, S]);

  const load = (pk: PersonaKey) => {
    setPlaying(false);
    dispatch({ type: "load", pk });
  };
  const respond = (ok: boolean) => dispatch({ type: "respond", ok });
  const active = S.stage;

  return (
    <>
      <header className="hero">
        <div className="wrap hero-in">
          <div className="brandrow">
            <span className="logo" dir="ltr">GOVX</span>
            <span className="brand-sub" dir="ltr">Government X · Predictive Service Friction Optimization</span>
            <span className="synth">نموذج أولي · بيانات اصطناعية بالكامل</span>
          </div>
          <h1>رحلة «تجديد وثيقة» افتراضية، وفوقها طبقة <bdi>GOVX</bdi></h1>
          <p className="lede">
            الخدمة القائمة تبقى كما هي. فوقها تعمل طبقة <bdi>GOVX</bdi>: ترصد أحداث الرحلة، وتحسب مؤشر العبء <bdi>GSFS</bdi>، وتتنبأ بالتعثر قبل الخطوة، وتختار مساعدة محكومة بمستوى الخطورة، ثم تقارن النتيجة بالمسار نفسه دون تدخل. تقدّم المحاكاة خطوة بخطوة، أو شغّلها تلقائيًا.
          </p>
          <StageStrip active={active} />
        </div>
      </header>

      <section className="wrap controls" aria-label="التحكم في المحاكاة">
        <div className="ctl-h">
          <h2>اختر مستفيدًا افتراضيًا</h2>
          <p>كل مستفيد يمرّ بالخطوات السبع نفسها، لكن بظروف مختلفة.</p>
        </div>
        <PersonaPicker value={S.pk} onPick={load} />
        <div className="actions">
          <button className="btn btn-primary" type="button" disabled={S.phase === "await" || S.phase === "done"} onClick={() => dispatch({ type: "step" })}>
            {nextLabel(S)}
          </button>
          <button className="btn btn-line" type="button" disabled={S.phase === "done"} onClick={() => setPlaying((p) => !p)}>
            {isPlaying ? "إيقاف التشغيل" : "تشغيل تلقائي"}
          </button>
          <button className="btn btn-line" type="button" onClick={() => load(S.pk)}>إعادة من البداية</button>
          <p className={"status" + (S.phase === "await" ? " wait" : "")} aria-live="polite">
            {S.status || "اضغط «ابدأ الرحلة» لتتقدم خطوة بخطوة، أو «تشغيل تلقائي»."}
          </p>
        </div>
      </section>

      <main className="wrap grid">
        <section className="col col-journey" aria-labelledby="hJ">
          <div className="col-h">
            <h2 id="hJ">رحلة المستفيد</h2>
            <span>خريطة الرحلة · <bdi>Journey Graph</bdi> · عبء كل خطوة من 100</span>
          </div>
          <JourneyGraph S={S} />
        </section>
        <section className="col col-service" aria-labelledby="hS">
          <div className="col-h">
            <h2 id="hS">الخدمة القائمة</h2>
            <span>كما يراها المستفيد · <bdi>GOVX</bdi> لا يستبدلها</span>
          </div>
          <ServiceScreen S={S} onRespond={respond} />
        </section>
        <section className="col col-layer" aria-labelledby="hL">
          <div className="col-h layer-h">
            <h2 id="hL">طبقة <bdi>GOVX</bdi></h2>
            <span>تعمل فوق الخدمة: ترصد وتقيس وتتنبأ وتتدخل</span>
          </div>
          <div className="panels">
            <Panel stage="measure" active={active} title={<>القياس · مؤشر العبء <bdi>GSFS</bdi></>}>
              <GsfsPanel S={S} />
            </Panel>
            <Panel stage="predict" active={active} title="التنبؤ بالتعثر">
              <PredictionPanel S={S} />
            </Panel>
            <Panel stage="intervene" active={active} title="التدخل والحوكمة">
              <InterventionPanel S={S} onRespond={respond} />
            </Panel>
            <Panel stage="observe" active={active} title="الرصد · سجل الأحداث والتدقيق" extra={<span className="cnt num">{S.log.length}</span>}>
              <EventLog log={S.log} />
            </Panel>
          </div>
        </section>
      </main>

      <section className="wrap evalsec" aria-labelledby="hE">
        <div className="sec-h">
          <h2 id="hE">التقييم: مع <bdi>GOVX</bdi> مقابل المسار نفسه دون تدخل</h2>
          <p>
            {!S.done.length
              ? "تظهر المقارنة بعد اكتمال أول خطوة."
              : S.done.length < 7
                ? "حتى الخطوة " + S.done.length + " من 7. الأرقام اصطناعية وتوضّح طريقة القياس فقط."
                : "الرحلة كاملة. الأرقام اصطناعية وتوضّح طريقة القياس فقط."}
          </p>
        </div>
        <div className="evalgrid">
          <Panel stage="evaluate" active={active} title="المؤشرات الثمانية والزمن">
            <ComparisonTable S={S} />
          </Panel>
          <Panel stage="predict" active={[]} title="هل أصاب التنبؤ؟">
            <PredictionEval S={S} />
          </Panel>
        </div>
        <div className="evalgrid">
          <Panel stage="learn" active={active} title="ما نجح وما لم ينجح · التعلم">
            <OutcomePanel S={S} />
          </Panel>
          <article className="panel">
            <header className="ph"><span className="pdotc" />معايير قبول النموذج الأولي (من عرض الفكرة)</header>
            <CriteriaList S={S} />
          </article>
        </div>
      </section>
    </>
  );
}
