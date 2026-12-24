// صوت المساعد — تسجيلات بصوت رجالي سعودي واحد (Hamed، طبقة ‎-10Hz‎ قرب صوت أصيل) تنطق الرد كاملًا.
// الرد الثابت جمل مسجلة، والديناميكي سلسلة مقاطع مركّبة؛ تُحمّل عند الضغط فقط.
// تحسينات: تخزين المقاطع (إعادة فورية)، تحميل مسبق للمقاطع التالية حسب سرعة
// الاتصال، وضاغط مستوى يوحّد علوّ المقاطع المركّبة فلا يقفز الصوت بينها.

let current = null;
let generation = 0;
let actx = null;
let levelRaf = 0;
let lastLevel = -1;

// ذاكرة مقاطع محدودة: الرد المتكرر أو إعادة الاستماع تبدأ فورًا بلا شبكة
const cache = new Map();
const CACHE_MAX = 48;
function audioFor(id) {
  let a = cache.get(id);
  if (a) { cache.delete(id); cache.set(id, a); return a; }
  a = new Audio(`/audio/assistant/${id}.mp3`);
  a.preload = "auto";
  cache.set(id, a);
  if (cache.size > CACHE_MAX) {
    for (const [k, v] of cache) {
      if (v !== current && v.paused) { cache.delete(k); break; }
    }
  }
  return a;
}

// كم مقطعًا نحمّل قدّام؟ على اتصال بطيء أو توفير بيانات: واحد بس
const preloadAhead = () => {
  try {
    const c = navigator.connection;
    if (c?.saveData || /2g/.test(c?.effectiveType || "")) return 1;
    if (c?.effectiveType === "3g") return 2;
  } catch { /* لا معلومة اتصال */ }
  return 3;
};

// تسخين مقاطع بدون تشغيل (لأي استدعاء مستقبلي من الصفحة عند اللمس/المرور)
export function preloadVoice(ids) {
  for (const id of (ids || []).filter(Boolean).slice(0, 6)) {
    const a = audioFor(id);
    if (a.readyState === 0) { try { a.load(); } catch { /* تجاهل */ } }
  }
}

// مستوى الصوت لحظيًا (0..1) عشان شفايف الوجه تتحرك بإيقاع الكلام نفسه
// وتسكت عند الوقفات. يُبث كحدث نافذة خفيف، والمشهد وحده يستمع له.
const emitLevel = (v) => {
  if (v !== 0 && Math.abs(v - lastLevel) < 0.03) return;
  lastLevel = v;
  try { window.dispatchEvent(new CustomEvent("takween-voice-level", { detail: v })); } catch { /* لا مشهد */ }
};

// سلسلة صوت واحدة لكل عنصر (createMediaElementSource مرة وحدة بالعمر):
// مصدر ← محلل مستوى ← ضاغط يوحّد العلوّ ← مخرج
const graphs = new WeakMap();
function graphFor(audio) {
  let g = graphs.get(audio);
  if (g) return g;
  actx = actx || new (window.AudioContext || window.webkitAudioContext)();
  const src = actx.createMediaElementSource(audio);
  const an = actx.createAnalyser();
  an.fftSize = 512;
  const comp = actx.createDynamicsCompressor();
  comp.threshold.value = -20;
  comp.knee.value = 24;
  comp.ratio.value = 4;
  comp.attack.value = 0.003;
  comp.release.value = 0.25;
  const gain = actx.createGain();
  gain.gain.value = 1.12; // تعويض خفيف بعد الضغط: صوت أوضح بلا تشويش
  src.connect(an); an.connect(comp); comp.connect(gain); gain.connect(actx.destination);
  g = { an };
  graphs.set(audio, g);
  return g;
}

function watchLevel(audio, gen) {
  cancelAnimationFrame(levelRaf);
  try {
    const { an } = graphFor(audio);
    if (actx.state === "suspended") actx.resume();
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

// تشغيل سلسلة مقاطع متتابعة بسلاسة: تحميل المقاطع التالية أثناء الحالي،
// إيقاف واحد يوقف السلسلة كلها، وonStart/onEnd مرة وحدة للسلسلة كاملة.
export function speakSeq(ids, { onStart, onEnd } = {}) {
  const list = (ids || []).filter(Boolean);
  if (!list.length) { onEnd?.(); return false; }
  stopSpeaking();
  const gen = generation;
  const ahead = preloadAhead();
  let i = 0;
  const finish = () => { if (gen === generation) { current = null; cancelAnimationFrame(levelRaf); emitLevel(0); onEnd?.(); } };
  const warm = (from) => {
    for (let j = from; j < Math.min(list.length, from + ahead); j++) {
      const a = audioFor(list[j]);
      if (a.readyState === 0) { try { a.load(); } catch { /* تجاهل */ } }
    }
  };
  const playNext = () => {
    if (gen !== generation) return;
    if (i >= list.length) return finish();
    const audio = audioFor(list[i]);
    current = audio;
    warm(i + 1); // المقاطع الجاية تتحمل أثناء نطق الحالي
    if (audio.ended || (audio.paused && audio.currentTime > 0 && audio.duration && audio.currentTime >= audio.duration - 0.05)) {
      try { audio.currentTime = 0; } catch { /* تجاهل */ }
    }
    const advance = () => {
      if (gen !== generation || current !== audio) return;
      i++;
      if (i >= list.length) return finish();
      setTimeout(playNext, 45); // فاصل طبيعي قصير بين المقاطع
    };
    audio.onended = advance;
    audio.onerror = advance; // مقطع تالف لا يوقف بقية الرد
    watchLevel(audio, gen);
    audio.play().catch((err) => {
      // منع تشغيل تلقائي: نوقف السلسلة بهدوء بدل حرق كل المقاطع دفعة وحدة
      if (err?.name === "NotAllowedError") return finish();
      advance();
    });
  };
  onStart?.();
  playNext();
  return true;
}
