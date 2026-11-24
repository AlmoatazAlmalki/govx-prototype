import { Num } from "@/components/Num";
import { mmss } from "@/lib/format";
import { KIND } from "@/lib/journey/copy";
import type { LogEntry } from "@/lib/journey/types";

export function EventLog({ log }: { log: LogEntry[] }) {
  if (!log.length) {
    return (
      <ol className="log">
        <li className="empty">لا أحداث بعد. يبدأ التسجيل مع أول خطوة.</li>
      </ol>
    );
  }
  return (
    <ol className="log">
      {log
        .map((e, idx) => ({ e, idx }))
        .reverse()
        .map(({ e, idx }) => (
          <li key={idx} className={"lg lg-" + e.kind}>
            <span className="lg-t"><Num>{mmss(e.t)}</Num></span>
            <span className="lg-k">{KIND[e.kind]}</span>
            <span className="lg-x">{e.text}</span>
            <span className="lg-c" dir="ltr">{e.code}</span>
          </li>
        ))}
    </ol>
  );
}
