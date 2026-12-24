// صوت المساعد — أقصى طبيعية مجانية من أصوات المتصفح نفسه، بدون خادم أو مفتاح.
// الجودة النهائية تعتمد على أصوات جهاز الزبون؛ الصوت البشري الكامل يحتاج خدمة خارجية.

export function cleanSpeech(text) {
  return String(text || "")
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}👑•·|_~^]/gu, " ")
    .replace(/«([^»]+)»/g, "$1")
    .replace(/\s+/g, " ").trim();
}

// تقسيم الرد لعبارات بوقفات طبيعية وتنغيم حسب نوع الجملة
export function splitSpeech(text) {
  const clean = cleanSpeech(text);
  if (!clean) return [];
  const parts = clean.match(/[^.؟!،؛:\n]+[.؟!،؛:]?/g) || [clean];
  return parts.map((p) => p.trim()).filter(Boolean).map((p) => {
    const q = p.endsWith("؟") || p.endsWith("?");
    const ex = p.endsWith("!");
    const comma = /[،؛:]$/.test(p);
    return {
      text: p.replace(/[.،؛:]$/, ""),
      rate: q ? 0.96 : 1.0,
      pitch: q ? 1.12 : ex ? 1.08 : 1.0,
      pause: q || ex ? 320 : comma ? 190 : 260,
    };
  });
}

const NATURAL = /natural|neural|premium|enhanced|wavenet|online/i;
// اختيار أفضل صوت عربي: ar-SA أولًا، ثم الطبيعي/Neural بالاسم، ثم أي عربي
export function pickVoice(voices, preferredName) {
  const list = voices || [];
  if (preferredName) {
    const hit = list.find((v) => v.name === preferredName);
    if (hit) return hit;
  }
  const ar = list.filter((v) => /^ar([-_]|$)/i.test(v.lang || ""));
  if (!ar.length) return null;
  const score = (v) =>
    (/^ar[-_]SA/i.test(v.lang) ? 40 : /^ar/i.test(v.lang) ? 20 : 0) +
    (NATURAL.test(v.name) ? 30 : 0) +
    (/google/i.test(v.name) ? 12 : 0) +
    (/microsoft/i.test(v.name) ? 10 : 0) +
    (v.default ? 2 : 0);
  return [...ar].sort((a, b) => score(b) - score(a))[0];
}
export const arabicVoices = (voices) =>
  (voices || []).filter((v) => /^ar([-_]|$)/i.test(v.lang || ""));

// انتظار تحميل قائمة الأصوات (بعض المتصفحات تحملها متأخرة)
export function loadVoices(timeout = 1500) {
  return new Promise((resolve) => {
    if (!("speechSynthesis" in window)) return resolve([]);
    const now = speechSynthesis.getVoices();
    if (now.length) return resolve(now);
    let done = false;
    const finish = () => { if (!done) { done = true; resolve(speechSynthesis.getVoices()); } };
    speechSynthesis.addEventListener?.("voiceschanged", finish, { once: true });
    setTimeout(finish, timeout);
  });
}

// قراءة طبيعية: عبارات متتابعة بوقفات، ونداءات بداية/نهاية لحركة الكرة
export async function speak(text, { voiceName, onStart, onEnd } = {}) {
  if (!("speechSynthesis" in window)) { onEnd?.(); return false; }
  const chunks = splitSpeech(text);
  if (!chunks.length) { onEnd?.(); return false; }
  const voices = await loadVoices();
  const voice = pickVoice(voices, voiceName);
  speechSynthesis.cancel();
  onStart?.();
  let i = 0;
  const next = () => {
    if (i >= chunks.length) { onEnd?.(); return; }
    const c = chunks[i++];
    const u = new SpeechSynthesisUtterance(c.text);
    if (voice) { u.voice = voice; u.lang = voice.lang; } else u.lang = "ar-SA";
    u.rate = c.rate; u.pitch = c.pitch; u.volume = 1;
    u.onend = () => setTimeout(next, c.pause);
    u.onerror = () => { onEnd?.(); };
    speechSynthesis.speak(u);
  };
  next();
  return true;
}
export function stopSpeaking() {
  if ("speechSynthesis" in window) speechSynthesis.cancel();
}
