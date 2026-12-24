// خريطة الصوت الكامل: كل جملة ثابتة لها تسجيل، والديناميكي يُركّب من مقاطع.
// البيانات في voice-data.js مولّدة من scripts/voice-segments.mjs — لا تُحرّر يدويًا.
import { SENTENCES } from "./voice-data.js";

export const normSentence = (s) => String(s || "")
  .replace(/[👑👇]/g, " ").replace(/\s+/g, " ").trim();

export function splitSentences(text) {
  return String(text || "").split(/(?<=[.؟!])\s+|\n+/).map(normSentence).filter(Boolean);
}

// بصمة ثابتة للجملة (نفسها في سكربت توليد المقاطع)
export function sentenceHash(s) {
  let h = 5381;
  const x = normSentence(s);
  for (let i = 0; i < x.length; i++) h = ((h << 5) + h + x.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

// سلسلة تسجيلات تنطق النص كاملًا، أو null إن نقصت جملة (يُكشف بالاختبار)
export function seqForText(text) {
  const parts = splitSentences(text);
  if (!parts.length) return null;
  const ids = parts.map((p) => SENTENCES[sentenceHash(p)]);
  return ids.every(Boolean) ? ids : null;
}

// مقاطع تركيبية للردود الديناميكية (فئة/مدينة/حي/فروع/حاجة/نموذج/باقة)
export const frag = {
  understood: "f-understood",
  act: (i) => `f-act-${i}`,
  city: (i) => `f-city-${i}`,
  cityGeneric: "f-city-generic",
  district: (i) => `f-district-${i}`,
  branches: (n) => `f-branches-${n}`,
  need: (i) => `f-need-${i}`,
  needMore: (i) => `f-needmore-${i}`,
  needGeneric: "f-need-generic",
  urgent: "f-urgent",
  choose: (slug) => `f-choose-${slug}`,
  because: (i) => `f-because-${i}`,
  style: (slug) => `f-style-${slug}`,
  fits: (i) => `f-fits-${i}`,
  hitwords: "f-hitwords",
  branchesBuilt: "f-branches-built",
  plan: (i) => `f-plan-${i}`,
  preview: "f-preview",
  slogan: "f-slogan",
  askb1: (i) => `f-askb1-${i}`,
  askb2: (i) => `f-askb2-${i}`,
  corrected: "f-corrected",
  corrCat: (i) => `f-corrcat-${i}`,
  corrBranches: (n) => `f-corrbranches-${n}`,
  corrCity: (i) => `f-corrcity-${i}`,
};
