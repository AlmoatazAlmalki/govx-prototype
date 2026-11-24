import { readFileSync } from "node:fs";

/** Test-only helper: evaluates a marked logic block from the original single-page prototype
 *  in reference/govx-prototype.html, so the TypeScript port can be checked against it. */
export function loadReferenceBlock<T>(start: string, end: string, exportsList: string[]): T {
  const html = readFileSync(new URL("../reference/govx-prototype.html", import.meta.url), "utf8");
  const parts = html.split(start);
  if (parts.length < 2) throw new Error("marker not found: " + start);
  const block = parts[1].split(end)[0];
  return new Function(block + "; return {" + exportsList.join(",") + "};")() as T;
}
