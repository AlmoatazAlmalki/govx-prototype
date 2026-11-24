import type { ReactNode } from "react";
import { Num } from "@/components/Num";
import { DIMS, FRICTION, IV, PERSONAS, STEPS } from "@/lib/journey/data";
import { fieldsWord, fmt2, friction, metricsFor, predEvalRows, resolved, score, sumM, variantFor } from "@/lib/journey/engine";
import type { DimKey, JourneyState, Metrics, Totals, Verdict } from "@/lib/journey/types";

function Diff({ a, b, eff }: { a: number; b: number; eff?: boolean }) {
  const diff = a - b;
  if (Math.abs(diff) < 0.05) return <span className="d same">بلا فرق</span>;
  const pct = b ? Math.round((diff / b) * 100) : 0;
  const sign = diff < 0 ? "−" : "+";
  return (
    <span className={"d " + (diff < 0 ? "good" : "bad")}>
      <Num>{sign + (eff ? Math.abs(diff).toFixed(1) : Math.abs(diff)) + (b ? " (" + sign + Math.abs(pct) + "%)" : "")}</Num>
    </span>
  );
}

export function ComparisonTable({ S }: { S: JourneyState }) {
  if (!S.done.length) return <p className="empty">لا خطوات مكتملة بعد.</p>;
  const P = PERSONAS[S.pk];
  const act = sumM(S.done.map((d) => d.m)), ref = sumM(S.done.map((d) => P.steps[STEPS[d.i].id].base));
  const rows: { k: DimKey | "t"; ar: string; unit?: string; effort?: boolean }[] = [{ k: "t", ar: "زمن الإنجاز", unit: "د" }, ...DIMS];
  const fv = (r: { effort?: boolean }, v: number) => <Num>{r.effort ? v.toFixed(1) : v}</Num>;
  const sa = score(act, "j"), sb = score(ref, "j");
  return (
    <>
      <div className="tbl-wrap">
        <table>
          <thead>
            <tr><th>المؤشر</th><th>دون تدخل</th><th>مع GOVX</th><th>الفرق</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.k}>
                <td>{r.ar}{r.unit ? " (" + r.unit + ")" : ""}{r.effort ? " (من 7)" : ""}</td>
                <td>{fv(r, ref[r.k])}</td>
                <td>{fv(r, act[r.k])}</td>
                <td><Diff a={act[r.k]} b={ref[r.k]} eff={r.effort} /></td>
              </tr>
            ))}
            <tr className="total">
              <td>مؤشر العبء GSFS (من 100)</td>
              <td><Num>{sb}</Num></td>
              <td><Num>{sa}</Num></td>
              <td><Diff a={sa} b={sb} /></td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="tcap">
        المقارنة هنا مع المسار نفسه دون تدخل فقط (المجموعة A). المقارنة مع البوابة الموحدة والمساعد الذكي (المجموعتان B وC) تجدها في محاكاة التجربة المضبوطة أدناه.
      </p>
    </>
  );
}

const VERDICT: Record<Verdict, [string, string]> = {
  hit: ["ok", "صحيح: تعثر متوقع"],
  tn: ["ok", "صحيح: لا تعثر"],
  fa: ["no", "إنذار زائد"],
  miss: ["no", "تعثر لم يُتنبأ به"],
};

export function PredictionEval({ S }: { S: JourneyState }) {
  const rows = predEvalRows(S);
  if (!rows.length) return <p className="empty">يُقيَّم كل تنبؤ بعد اكتمال خطوته: هل وقع تعثر لو لم يتدخل GOVX؟</p>;
  return (
    <>
      <div className="tbl-wrap">
        <table>
          <thead>
            <tr><th>الخطوة</th><th>الاحتمال</th><th>القرار</th><th>دون تدخل</th><th>الحكم</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.i}>
                <td>{STEPS[r.i].name}</td>
                <td><Num>{fmt2(r.p)}</Num></td>
                <td>{r.flag ? "تدخل" : "لا تدخل"}</td>
                <td>{r.fr ? "تعثر" : "لا تعثر"}{r.ref && <> <span className="muted">(مسار مرجعي)</span></>}</td>
                <td><span className={"v " + VERDICT[r.verdict][0]}>{VERDICT[r.verdict][1]}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="tcap">
        التعثر هنا: خطأ، أو تحويل إلى جهة أخرى، أو طلب مساعدة، أو انتظار 10 دقائق فأكثر. للخطوات التي تدخّل فيها GOVX يُقارن التنبؤ بالمسار المرجعي دون تدخل. لا نحسب دقة إجمالية من حالات مكتوبة مسبقًا.
      </p>
    </>
  );
}

function diffParts(cf: Totals, m: Totals): ReactNode[] {
  const L: [keyof Totals, string, string?][] = [
    ["t", "الزمن", "د"], ["ho", "التحويل بين الجهات"], ["er", "الأخطاء"], ["rp", "تكرار البيانات"],
    ["dc", "المستندات المرفوعة"], ["hp", "طلبات المساعدة"], ["wt", "الانتظار", "د"],
  ];
  return L.filter((x) => m[x[0]] < cf[x[0]])
    .slice(0, 3)
    .map((x) => (
      <span key={x[0]}>
        {x[1]} <Num>{cf[x[0]]}</Num> ← <Num>{m[x[0]]}</Num>{x[2] ? " " + x[2] : ""}
      </span>
    ));
}

function joinNodes(nodes: ReactNode[], sep: string): ReactNode[] {
  return nodes.flatMap((n, j) => (j ? [sep, n] : [n]));
}

export function OutcomePanel({ S }: { S: JourneyState }) {
  if (S.phase !== "done") {
    return <p className="empty">يظهر هنا بعد اكتمال الرحلة: التدخلات التي نجحت، وما بقي من تعثر، وأخطاء التنبؤ، وتحديث تقديرات الفعالية.</p>;
  }
  const worked: ReactNode[] = [], didnt: ReactNode[] = [];
  Object.values(S.iv)
    .sort((a, b) => a.i - b.i)
    .forEach((iv) => {
      const s = STEPS[iv.i];
      if (iv.status === "accepted") {
        const m = S.done.find((x) => x.i === iv.i)!.m, cf = metricsFor(S.pk, iv.i, variantFor(S, iv.i, true));
        if (resolved(iv.type, m)) worked.push(<>«{IV[iv.key].ar}» في «{s.name}»: {joinNodes(diffParts(cf, m), "، ")}.</>);
        else didnt.push(<>«{IV[iv.key].ar}» في «{s.name}» لم يعالج {FRICTION[iv.type]}.</>);
      } else {
        didnt.push(
          iv.actor === "employee"
            ? <>لم يعتمد الموظف «{IV[iv.key].ar}» في «{s.name}»، فأكملت الخطوة بالمسار المعتاد.</>
            : <>رفض المستفيد «{IV[iv.key].ar}» في «{s.name}»، فأكملت الخطوة بالمسار المعتاد.</>,
        );
      }
    });
  S.done.forEach((d) => {
    const m: Metrics = d.m;
    if (!friction(m)) return;
    const bits = (m.n.errs || []).slice();
    if (m.hp) bits.push(m.n.help || "طلب مساعدة");
    if (m.ho) bits.push("تحويل إلى جهة أخرى");
    if (m.wt >= 10) bits.push("انتظار " + m.wt + " د");
    didnt.push(<>بقي تعثر في «{STEPS[d.i].name}»: {bits.join("؛ ")}.</>);
  });
  predEvalRows(S).forEach((r) => {
    if (r.verdict === "miss") didnt.push(<>لم تتنبأ القاعدة بتعثر «{STEPS[r.i].name}»؛ كان الاحتمال <Num>{fmt2(r.p)}</Num> تحت العتبة.</>);
    if (r.verdict === "fa") didnt.push(<>إنذار زائد قبل «{STEPS[r.i].name}»: الاحتمال <Num>{fmt2(r.p)}</Num> ولم يقع تعثر.</>);
  });
  const act = sumM(S.done.map((d) => d.m));
  if (act.rp >= 8) {
    didnt.push(<>بقي {fieldsWord(act.rp)} يُعاد إدخالها رغم وجودها لدى الجهات. لا يلتقطها التنبؤ لأنها لا تسبب تعثرًا، لكنها ظاهرة في مؤشر GSFS، ويمكن للجهة معالجتها بتحسين الخدمة نفسها.</>);
  }
  if (!Object.keys(S.iv).length) {
    worked.push(<>لم يتدخل GOVX في هذه الرحلة لأن كل الاحتمالات بقيت تحت العتبة؛ اكتفى بالرصد والقياس دون أن يقاطع المستفيد.</>);
  }
  return (
    <div className="oc">
      <div>
        <h3>ما نجح</h3>
        {worked.length ? <ul className="w">{worked.map((x, j) => <li key={j}>{x}</li>)}</ul> : <p className="empty">لا شيء في هذه الرحلة.</p>}
      </div>
      <div>
        <h3>ما لم ينجح أو بقي دون حل</h3>
        {didnt.length ? <ul className="x">{didnt.map((x, j) => <li key={j}>{x}</li>)}</ul> : <p className="empty">لا شيء في هذه الرحلة.</p>}
      </div>
      {S.learn.length > 0 && (
        <div className="learn">
          <b>التعلم: تحديث فعالية التدخلات بعد هذه الرحلة</b>
          {S.learn.map((l) =>
            l.skipped ? (
              <span key={l.i}>«{IV[l.key].ar}»: لا تحديث، لأن التدخل لم يُنفَّذ.</span>
            ) : (
              <span key={l.i}>
                «{IV[l.key].ar}» لـ«{FRICTION[l.type]}»: <Num>{l.before!.toFixed(3)}</Num> ← <Num>{l.after!.toFixed(3)}</Num> · عدد الرحلات{" "}
                <Num>{l.n0}</Num> ← <Num>{l.n1}</Num> · {l.ok ? "نجاح" : "إخفاق"}
              </span>
            ),
          )}
        </div>
      )}
    </div>
  );
}

export function CriteriaList({ S }: { S: JourneyState }) {
  const C: [string, boolean, string][] = [
    ["تسجيل جميع أحداث الرحلة التجريبية", S.log.some((e) => e.kind === "event"), "سجل الأحداث والتدقيق في طبقة GOVX"],
    ["حساب وعرض مؤشرات العبء الثمانية", S.done.length > 0, "لكل خطوة وللرحلة كلها"],
    ["تنبؤ قابل للتقييم بنقطة التعثر", predEvalRows(S).length > 0, "جدول «هل أصاب التنبؤ؟»"],
    ["تدخل استباقي وفق مستوى الخطورة", Object.keys(S.iv).length > 0, "لا يتحقق مع نورة: لا تدخل لأن الاحتمالات منخفضة"],
    ["توثيق الموافقات والقرارات وسجلات التدقيق", S.log.some((e) => e.kind === "audit"), "كل قرار يُسجَّل بالمستوى والجهة المقرِّرة"],
    ["مقارنة رحلة GOVX بالمسار المرجعي", S.phase === "done", "مع المسار دون تدخل؛ بقية المسارات في محاكاة التجربة المضبوطة أدناه"],
    ["عرض المؤشرات دون اختلاق نتائج", true, "كل رقم في الصفحة اصطناعي وموسوم بذلك"],
    ["توضيح ما نجح وما لم ينجح", S.phase === "done", "يظهر بعد اكتمال الرحلة"],
  ];
  return (
    <ol className="crit">
      {C.map((c, j) => (
        <li key={c[0]} className={c[1] ? "ok" : ""}>
          <span className="ck">{c[1] ? "✓" : j + 1}</span>
          <span>{c[0]}<small>{c[2]}</small></span>
        </li>
      ))}
    </ol>
  );
}
