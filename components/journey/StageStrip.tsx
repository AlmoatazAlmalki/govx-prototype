import { STAGES } from "@/lib/journey/copy";
import type { Stage } from "@/lib/journey/types";

export function StageStrip({ active }: { active: Stage[] }) {
  return (
    <ol className="stages" aria-label="مراحل GOVX الست">
      {STAGES.map(([k, ar, en], j) => (
        <li key={k} className={"stage" + (active.includes(k) ? " on" : "")} data-s={k}>
          <span className="n">{j + 1}</span>
          <b>{ar}</b>
          <small dir="ltr">{en}</small>
        </li>
      ))}
    </ol>
  );
}
