import { IV, STEPS } from "./data";
import type { IvKey, LogKind, Stage } from "./types";

export const STAGES: [Stage, string, string][] = [
  ["observe", "الرصد", "Observe"],
  ["measure", "القياس", "Measure"],
  ["predict", "التنبؤ", "Predict"],
  ["intervene", "التدخل", "Intervene"],
  ["evaluate", "التقييم", "Evaluate"],
  ["learn", "التعلم", "Learn"],
];

export const KIND: Record<LogKind, string> = { event: "حدث", model: "نموذج", policy: "سياسة", audit: "تدقيق" };

export type FieldFlag = "pre" | "api" | "emp" | "file";
export const FLAG: Record<FieldFlag, string> = { pre: "من السجلات", api: "عبر ربط رسمي", emp: "اعتمدها الموظف", file: "من الملف" };

export interface IvCopy {
  ask: string;
  yes: string;
  no: string;
  auto: string;
  pending: string;
  done: string;
  console: string;
}

const IV_COPY: Record<string, Partial<IvCopy>> = {
  "s3.prefill": {
    ask: "لدى الجهات اسمك وجوالك وعنوانك الوطني المحدّث. هل توافق على أن يعبّئها GOVX لك؟ تستطيع تعديل أي حقل قبل المتابعة.",
    yes: "موافق، عبّئها",
    no: "سأدخلها بنفسي",
    done: "عُبّئت 8 حقول من السجلات، وأكّدتَ رقم الجوال.",
  },
  "s4.automate": {
    ask: "تتطلب هذه الخطوة إفادة من الجهة (ب). يمكن جلبها مباشرة عبر ربط رسمي بدل انتقالك إلى منصتها. هل توافق؟",
    yes: "موافق، اجلبها",
    no: "سأحضرها بنفسي",
    done: "جُلبت الإفادة من الجهة (ب) دون مغادرة الخدمة.",
  },
  "s3.assist": {
    auto: "فعّل GOVX وضع الإرشاد لهذه الخطوة: شرح مختصر لكل حقل، وتحقق فوري قبل الانتقال.",
    done: "أكملتَ الخطوة في وضع الإرشاد دون أخطاء.",
  },
  "s4.escalate": {
    pending: "جهّز GOVX طلبك لموظف مختص ليراجع استخدام صورتك من التجديد السابق بدل رفع صورة جديدة. سيظهر القرار هنا.",
    done: "اعتمد الموظف صورة التجديد السابق، فلم تحتج إلى رفع صورة.",
    console: "ملف جاهز: بيانات الطلب، وسجل التعثر في الخطوات السابقة، وصورة التجديد السابق مع نتيجة مطابقتها للمواصفات. القرار لك.",
  },
};

export function ivCopy(i: number, key: IvKey): IvCopy {
  const name = IV[key].ar;
  return {
    ask: "يقترح GOVX «" + name + "» لهذه الخطوة. هل توافق؟",
    yes: "موافق",
    no: "لا، شكرًا",
    auto: "فعّل GOVX «" + name + "» لهذه الخطوة.",
    pending: "بانتظار اعتماد الموظف المختص.",
    done: "طُبّق «" + name + "» في هذه الخطوة.",
    console: "ملف المعاملة جاهز للمراجعة.",
    ...IV_COPY[STEPS[i].id + "." + key],
  };
}
