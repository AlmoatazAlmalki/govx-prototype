import { Num } from "@/components/Num";
import { IV, PERSONAS, STEPS, THRESH } from "@/lib/journey/data";
import { fmt2, score } from "@/lib/journey/engine";
import type { JourneyState } from "@/lib/journey/types";

export function JourneyGraph({ S }: { S: JourneyState }) {
  const P = PERSONAS[S.pk];
  return (
    <ol className="jlist">
      {STEPS.map((s, i) => {
        const d = S.done.find((x) => x.i === i), pr = S.preds[i], iv = S.iv[i];
        const cur = !d && i === S.i && S.phase !== "done";
        const st = d ? "done" : cur ? "current" : "next";
        const sb = d ? score(P.steps[s.id].base, "step") : 0;
        const sa = d ? score(d.m, "step") : 0;
        return (
          <li key={s.id} className={"jn is-" + st}>
            <span className="jn-dot"><Num>{i + 1}</Num></span>
            <div className="jn-body">
              <div className="jn-head">
                <strong>{s.name}</strong>
                <span className="jchip">{d ? "مكتملة" : cur ? "الحالية" : "قادمة"}</span>
              </div>
              {(pr || iv) && (
                <div className="jn-meta">
                  {pr && (
                    <span className={"tag tag-p" + (pr.p >= THRESH ? " hi" : "")}>
                      احتمال التعثر <Num>{fmt2(pr.p)}</Num>
                    </span>
                  )}
                  {iv && (
                    <span className={"tag tag-iv " + iv.status}>
                      {IV[iv.key].ar} · مستوى {iv.level}
                    </span>
                  )}
                </div>
              )}
              {d && (
                <div className="jbars">
                  <div className="jbar">
                    <span>دون تدخل</span>
                    <i className="ghost" style={{ "--w": sb + "%" } as React.CSSProperties} />
                    <Num>{sb}</Num>
                  </div>
                  <div className="jbar">
                    <span>مع GOVX</span>
                    <i style={{ "--w": sa + "%" } as React.CSSProperties} />
                    <Num>{sa}</Num>
                  </div>
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
