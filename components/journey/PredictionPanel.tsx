import { Num } from "@/components/Num";
import { sgn } from "@/lib/format";
import { FRICTION, STEPS, THRESH } from "@/lib/journey/data";
import { fmt2 } from "@/lib/journey/engine";
import type { JourneyState } from "@/lib/journey/types";
import { latest } from "./latest";

export function PredictionPanel({ S }: { S: JourneyState }) {
  const pr = latest(S.preds);
  if (!pr) return <p className="empty">يبدأ التنبؤ قبل الخطوة الثانية، بعد أن تتوفر أحداث من الرحلة.</p>;
  const hi = pr.p >= THRESH;
  const terms = pr.terms.slice().sort((a, b) => Math.abs(b.v) - Math.abs(a.v));
  const mx = Math.max(0.5, ...terms.map((t) => Math.abs(t.v)));
  return (
    <>
      <div className="pred-h"><span>قبل خطوة</span><strong>{STEPS[pr.i].name}</strong></div>
      <div className="pred-n">
        <Num>{fmt2(pr.p)}</Num>
        <span className={hi ? "hi" : "lo"}>{hi ? "فوق العتبة: يُطلب تدخل" : "تحت العتبة: لا تدخل"}</span>
      </div>
      <div>
        <div className="meter">
          <i style={{ "--w": (pr.p * 100).toFixed(1) + "%" } as React.CSSProperties} />
          <span className="thr" />
        </div>
        <div className="meter-l"><Num>0</Num><span>العتبة <Num>0.50</Num></span><Num>1</Num></div>
      </div>
      {hi && <div className="ftype">التعثر المتوقع: <strong>{FRICTION[pr.type]}</strong></div>}
      <ul className="factors">
        {terms.length ? (
          terms.map((t) => (
            <li key={t.k} className={t.v > 0 ? "up" : "down"}>
              <span>{t.ar}</span>
              <span className="fb"><i style={{ "--w": ((Math.abs(t.v) / mx) * 100).toFixed(0) + "%" } as React.CSSProperties} /></span>
              <Num>{sgn(t.v, 2)}</Num>
            </li>
          ))
        ) : (
          <li><span className="muted">لا عوامل خطر إضافية.</span></li>
        )}
      </ul>
      <p className="fnote">
        قاعدة تقدير شفافة بأوزان مفترضة لأغراض العرض، وليست نموذجًا مدرّبًا. الأساس <Num>−2.00</Num> تضاف إليه أوزان العوامل:{" "}
        <span className="formula" dir="ltr">p = 1 / (1 + e^−z)</span>
      </p>
    </>
  );
}
