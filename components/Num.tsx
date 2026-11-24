import type { ReactNode } from "react";

/** isolated left-to-right number in monospace, safe inside Arabic text */
export function Num({ children }: { children: ReactNode }) {
  return <span className="num">{children}</span>;
}
