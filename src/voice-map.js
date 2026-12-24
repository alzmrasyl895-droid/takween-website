// خريطة الصوت الكامل: كل جملة ثابتة لها تسجيل، والديناميكي يُركّب من مقاطع.
// البيانات في voice-data.js مولّدة من scripts/voice-segments.mjs — لا تُحرّر يدويًا.
import { SENTENCES } from "./voice-data.js";

export const normSentence = (s) => String(s || "")
  .replace(/[👑👇️‍]/g, " ").replace(/\s+/g, " ").trim();

export function splitSentences(text) {
  return String(text || "").split(/(?<=[.؟!])\s+|\n+/).map(normSentence).filter(Boolean);
}

// بصمة ثابتة للجملة (نفسها في سكربت توليد المقاطع) — مذكّرة لأنها تُطلب كثيرًا
const hashCache = new Map();
export function sentenceHash(s) {
  const x = normSentence(s);
  let h = hashCache.get(x);
  if (h !== undefined) return h;
  let n = 5381;
  for (let i = 0; i < x.length; i++) n = ((n << 5) + n + x.charCodeAt(i)) >>> 0;
  h = n.toString(36);
  if (hashCache.size > 800) hashCache.clear();
  hashCache.set(x, h);
  return h;
}

// سلسلة تسجيلات تنطق النص كاملًا، أو null إن نقصت جملة (يُكشف بالاختبار)
// النتيجة مذكّرة: نفس الرد المتكرر ما يعيد الحساب، والنسخة المُرجعة نسخة آمنة.
const seqCache = new Map();
export function seqForText(text) {
  const key = String(text || "");
  if (seqCache.has(key)) { const v = seqCache.get(key); return v ? [...v] : null; }
  const parts = splitSentences(key);
  let ids = null;
  if (parts.length) {
    const found = parts.map((p) => SENTENCES[sentenceHash(p)]);
    if (found.every(Boolean)) ids = found;
  }
  if (seqCache.size > 400) seqCache.clear();
  seqCache.set(key, ids);
  return ids ? [...ids] : null;
}

export const hasSentence = (text) => !!SENTENCES[sentenceHash(text)];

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
