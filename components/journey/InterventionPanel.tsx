import { Num } from "@/components/Num";
import { ivCopy } from "@/lib/journey/copy";
import { FRICTION, IV, LEVELS, STEPS } from "@/lib/journey/data";
import { fmt2, score } from "@/lib/journey/engine";
import type { JourneyState } from "@/lib/journey/types";
import { latest } from "./latest";

export function InterventionPanel({ S, onRespond }: { S: JourneyState; onRespond: (ok: boolean) => void }) {
  const iv = latest(S.iv);
  if (!iv) {
    return (
      <p className="empty">
        لا تدخل حتى الآن. يتدخل GOVX فقط إذا تجاوز احتمال التعثر <Num>0.50</Num>، وضمن مستوى الخطورة المسموح.
      </p>
    );
  }
  const c = ivCopy(iv.i, iv.key);
  const stx =
    iv.status === "pending"
      ? iv.level === 3 ? "بانتظار اعتماد الموظف" : "بانتظار موافقة المستفيد"
      : iv.status === "accepted"
        ? "نُفّذ"
        : iv.actor === "employee" ? "رفضه الموظف" : "رفضه المستفيد";
  const e = S.evals[iv.i];
  return (
    <>
      <div className="iv-h">
        <strong>{IV[iv.key].ar}</strong>
        <small dir="ltr">{IV[iv.key].en}</small>
        <span className={"lv lv" + iv.level}>المستوى {iv.level}</span>
        <span className={"st st-" + iv.status}>{stx}</span>
      </div>
      <p className="iv-rule">قبل خطوة «{STEPS[iv.i].name}» · {LEVELS[iv.level]}.</p>
      <div>
        <p className="opts-cap">البدائل الممكنة لـ«{FRICTION[iv.type]}» مرتبة بالفعالية المقدّرة من رحلات سابقة (اصطناعية):</p>
        <ul className="opts">
          {iv.opts.map((o) => (
            <li key={o.k} className={o.k === iv.key ? "sel" : ""}>
              <span>{IV[o.k].ar} <small dir="ltr">{IV[o.k].en}</small></span>
              <span className={"lv lv" + o.level}>مستوى {o.level}</span>
              <span className="est">
                <i style={{ "--w": (o.est * 100).toFixed(0) + "%" } as React.CSSProperties} />
                <Num>{fmt2(o.est)}</Num>
              </span>
            </li>
          ))}
        </ul>
      </div>
      {iv.status === "pending" && iv.level === 3 && (
        <div className="console">
          <div className="console-h">شاشة الموظف المختص</div>
          <p>{c.console}</p>
          <div className="btns">
            <button type="button" className="btn btn-primary" onClick={() => onRespond(true)}>اعتماد التنفيذ</button>
            <button type="button" className="btn btn-ghost" onClick={() => onRespond(false)}>رفض وإعادته للمستفيد</button>
          </div>
        </div>
      )}
      {e && (
        <div className="evalbox">
          <b>أثر التدخل في «{STEPS[iv.i].name}» مقابل المسار نفسه دون تدخل</b>
          <span>
            الزمن <Num>{e.cf.t}</Num> ← <Num>{e.act.t}</Num> د · عبء الخطوة <Num>{score(e.cf, "step")}</Num> ← <Num>{score(e.act, "step")}</Num>
          </span>
          <span>{e.resolved ? "عالج التعثر المتوقع: " + FRICTION[iv.type] + "." : "لم يعالج التعثر المتوقع."}</span>
        </div>
      )}
    </>
  );
}
