// صوت المساعد — تسجيلات بصوت بنت واحد تنطق الرد كاملًا.
// الرد الثابت جمل مسجلة، والديناميكي سلسلة مقاطع مركّبة؛ تُحمّل عند الضغط فقط.

let current = null;
let generation = 0;
let actx = null;
let levelRaf = 0;

// مستوى الصوت لحظيًا (0..1) عشان شفايف الوجه تتحرك بإيقاع الكلام نفسه
// وتسكت عند الوقفات. يُبث كحدث نافذة خفيف، والمشهد وحده يستمع له.
const emitLevel = (v) => {
  try { window.dispatchEvent(new CustomEvent("takween-voice-level", { detail: v })); } catch { /* لا مشهد */ }
};
function watchLevel(audio, gen) {
  cancelAnimationFrame(levelRaf);
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === "suspended") actx.resume();
    const src = actx.createMediaElementSource(audio);
    const an = actx.createAnalyser();
    an.fftSize = 512;
    src.connect(an); an.connect(actx.destination);
    const buf = new Uint8Array(an.fftSize);
    let smooth = 0;
    const tick = () => {
      if (gen !== generation || current !== audio) { emitLevel(0); return; }
      an.getByteTimeDomainData(buf);
      let sum = 0;
      for (let k = 0; k < buf.length; k++) { const d = (buf[k] - 128) / 128; sum += d * d; }
      const rms = Math.sqrt(sum / buf.length);
      // فتح سريع وإغلاق أبطأ شوي: إيقاع شفايف طبيعي، والصمت يغلق الفم
      const target = Math.min(1, rms * 4.2);
      smooth += (target - smooth) * (target > smooth ? 0.55 : 0.28);
      emitLevel(smooth < 0.04 ? 0 : smooth);
      levelRaf = requestAnimationFrame(tick);
    };
    tick();
  } catch { emitLevel(0.6); /* بدون محلل: حركة ثابتة خفيفة أثناء الكلام */ }
}

export function stopSpeaking() {
  generation++;
  cancelAnimationFrame(levelRaf);
  emitLevel(0);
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
  const finish = () => { if (gen === generation) { current = null; cancelAnimationFrame(levelRaf); emitLevel(0); onEnd?.(); } };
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
    watchLevel(audio, gen);
    audio.play().catch(advance);
  };
  onStart?.();
  playNext();
  return true;
}
