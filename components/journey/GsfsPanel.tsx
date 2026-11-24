import { Num } from "@/components/Num";
import { band } from "@/lib/format";
import { DIMS, PERSONAS, STEPS } from "@/lib/journey/data";
import { normDim, score, sumM } from "@/lib/journey/engine";
import type { Dim, JourneyState } from "@/lib/journey/types";

function DimValue({ d, v }: { d: Dim; v: number }) {
  if (d.effort) return <><Num>{v.toFixed(1)}</Num> من 7</>;
  if (d.unit) return <><Num>{v}</Num> {d.unit}</>;
  return <Num>{v}</Num>;
}

export function GsfsPanel({ S }: { S: JourneyState }) {
  if (!S.done.length) {
    return <p className="empty">يُحسب المؤشر بعد اكتمال أول خطوة، لكل خطوة وللرحلة كلها، من ثمانية أنواع من العبء.</p>;
  }
  const P = PERSONAS[S.pk];
  const act = sumM(S.done.map((d) => d.m));
  const ref = sumM(S.done.map((d) => P.steps[STEPS[d.i].id].base));
  const sa = score(act, "j"), sb = score(ref, "j"), b = band(sa), bb = band(sb);
  return (
    <>
      <div className="gs-top">
        <div className="gs-big"><Num>{sa}</Num><small> / 100</small></div>
        <span className={"band " + b[0]}>عبء {b[1]}</span>
        <span className="gs-ref">
          دون تدخل: <Num>{sb}</Num> ({bb[1]}) · حتى الخطوة <Num>{S.done.length}</Num>
        </span>
      </div>
      <div className="dims">
        {DIMS.map((d) => (
          <div className="dim" key={d.k}>
            <div className="dim-h"><span>{d.ar}</span><span><DimValue d={d} v={act[d.k]} /></span></div>
            <div className="dim-bar">
              <i style={{ "--w": (normDim(d, act[d.k], "j") * 100).toFixed(1) + "%" } as React.CSSProperties} />
              <b style={{ "--x": (normDim(d, ref[d.k], "j") * 100).toFixed(1) + "%" } as React.CSSProperties} />
            </div>
            <div className="dim-f">
              <span className="en" dir="ltr">{d.en}</span>
              <span>دون تدخل <DimValue d={d} v={ref[d.k]} /></span>
            </div>
          </div>
        ))}
      </div>
      <div className="legend">
        <span><i />مع GOVX</span>
        <span><b />المسار نفسه دون تدخل</span>
        <span>أوزان متساوية للأبعاد الثمانية في هذا النموذج</span>
      </div>
    </>
  );
}
