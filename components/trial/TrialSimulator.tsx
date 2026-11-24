"use client";

import { useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { Num } from "@/components/Num";
import { fpc, sgn } from "@/lib/format";
import {
  TRIAL_GROUPS,
  TRIAL_METRICS,
  compare,
  desc,
  groupMeans,
  niceTicks,
  power,
  simulate,
  type Comparison,
  type GroupKey,
  type TrialMetricKey,
} from "@/lib/trial/stats";

const GCLS: Record<GroupKey, string> = { A: "gA", B: "gB", C: "gC", D: "gD" };
/** opening seed chosen so every group mean sits close to its assumption */
const OPENING_SEED = 1095;
const POWER_REPS = 1000;
const POWER_SEED = 777;

const pos = (v: number) => ({ left: v.toFixed(2) + "%" });

function Chip({ k }: { k: GroupKey }) {
  return <b className={"gk " + GCLS[k]}>{k}</b>;
}

function Reading({ c }: { c: Comparison }) {
  if (c.hi < 0) return <span className="d good">انخفاض واضح</span>;
  if (c.lo > 0) return <span className="d bad">ارتفاع واضح</span>;
  return <span className="d same">غير حاسم: الفاصل يشمل الصفر</span>;
}

function PowerBar({ label, v }: { label: ReactNode; v: number }) {
  return (
    <div className="pw">
      <div className="pw-h"><span>{label}</span><Num>{Math.round(v * 100) + "%"}</Num></div>
      <div className="pw-bar">
        <i className={v < 0.8 ? "low" : ""} style={{ "--w": (v * 100).toFixed(1) + "%" } as CSSProperties} />
        <b title="80%" />
      </div>
    </div>
  );
}

export function TrialSimulator() {
  const [metric, setMetric] = useState<TrialMetricKey>("time");
  const [eff, setEff] = useState(TRIAL_METRICS.time.target);
  const [n, setN] = useState(12);
  const [seed, setSeed] = useState(OPENING_SEED);
  const M = TRIAL_METRICS[metric], N = n * 4, dec = M.dec;

  const { data, by, st } = useMemo(() => {
    const data = simulate(metric, eff, n, seed);
    const by: Record<GroupKey, number[]> = { A: [], B: [], C: [], D: [] };
    data.forEach((p) => by[p.g].push(p.v));
    const st = { A: desc(by.A), B: desc(by.B), C: desc(by.C), D: desc(by.D) };
    return { data, by, st };
  }, [metric, eff, n, seed]);

  // the 1000-repetition run depends only on the assumptions, not on the seed
  const pw = useMemo(() => power(metric, eff, n, POWER_REPS, POWER_SEED), [metric, eff, n]);

  const stats = Object.values(st);
  let lo = Math.min(...data.map((p) => p.v), ...stats.map((s) => s.lo));
  let hi = Math.max(...data.map((p) => p.v), ...stats.map((s) => s.hi));
  const pad = (hi - lo) * 0.06 || 1;
  lo -= pad;
  hi += pad;
  const X = (v: number) => ((v - lo) / (hi - lo)) * 100;

  const mu = groupMeans(metric, eff);
  const src: Record<GroupKey, string> = { A: "خط أساس افتراضي", B: "افتراض للعرض", C: "افتراض للعرض", D: "من شريط التمرير" };

  const comps = (
    [
      ["B", "A", "بوابة موحدة مقابل الخدمة التقليدية"],
      ["C", "A", "مساعد ذكاء اصطناعي مقابل الخدمة التقليدية"],
      ["D", "A", "GOVX مقابل الخدمة التقليدية"],
      ["D", "C", "GOVX مقابل المساعد الذكي"],
    ] as [GroupKey, GroupKey, string][]
  ).map(([y, x, l]) => ({ y, x, l, c: compare(by[x], by[y]) }));
  let flo = Math.min(0, ...comps.map((r) => r.c.lo)), fhi = Math.max(0, ...comps.map((r) => r.c.hi));
  const fp = (fhi - flo) * 0.08 || 1;
  flo -= fp;
  fhi += fp;
  const F = (v: number) => ((v - flo) / (fhi - flo)) * 100;

  let verdict: ReactNode;
  if (eff === 0)
    verdict = <>الأثر المفترض صفر، فكل «انخفاض واضح» يظهر هنا إنذار كاذب. يحدث ذلك في نحو <Num>{Math.round(pw.pA * 100) + "%"}</Num> من التكرارات، وهذا ما تضبطه فترة الثقة 95%.</>;
  else if (pw.pA >= 0.8 && pw.pC >= 0.8)
    verdict = <>بهذه الافتراضات، تكفي <Num>{N}</Num> مشاركًا لرصد أثر GOVX مقابل الخدمة التقليدية ومقابل المساعد الذكي كليهما.</>;
  else if (pw.pA >= 0.8)
    verdict = <>تكفي <Num>{N}</Num> مشاركًا لرصد أثر GOVX مقابل الخدمة التقليدية، لكنها لا تكفي للتمييز بثقة بينه وبين المساعد الذكي. هذا الفرق هو ما يثبت قيمة التدخل الاستباقي، ويحتاج عينة أكبر أو مقياسًا أدق.</>;
  else if (pw.pA >= 0.6)
    verdict = <>العينة على الحد: ترصد <Num>{N}</Num> مشاركًا أثر GOVX مقابل الخدمة التقليدية في <Num>{Math.round(pw.pA * 100) + "%"}</Num> من التكرارات، أقل من <Num>80%</Num> المعتادة. زيادة العينة قليلًا، أو قياس أدق يقلل التباين، يرفعها فوق الحد.</>;
  else
    verdict = <>بهذه الافتراضات، لا تكفي <Num>{N}</Num> مشاركًا لرصد أثر GOVX بثقة حتى مقابل الخدمة التقليدية. إما أن الأثر المفترض صغير، أو أن العينة تحتاج إلى زيادة.</>;

  return (
    <section className="wrap trial" aria-labelledby="hT">
      <div className="sec-h">
        <h2 id="hT">التجربة المضبوطة: محاكاة طريقة التحليل</h2>
        <p>
          الرحلة أعلاه توضّح الآلية لمستفيد واحد. خطة العرض تختبر الفكرة بتجربة مضبوطة: نحو 48 مشاركًا يوزَّعون عشوائيًا على أربع مجموعات، وتُعلن النتائج بحجم الأثر وفترات الثقة لا بنسبة التحسن وحدها.
        </p>
      </div>
      <p className="caveat">
        <b>هذه محاكاة، وليست نتائج.</b> متوسطات المجموعات افتراضات وضعناها نحن، ويمكنك تغيير أثر <bdi>GOVX</bdi> المفترض. تفتح الصفحة على توزيع قريب من الافتراضات، و«توزيع عشوائي جديد» يُظهر كم تتغير النتائج من عينة إلى أخرى. جرّب أثرًا مقداره <Num>0%</Num> لترى شكل النتائج حين لا يحقق <bdi>GOVX</bdi> شيئًا.
      </p>

      <div className="trial-ctl">
        <div className="ctl-item">
          <span className="ctl-l">المؤشر</span>
          <div className="seg" role="radiogroup" aria-label="المؤشر">
            {(Object.keys(TRIAL_METRICS) as TrialMetricKey[]).map((k) => (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={k === metric}
                onClick={() => {
                  setMetric(k);
                  setEff(TRIAL_METRICS[k].target);
                }}
              >
                {TRIAL_METRICS[k].ar}
              </button>
            ))}
          </div>
        </div>
        <div className="ctl-item sl">
          <label htmlFor="tEff">
            الأثر المفترض لطبقة <bdi>GOVX</bdi> على «{M.ar}»: انخفاض <Num>{Math.round(eff * 100) + "%"}</Num>
          </label>
          <input type="range" id="tEff" min={0} max={60} step={5} value={Math.round(eff * 100)} onChange={(e) => setEff(Number(e.target.value) / 100)} />
          <small>المستهدف في عرض الفكرة: انخفاض <Num>{Math.round(M.target * 100) + "%"}</Num></small>
        </div>
        <div className="ctl-item">
          <span className="ctl-l">حجم العينة</span>
          <div className="seg" role="radiogroup" aria-label="حجم العينة">
            {[12, 30].map((k) => (
              <button key={k} type="button" role="radio" aria-checked={k === n} onClick={() => setN(k)}>
                <Num>{k * 4}</Num> مشاركًا{k === 12 ? " (الخطة)" : ""}
              </button>
            ))}
          </div>
        </div>
        <div className="ctl-item">
          <span className="ctl-l">التوزيع العشوائي · البذرة <Num>{seed}</Num></span>
          <button type="button" className="btn btn-line" onClick={() => setSeed(1000 + Math.floor(Math.random() * 9000))}>
            توزيع عشوائي جديد
          </button>
        </div>
      </div>

      <div className="trialgrid">
        <article className="panel">
          <header className="ph"><span className="pdotc" />المشاركون وقيمهم لكل مجموعة</header>
          <div className="rand" aria-label="توزيع المشاركين على المجموعات">
            {data.map((p) => (
              <span key={p.id} className={GCLS[p.g]} title={"المشارك " + p.id + " ← المجموعة " + p.g}>{p.g}</span>
            ))}
          </div>
          <div>
            <div className="dp" dir="ltr">
              {TRIAL_GROUPS.map((G) => {
                const s = st[G.k];
                return (
                  <div className="dp-row" key={G.k}>
                    <div className="dp-track">
                      {data.filter((p) => p.g === G.k).map((p) => (
                        <i key={p.id} className={GCLS[G.k]} style={{ ...pos(X(p.v)), top: (16 + p.jit * 68).toFixed(1) + "%" }} />
                      ))}
                      <span className="dp-ci" style={{ ...pos(X(s.lo)), width: (X(s.hi) - X(s.lo)).toFixed(2) + "%" }} />
                      <span className="dp-mean" style={pos(X(s.m))} />
                    </div>
                    <div className="dp-lab" dir="rtl">
                      <span><Chip k={G.k} /> <bdi>{G.ar}</bdi></span>
                      <small>
                        المتوسط <Num>{s.m.toFixed(dec)}</Num> · فترة الثقة <Num>{"[" + s.lo.toFixed(dec) + ", " + s.hi.toFixed(dec) + "]"}</Num>
                      </small>
                    </div>
                  </div>
                );
              })}
              <div className="dp-axis">
                {niceTicks(lo, hi, 6).map((t) => (
                  <span key={t} style={pos(X(t))}>{t}</span>
                ))}
              </div>
            </div>
            <p className="tcap">كل نقطة مشارك. الخط العمودي متوسط المجموعة، والشريط الأسود فترة الثقة 95% للمتوسط. الوحدة: {M.unit}، والقيم الأقل أفضل.</p>
          </div>
        </article>

        <article className="panel">
          <header className="ph"><span className="pdotc" />افتراضات المحاكاة</header>
          <div>
            <div className="tbl-wrap">
              <table>
                <thead>
                  <tr><th>المجموعة</th><th>المتوسط المفترض</th><th>عن A</th><th>المصدر</th></tr>
                </thead>
                <tbody>
                  {TRIAL_GROUPS.map((G) => (
                    <tr key={G.k}>
                      <td><Chip k={G.k} /> <bdi>{G.ar}</bdi><small className="blk">{G.sub}</small></td>
                      <td><Num>{mu[G.k].toFixed(dec)}</Num></td>
                      <td>{G.k === "A" ? "—" : <Num>{fpc(mu[G.k] / mu.A - 1)}</Num>}</td>
                      <td className="muted">{src[G.k]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="tcap">
              انحراف معياري ثابت <Num>{M.sd}</Num> في كل المجموعات{M.int ? <>، والقيم أعداد صحيحة لا تقل عن <Num>{M.min}</Num></> : null}. <Num>{n}</Num> مشاركًا في كل مجموعة.
            </p>
          </div>
        </article>
      </div>

      <div className="trialgrid">
        <article className="panel">
          <header className="ph"><span className="pdotc" />النتائج كما ستُبلَّغ: الفرق وحجم الأثر وفترات الثقة</header>
          <div>
            <div className="tbl-wrap">
              <table>
                <thead>
                  <tr>
                    <th>المقارنة</th><th>الفرق في المتوسط</th><th>التغير النسبي</th><th>حجم الأثر <bdi>g</bdi></th><th>على مقياس واحد</th><th>القراءة</th>
                  </tr>
                </thead>
                <tbody>
                  {comps.map((r) => {
                    const c = r.c;
                    return (
                      <tr key={r.y + r.x}>
                        <td><Chip k={r.y} /> مقابل <Chip k={r.x} /><small className="blk"><bdi>{r.l}</bdi></small></td>
                        <td><Num>{sgn(c.d, dec)}</Num><small className="blk"><Num>{"[" + sgn(c.lo, dec) + ", " + sgn(c.hi, dec) + "]"}</Num></small></td>
                        <td><Num>{fpc(c.rel)}</Num><small className="blk"><Num>{"[" + fpc(c.relLo) + ", " + fpc(c.relHi) + "]"}</Num></small></td>
                        <td><Num>{sgn(c.g, 2)}</Num><small className="blk"><Num>{"[" + sgn(c.gLo, 2) + ", " + sgn(c.gHi, 2) + "]"}</Num></small></td>
                        <td>
                          <div className="fo" dir="ltr">
                            <span className="z" style={pos(F(0))} />
                            <span className={"ci " + GCLS[r.y]} style={{ ...pos(F(c.lo)), width: (F(c.hi) - F(c.lo)).toFixed(2) + "%" }} />
                            <span className={"pt " + GCLS[r.y]} style={pos(F(c.d))} />
                          </div>
                        </td>
                        <td><Reading c={c} /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="tcap">
              بين القوسين فترة الثقة 95%: للفرق بطريقة <bdi>Welch</bdi>، ولحجم الأثر <bdi>{"Hedges' g"}</bdi> بتقريب طبيعي. في الرسم، الخط الرفيع هو الصفر وما يقع يساره انخفاض. لا تصحيح هنا للمقارنات المتعددة؛ في التجربة الفعلية تُحدَّد المقارنة الرئيسية مسبقًا (<bdi>D</bdi> مقابل <bdi>A</bdi>) ويُصحَّح الباقي.
            </p>
          </div>
        </article>

        <article className="panel">
          <header className="ph"><span className="pdotc" />هل يكفي حجم العينة؟</header>
          <div className="pow">
            <p className="fnote">
              لو أُجريت التجربة <Num>{POWER_REPS}</Num> مرة بهذه الافتراضات و<Num>{N}</Num> مشاركًا، فهذه نسبة المرات التي يظهر فيها انخفاض فترة ثقته كلها تحت الصفر. يُستهدف عادة <Num>80%</Num> على الأقل (الخط الأسود).
            </p>
            <PowerBar label={<><Chip k="D" /> مقابل <Chip k="A" /> · GOVX مقابل الخدمة التقليدية</>} v={pw.pA} />
            <PowerBar label={<><Chip k="D" /> مقابل <Chip k="C" /> · GOVX مقابل المساعد الذكي</>} v={pw.pC} />
            <p className="verdict">{verdict}</p>
            <p className="tcap">
              تراوح التغير المرصود في مقارنة <Chip k="D" /> مقابل <Chip k="A" /> بين <Num>{fpc(pw.relLo)}</Num> و<Num>{fpc(pw.relHi)}</Num> في 95% من التكرارات، مع أن الأثر المفترض <Num>{fpc(-eff)}</Num>. الحكم يعتمد على التباين المفترض في جدول الافتراضات؛ قياس التباين الفعلي في تجربة استطلاعية صغيرة يحدد حجم العينة بدقة. وهذه المحاكاة تمثّل الخطأ العشوائي فقط؛ التجربة الفعلية قد تواجه انسحاب مشاركين وتباينًا أكبر.
            </p>
          </div>
        </article>
      </div>
    </section>
  );
}
