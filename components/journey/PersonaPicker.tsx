import { PERSONAS } from "@/lib/journey/data";
import type { PersonaKey } from "@/lib/journey/types";

export function PersonaPicker({ value, onPick }: { value: PersonaKey; onPick: (pk: PersonaKey) => void }) {
  return (
    <div className="personas" role="radiogroup" aria-label="المستفيد الافتراضي">
      {(Object.keys(PERSONAS) as PersonaKey[]).map((k) => {
        const P = PERSONAS[k];
        return (
          <button key={k} type="button" className="persona" role="radio" aria-checked={k === value} onClick={() => onPick(k)}>
            <span>
              <span className="pn">{P.name}</span>
              <span className="pr">{P.role}</span>
            </span>
            <span className="traits">
              {P.traits.map((t) => (
                <span key={t}>{t}</span>
              ))}
            </span>
          </button>
        );
      })}
    </div>
  );
}
