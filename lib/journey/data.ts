import type { Dim, Estimates, FrictionType, IvKey, Level, Metrics, Notes, Persona, PersonaKey, Step } from "./types";

export const THRESH = 0.5;
export const INTERCEPT = -2.0;

export const STEPS: Step[] = [
  { id: "s1", name: "تسجيل الدخول", median: 2, prior: 0, ll: 0 },
  { id: "s2", name: "التحقق من الأهلية", median: 2, prior: -0.5, ll: 0 },
  { id: "s3", name: "البيانات الشخصية والعنوان", median: 5, prior: 0.2, ll: 1.6 },
  { id: "s4", name: "المستندات المطلوبة", median: 8, prior: 0.6, ll: 1.8 },
  { id: "s5", name: "سداد الرسوم", median: 3, prior: -0.6, ll: 0 },
  { id: "s6", name: "المراجعة والإرسال", median: 3, prior: 0, ll: 0.9 },
  { id: "s7", name: "إصدار الوثيقة", median: 1, prior: -2.0, ll: 0 },
];

export const DIMS: Dim[] = [
  { k: "st", ar: "الخطوات", en: "Steps", stepCap: 8, jCap: 30 },
  { k: "er", ar: "الأخطاء", en: "Errors", stepCap: 3, jCap: 6 },
  { k: "wt", ar: "الانتظار", en: "Waiting", stepCap: 20, jCap: 40, unit: "د" },
  { k: "ho", ar: "التحويل بين الجهات", en: "Handoffs", stepCap: 2, jCap: 4 },
  { k: "rp", ar: "تكرار البيانات", en: "Repeated data", stepCap: 10, jCap: 25 },
  { k: "dc", ar: "المستندات", en: "Documents", stepCap: 3, jCap: 5 },
  { k: "ef", ar: "الجهد المُدرَك", en: "Perceived effort", effort: true },
  { k: "hp", ar: "طلبات المساعدة", en: "Help requests", stepCap: 2, jCap: 5 },
];

function M(t: number, st: number, er: number, wt: number, ho: number, rp: number, dc: number, ef: number, hp: number, n?: Notes): Metrics {
  return { t, st, er, wt, ho, rp, dc, ef, hp, n: n || {} };
}

export const PERSONAS: Record<PersonaKey, Persona> = {
  sara: {
    name: "سارة", role: "تجدّد الوثيقة لأول مرة", full: "سارة ع.", id: "1•••••••47", phone: "05•• ••• 812", addr: "GXAD 4417", mail: "s•••@example.com", expiry: "تنتهي بعد 21 يومًا", docNo: "004417",
    traits: ["أول تجديد", "العنوان الوطني تغيّر", "تحتاج إفادة من الجهة (ب)"],
    f: { first: 1, addr: 1, extDoc: 1, lowlit: 0 }, docOnFile: false,
    steps: {
      s1: { base: M(2, 3, 0, 0, 0, 0, 0, 2, 0) },
      s2: { base: M(2, 2, 0, 1, 0, 2, 0, 2, 0, { rpNote: "إعادة إدخال رقم الهوية وتاريخ الميلاد", wait: "انتظار نتيجة التحقق" }) },
      s3: {
        base: M(9, 5, 2, 0, 0, 9, 0, 5, 1, { errs: ["العنوان المُدخل لا يطابق العنوان الوطني المسجّل", "صيغة الرمز البريدي غير صحيحة"], help: "فتح صفحة الأسئلة الشائعة عن العنوان" }),
        prefill: M(3, 2, 0, 0, 0, 1, 0, 2, 0, { extra: [["prefill.applied", "تعبئة 8 حقول من السجلات، منها العنوان الوطني المحدّث"]], rpNote: "تأكيد رقم الجوال يدويًا" }),
      },
      s4: {
        base: M(24, 7, 1, 15, 2, 4, 3, 6, 1, { errs: ["الصورة الشخصية مرفوضة: الخلفية غير مطابقة"], help: "اتصال بمركز الاتصال للسؤال عن الإفادة", handoff: ["مغادرة الخدمة إلى منصة الجهة (ب) لطلب الإفادة", "العودة إلى الخدمة بملف الإفادة"], wait: "انتظار إصدار الإفادة من الجهة (ب)", docs: ["الصورة الشخصية", "الصورة الشخصية (إعادة رفع)", "إفادة الجهة (ب)"], rpNote: "إعادة إدخال 4 حقول في منصة الجهة (ب)" }),
        automate: M(9, 4, 1, 2, 0, 0, 2, 3, 0, { extra: [["api.request", "طلب الإفادة من الجهة (ب) عبر واجهة ربط رسمية"], ["api.received", "استلام الإفادة وإرفاقها بالطلب"]], errs: ["الصورة الشخصية مرفوضة: الخلفية غير مطابقة"], wait: "انتظار رد واجهة الربط", docs: ["الصورة الشخصية", "الصورة الشخصية (إعادة رفع)"] }),
      },
      s5: { base: M(3, 3, 0, 1, 0, 0, 0, 2, 0, { wait: "انتظار تأكيد السداد" }) },
      s6: {
        base: M(5, 3, 1, 0, 0, 2, 1, 4, 1, { errs: ["تعارض في كتابة الاسم بين الإفادة والنموذج"], help: "طلب مساعدة عبر المحادثة", docs: ["إفادة الجهة (ب) بعد تصحيح الاسم"], rpNote: "إعادة كتابة الاسم في حقلين" }),
        after_automate: M(2, 2, 0, 0, 0, 0, 0, 1, 0, { extra: [["check.match", "تطابق البيانات تلقائيًا لأن الإفادة واردة من مصدرها"]] }),
      },
      s7: { base: M(1, 1, 0, 0, 0, 0, 0, 1, 0) },
    },
  },
  khaled: {
    name: "خالد", role: "يجد صعوبة في الخدمات الرقمية", full: "خالد م.", id: "1•••••••03", phone: "05•• ••• 290", addr: "GXKH 1180", mail: "—", expiry: "تنتهي بعد 9 أيام", docNo: "001180",
    traits: ["سبق له التجديد", "تعثّر في جلسات سابقة", "المستندات محفوظة في الملف"],
    f: { first: 0, addr: 0, extDoc: 0, lowlit: 1 }, docOnFile: true,
    steps: {
      s1: { base: M(6, 5, 1, 0, 0, 0, 0, 5, 0, { errs: ["انتهت صلاحية رمز التحقق قبل إدخاله"] }) },
      s2: { base: M(3, 2, 0, 0, 0, 2, 0, 3, 0, { rpNote: "إعادة إدخال رقم الهوية وتاريخ الميلاد" }) },
      s3: {
        base: M(10, 6, 1, 0, 0, 9, 0, 6, 1, { errs: ["رقم الجوال بصيغة غير مقبولة"], help: "اتصال بمركز الاتصال للسؤال عن الحقول" }),
        assist: M(6, 6, 0, 0, 0, 9, 0, 3, 0, { extra: [["assist.on", "تفعيل وضع الإرشاد: شرح لكل حقل وتحقق فوري"]] }),
      },
      s4: {
        base: M(18, 6, 2, 10, 0, 0, 3, 7, 2, { errs: ["الصورة مرفوضة: الإضاءة غير كافية", "الصورة مرفوضة: المقاس غير مطابق"], help: "اتصالان بمركز الاتصال", wait: "انتظار في مركز الاتصال", docs: ["الصورة الشخصية", "الصورة الشخصية (محاولة ثانية)", "الصورة الشخصية (محاولة ثالثة)"] }),
        escalate: M(7, 2, 0, 4, 0, 0, 0, 2, 0, { extra: [["case.ready", "ملف الطلب جاهز لدى الموظف المختص"], ["case.reuse", "استخدام صورة التجديد السابق بعد اعتماد الموظف"]], wait: "انتظار مراجعة الموظف" }),
      },
      s5: { base: M(4, 3, 0, 0, 0, 0, 0, 3, 0) },
      s6: { base: M(6, 3, 0, 0, 0, 0, 0, 4, 1, { help: "طلب مساعدة لفهم ملخص الطلب" }) },
      s7: { base: M(1, 1, 0, 0, 0, 0, 0, 1, 0) },
    },
  },
  noura: {
    name: "نورة", role: "مستخدمة متمرّسة", full: "نورة س.", id: "1•••••••88", phone: "05•• ••• 530", addr: "GXNR 7731", mail: "n•••@example.com", expiry: "تنتهي بعد 30 يومًا", docNo: "007731",
    traits: ["سبق لها التجديد", "بياناتها محدّثة", "المستندات محفوظة في الملف"],
    f: { first: 0, addr: 0, extDoc: 0, lowlit: 0 }, docOnFile: true,
    steps: {
      s1: { base: M(1, 3, 0, 0, 0, 0, 0, 1, 0) },
      s2: { base: M(2, 2, 0, 0, 0, 2, 0, 1, 0, { rpNote: "إعادة إدخال رقم الهوية وتاريخ الميلاد" }) },
      s3: { base: M(5, 5, 0, 0, 0, 9, 0, 2, 0) },
      s4: { base: M(6, 3, 0, 0, 0, 0, 1, 2, 0, { docs: ["الصورة الشخصية"] }) },
      s5: { base: M(2, 3, 0, 0, 0, 0, 0, 1, 0) },
      s6: { base: M(2, 2, 0, 0, 0, 0, 0, 1, 0) },
      s7: { base: M(1, 1, 0, 0, 0, 0, 0, 1, 0) },
    },
  },
};

export const IV: Record<IvKey, { ar: string; en: string; level: Level }> = {
  inform: { ar: "التنبيه", en: "Inform", level: 1 },
  assist: { ar: "المساعدة", en: "Assist", level: 1 },
  recommend: { ar: "التوصية", en: "Recommend", level: 1 },
  prefill: { ar: "التعبئة المسبقة", en: "Pre-fill", level: 2 },
  automate: { ar: "الأتمتة", en: "Automate", level: 2 },
  escalate: { ar: "التصعيد", en: "Escalate", level: 3 },
};

export const LEVELS: Record<Level, string> = {
  1: "تنفيذ آلي وفق قواعد وصلاحيات معتمدة",
  2: "تنفيذ بعد موافقة المستفيد",
  3: "يجهّز الذكاء الاصطناعي المعاملة، ويعتمد الموظف التنفيذ",
  4: "القرار البشري إلزامي",
};

export const FRICTION: Record<FrictionType, string> = {
  data_error: "خطأ في إدخال البيانات",
  ext_doc: "مستند ناقص يتطلب التحويل إلى جهة أخرى",
  usability: "صعوبة في إكمال الخطوة",
  abandon: "تعثّر متكرر وخطر التخلي عن الخدمة",
  review_error: "تعارض في البيانات عند المراجعة",
};

/** Beta(a, b) success counts per friction type, from earlier synthetic journeys */
export const EST0: Estimates = {
  data_error: { prefill: [42, 8], assist: [29, 17], inform: [24, 23] },
  ext_doc: { automate: [44, 6], inform: [26, 21], recommend: [19, 21] },
  usability: { assist: [36, 14], inform: [20, 25] },
  abandon: { escalate: [34, 8], assist: [29, 21] },
  review_error: { assist: [33, 17], escalate: [21, 14] },
};

export const SCOPE: Record<IvKey, string> = {
  prefill: "نطاق الصلاحية: قراءة الاسم والجوال والعنوان الوطني فقط",
  automate: "نطاق الصلاحية: طلب مستند واحد من الجهة (ب) بعد موافقة المستفيد",
  escalate: "نطاق الصلاحية: مشاركة ملف الطلب مع موظف مخوّل فقط",
  assist: "نطاق الصلاحية: لا وصول إلى بيانات إضافية",
  inform: "نطاق الصلاحية: لا وصول إلى بيانات إضافية",
  recommend: "نطاق الصلاحية: لا وصول إلى بيانات إضافية",
};
