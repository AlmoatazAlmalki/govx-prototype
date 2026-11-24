import type { ReactNode } from "react";
import { Num } from "@/components/Num";
import { FLAG, ivCopy, type FieldFlag } from "@/lib/journey/copy";
import { PERSONAS, STEPS } from "@/lib/journey/data";
import type { JourneyState, Persona, VariantKey } from "@/lib/journey/types";

type Row = { label: string; value: ReactNode; flag?: FieldFlag };

const pend = <span className="muted">—</span>;

function screenRows(P: Persona, i: number, vk: VariantKey | null): Row[] {
  const up = vk === null;
  switch (STEPS[i].id) {
    case "s1":
      return [
        { label: "رقم الهوية", value: <Num>{P.id}</Num> },
        { label: "رمز التحقق", value: up ? pend : <Num>••••</Num> },
      ];
    case "s2":
      return [
        { label: "صلاحية الوثيقة الحالية", value: P.expiry },
        { label: "نتيجة التحقق", value: up ? pend : "مؤهل للتجديد" },
      ];
    case "s3": {
      const f: FieldFlag | undefined = vk === "prefill" ? "pre" : undefined;
      return [
        { label: "الاسم الكامل", value: up ? pend : P.full, flag: f },
        { label: "رقم الجوال", value: up ? pend : <Num>{P.phone}</Num> },
        { label: "العنوان الوطني (افتراضي)", value: up ? pend : <Num>{P.addr}</Num>, flag: f },
        { label: "البريد الإلكتروني", value: up ? pend : P.mail === "—" ? "—" : <Num>{P.mail}</Num>, flag: P.mail === "—" ? undefined : f },
      ];
    }
    case "s4": {
      const photo: [ReactNode, FieldFlag?] = up ? [pend] : vk === "escalate" ? ["صورة التجديد السابق", "emp"] : ["رُفعت"];
      const doc: [ReactNode, FieldFlag?] = P.docOnFile
        ? ["سارية ومحفوظة في الملف", "file"]
        : up
          ? [pend]
          : vk === "automate"
            ? ["جُلبت من الجهة (ب)", "api"]
            : ["رُفعت بعد زيارة منصة الجهة (ب)"];
      return [
        { label: "صورة شخصية حديثة", value: photo[0], flag: photo[1] },
        { label: "إفادة من الجهة (ب)", value: doc[0], flag: doc[1] },
      ];
    }
    case "s5":
      return [
        { label: "رسوم التجديد", value: <><Num>100</Num> ريال (افتراضية)</> },
        { label: "حالة السداد", value: up ? pend : "تم السداد" },
      ];
    case "s6":
      return [
        { label: "ملخص الطلب", value: up ? pend : "روجع وأُرسل" },
        { label: "الإقرار بصحة البيانات", value: up ? pend : "تم" },
      ];
    case "s7":
      return [
        { label: "رقم الوثيقة", value: up ? pend : <Num>{"GX-26-" + P.docNo}</Num> },
        { label: "الحالة", value: up ? pend : "صدرت الوثيقة الجديدة" },
      ];
  }
}

function GovxBox({ label, text, children }: { label: string; text: string; children?: ReactNode }) {
  return (
    <div className="govx-box">
      <div className="gx-h"><b dir="ltr">GOVX</b>{label}</div>
      <p>{text}</p>
      {children && <div className="btns">{children}</div>}
    </div>
  );
}

export function ServiceScreen({ S, onRespond }: { S: JourneyState; onRespond: (ok: boolean) => void }) {
  const P = PERSONAS[S.pk], v = S.view, s = STEPS[v.i], isDone = v.mode === "done";
  const d = isDone ? S.done.find((x) => x.i === v.i) : undefined;
  const m = d?.m;
  const iv = S.iv[v.i];

  let banner: ReactNode = null;
  if (iv) {
    const c = ivCopy(v.i, iv.key);
    if (iv.status === "declined") {
      banner = (
        <div className="decl">
          {iv.actor === "employee" ? "لم يعتمد الموظف التنفيذ، فتكمل الخطوة بالمسار المعتاد." : "اخترتَ المتابعة بنفسك، فتكمل الخطوة بالمسار المعتاد."}
        </div>
      );
    } else if (!isDone) {
      if (iv.status === "pending" && iv.level === 2) {
        banner = (
          <GovxBox label="المستوى 2 · يلزم موافقتك" text={c.ask}>
            <button type="button" className="btn btn-primary" onClick={() => onRespond(true)}>{c.yes}</button>
            <button type="button" className="btn btn-ghost" onClick={() => onRespond(false)}>{c.no}</button>
          </GovxBox>
        );
      } else if (iv.status === "pending" && iv.level === 3) {
        banner = <GovxBox label="المستوى 3 · بانتظار اعتماد الموظف" text={c.pending} />;
      } else if (iv.status === "accepted") {
        banner = <GovxBox label={"المستوى " + iv.level} text={iv.level === 1 ? c.auto : iv.level === 3 ? "اعتمد الموظف المختص التنفيذ." : "سُجّلت موافقتك."} />;
      }
    } else if (iv.status === "accepted") {
      banner = <GovxBox label="ما فعله GOVX في هذه الخطوة" text={c.done} />;
    }
  }

  const notes: string[] = [];
  if (m) {
    if (m.n.handoff) notes.push(m.n.handoff[0] + "، ثم " + m.n.handoff[1] + ".");
    if (m.hp) notes.push(m.n.help + ".");
    if (m.wt >= 5) notes.push((m.n.wait || "انتظار") + ": " + m.wt + " د.");
  }

  return (
    <div className="phone">
      <div className="ph-bar"><b>بوابة خدمات الجهة (أ)</b><em>خدمة قائمة</em></div>
      <div className="ph-in">
        <div className="pdots">
          {STEPS.map((x, j) => (
            <span key={x.id} className={(S.done.some((y) => y.i === j) ? "ok " : "") + (j === v.i ? "on" : "")} />
          ))}
        </div>
        <div className="ph-step">
          الخطوة <Num>{v.i + 1}</Num> من <Num>7</Num> · تجديد وثيقة · {P.name}
        </div>
        <h3>{s.name}</h3>
        <div className="frows">
          {screenRows(P, v.i, d ? d.vk : null).map((r) => (
            <div className="frow" key={r.label}>
              <span className="flab">{r.label}</span>
              <span className="fval">
                {r.value}
                {r.flag && <em className="fflag">{FLAG[r.flag]}</em>}
              </span>
            </div>
          ))}
        </div>
        {banner}
        {m?.n.errs && (
          <div className="perr">
            {m.n.errs.map((e) => <p key={e}>{e}</p>)}
          </div>
        )}
        {notes.length > 0 && (
          <div className="pnote">
            {notes.map((x) => <p key={x}>{x}</p>)}
          </div>
        )}
      </div>
      <div className="ph-foot">
        {m ? (
          <>
            <span>الزمن <Num>{m.t}</Num> د</span>
            <span>الأخطاء <Num>{m.er}</Num></span>
            <span>المستندات المرفوعة <Num>{m.dc}</Num></span>
            <span>طلبات المساعدة <Num>{m.hp}</Num></span>
          </>
        ) : (
          <span>{S.phase === "await" ? "الخطوة متوقفة حتى يُتخذ القرار." : "لم تبدأ هذه الخطوة بعد."}</span>
        )}
      </div>
    </div>
  );
}
