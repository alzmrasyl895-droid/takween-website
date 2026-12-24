// صوت المساعد — تسجيلات بصوت بنت واحد تنطق الرد كاملًا.
// الرد الثابت جمل مسجلة، والديناميكي سلسلة مقاطع مركّبة؛ تُحمّل عند الضغط فقط.

let current = null;
let generation = 0;

export function stopSpeaking() {
  generation++;
  if (current) { current.onended = null; current.onerror = null; current.pause(); current = null; }
}

export const hasVoice = (msg) => Array.isArray(msg?.voiceSeq) && msg.voiceSeq.length > 0;

// تشغيل سلسلة مقاطع متتابعة بسلاسة: تحميل المقطع التالي أثناء الحالي،
// إيقاف واحد يوقف السلسلة كلها، وonStart/onEnd مرة وحدة للسلسلة كاملة.
export function speakSeq(ids, { onStart, onEnd } = {}) {
  const list = (ids || []).filter(Boolean);
  if (!list.length) { onEnd?.(); return false; }
  stopSpeaking();
  const gen = generation;
  let i = 0;
  let preloaded = null;
  const make = (id) => { const a = new Audio(`/audio/assistant/${id}.mp3`); a.preload = "auto"; return a; };
  const finish = () => { if (gen === generation) { current = null; onEnd?.(); } };
  const playNext = () => {
    if (gen !== generation) return;
    if (i >= list.length) return finish();
    const audio = preloaded || make(list[i]);
    preloaded = null;
    current = audio;
    if (i + 1 < list.length) preloaded = make(list[i + 1]); // preload التالي
    const advance = () => {
      if (gen !== generation || current !== audio) return;
      i++;
      if (i >= list.length) return finish();
      setTimeout(playNext, 90); // فاصل طبيعي قصير بين المقاطع
    };
    audio.onended = advance;
    audio.onerror = advance; // مقطع تالف لا يوقف بقية الرد
    audio.play().catch(advance);
  };
  onStart?.();
  playNext();
  return true;
}
