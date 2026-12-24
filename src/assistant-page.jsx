import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, Coffee, Croissant, Download, Flower2, MessageCircle, Pause, Pencil, RefreshCw, RotateCcw, Send, Shirt, ShoppingBasket, Sparkles, Store, UtensilsCrossed, Volume2 } from "lucide-react";
import { brain, CATS } from "./assistant-brain.js";
import { drawPreview } from "./preview-image.js";
import { speakSeq, stopSpeaking, hasVoice, preloadVoice } from "./voice.js";
import { seqForText } from "./voice-map.js";
import { saveLead, trackEvent, demoSlugOf } from "./lib/shared-db.js";
import "./assistant-page.css";

// صفحة مساعد تكوين المستقلة v3 — فهم وتفاعل أكبر + صورة معاينة محلية.

// صفحة مساعد تكوين المستقلة — نفس عقل assistant-brain.js، تجربة 3D خفيفة.
const HELLO = { from: "bot", voice: "hello", voiceSeq: null, text: "هلا فيك بتكوين 👑 أنا أصيل، مساعدك الذكي، اسألني أي شي عن الموقع والفكرة والباقات والدفع والفروع، أو قل لي نشاطك وأدلّك على النموذج المناسب.",
  chips: ["وش فكرة تكوين؟", "كم السعر تقريبًا؟"], quick: { type: "cat", options: CATS.map((c) => c.id) } };
HELLO.voiceSeq = seqForText(HELLO.text);

// نقاط ضوئية ثابتة المواضع (بدون عشوائية حتى لا تتغير بين الرسمات)
const PARTICLES = [
  [8, 22, 0], [16, 68, 1.2], [24, 38, .6], [33, 82, 1.8], [42, 14, .3],
  [55, 78, 1.5], [63, 26, .9], [71, 60, .2], [79, 18, 1.1], [86, 74, .7],
  [92, 42, 1.6], [48, 48, 2.1], [12, 88, .4], [90, 90, 1.9],
];

// «نبض تكوين»: منصة رئيسية بالمنتصف وستة فروع مربوطة، نقاط طلبات تسافر وعدّادات تنبض.
const NODES = [
  { x: 19, y: 14 }, { x: 81, y: 14 }, { x: 15.5, y: 44 },
  { x: 84.5, y: 44 }, { x: 19, y: 76 }, { x: 81, y: 76 },
];
const NODE_ICONS = { "مطعم": UtensilsCrossed, "كافيه": Coffee, "مخبز": Croissant, "ملابس": Shirt, "بقالة": ShoppingBasket, "ورود": Flower2 };

// أشكال الشفايف حسب الحرف (من كود Claude، معدّلة لوجهنا الواقعي):
// ب/م تنغلق، و تستدير وتضيق، ا/ع تفتح، ي تتسع — تُركّب فوق مستوى الصوت الحقيقي.
// v14: طبقات شفايف حقيقية لكل عائلة حرف: مستديرة (و)، أسنان على شفة (ف)،
// واسعة (ي/س)، مغلقة (ب/م)، مفتوحة (ا/ع) — تُخلط بسلاسة مع استباق الحرف التالي.
const shapeFor = (ch) =>
  "بم".includes(ch)     ? { w: 0.92, o: 0.03, v: "press" } :
  "ف".includes(ch)      ? { w: 0.98, o: 0.16, v: "teeth" } :
  "وؤ".includes(ch)     ? { w: 0.62, o: 0.55, v: "round" } :
  "اأآإعحغه".includes(ch) ? { w: 1.0, o: 0.95, v: "open" } :
  "يىئسشزص".includes(ch) ? { w: 1.2, o: 0.34, v: "wide" } :
  " ،.؟?!".includes(ch) ? { w: 1.0,  o: 0.05, v: "rest" } :
                          { w: 1.0,  o: 0.52, v: "half" };
const lerp = (a, b, k) => a + (b - a) * k;
const ORDER_SEQ = [0, 3, 1, 4, 2, 5, 3, 0, 5, 2, 1, 4];

// v13: قراءة مشاعر العميل من كلامه لتتفاعل بوجهها قبل ردها
const moodOf = (t) =>
  /مع السلامه|مع السلامة|الى اللقاء|إلى اللقاء|وداع|باي|خلاص شكرا|شكرا خلاص|نشوفك/.test(t) ? "farewell" :
  /واو|معقول|صدق|جد|كيف يعني|وشلون|مستحيل|عجيب|غريب|\?\?|؟؟/.test(t) ? "surprise" :
  /غالي|مشكله|مشكلة|زعلان|تعبان|صعب|ما اقدر|ماقدر|خايف|قلق/.test(t) ? "care" :
  /شكر|مشكور|حلو|ممتاز|رائع|جميل|احسنت|أحسنت|يعطيك العافيه|يعطيك العافية|تسلم|اعتمد|تمام|👑|❤|😍|🔥/.test(t) ? "joy" :
  /سعر|باقه|باقة|دفع|مده|مدة|تفاصيل|عقد|ضمان|فروع|طلبات/.test(t) ? "focus" : null;

function Scene({ state, selected, onPick, speakingText, mood }) {
  const ref = useRef(null);
  const raf = useRef(0);
  const pos = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const faceRef = useRef(null);
  const videoRef = useRef(null);
  const [videoOk, setVideoOk] = useState(false);
  // فيديو Flow: يتحرك فقط أثناء كلام المساعد؛ عند الصمت يقف وتظهر الصورة الهادئة برمش خفيف
  const speakingNowFace = state === "speaking";
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (speakingNowFace) {
      v.playbackRate = 1.12;
      const p = v.play();
      if (p?.catch) p.catch(() => {});
    } else {
      // انتقال ناعم: تتلاشى الطبقة بالCSS ثم يوقف الفيديو حتى لا تتحرك شفايفه وهو ساكت
      const t = setTimeout(() => { try { v.pause(); } catch {} }, 480);
      return () => clearTimeout(t);
    }
  }, [speakingNowFace, videoOk]);
  const dotRef = useRef(null);
  const trailRef = useRef(null);
  const capTimer = useRef(0);
  const [counts, setCounts] = useState([12, 9, 7, 11, 8, 6]);
  const [pulse, setPulse] = useState(-1);   // فرع وصل طلبه توًا: عدّاد + ابتسامة
  const [active, setActive] = useState(-1); // فرع طلبه مسافر الآن: خط مضيء
  const [caption, setCaption] = useState(null);
  const [reduced] = useState(() => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches);
  // محرك المشهد كله بحلقة واحدة (منطق Claude): صف طلبات متتالية، رمش، نظر، شفايف
  const eng = useRef({ queue: [], order: null, nextIn: 900, seq: 0, happy: 0,
    blinkIn: 1600, blinkT: -1, lid: 0, gx: 0, gy: 0, brow: 0, level: 0, mouthW: 1, speechAt: 0,
    smile: 0, mouthSm: 0, nodAt: -1e9, wander: { x: 0, y: 0, next: 2200 }, trail: { x: 50, y: 45 },
    // v12: فيزياء رأس بنابض، نظر يتبع العميل، تحية باللمس، إيقاع كلام، وضعية حية
    hx: 0, hy: 0, hvx: 0, hvy: 0, pointer: { x: 0, y: 0, at: -1e9 }, greet: 0,
    beat: 0, prevMouth: 0, posture: 0, postureT: 0, postureNext: 7000,
    listenNodIn: 2400, blinkDepth: 1, tiltSm: 0, leanSm: 0,
    // v13: مشاعر ملساء + نظرة خاطفة لاختيار العميل
    moodType: null, moodUntil: 0, joy: 0, surprise: 0, focus: 0, farewell: 0, care: 0,
    glance: { x: 0, y: 0, until: 0 },
    // v14: أوزان طبقات الشفايف ملساء
    vRound: 0, vTeeth: 0, vWide: 0, jaw: 0 });
  const stateRef = useRef(state); stateRef.current = state;
  const textRef = useRef(""); 

  useEffect(() => { // نص الكلام الحالي لأشكال الشفايف
    textRef.current = speakingText || "";
    eng.current.speechAt = performance.now();
  }, [speakingText]);

  useEffect(() => { // مستوى الصوت الحقيقي
    const onLevel = (e) => { eng.current.level = Math.max(0, Math.min(1, e.detail || 0)); };
    window.addEventListener("takween-voice-level", onLevel);
    return () => window.removeEventListener("takween-voice-level", onLevel);
  }, []);

  const enqueue = (i) => { if (i >= 0 && i < 6 && eng.current.queue.length < 8) eng.current.queue.push(i); };

  // v13: شعور جديد يصلها فتتفاعل فورًا: دهشة توسّع عينها، فرح يومئ، وداع يلوّح بميلان
  useEffect(() => {
    if (!mood?.type) return;
    const s = eng.current, now = performance.now();
    s.moodType = mood.type;
    s.moodUntil = now + (mood.type === "farewell" ? 3400 : mood.type === "focus" ? 4200 : 2600);
    if (mood.type === "joy") { s.nodAt = now; s.happy = Math.max(s.happy, 1500); }
    if (mood.type === "surprise") { s.blinkIn = Math.max(s.blinkIn, 900); s.blinkDepth = 0.6; }
    if (mood.type === "farewell") { s.nodAt = now + 500; s.happy = Math.max(s.happy, 2200); }
    if (mood.type === "care") { s.nodAt = now + 350; }
  }, [mood]);

  useEffect(() => {
    if (reduced) return;
    const s = eng.current;
    let rafId = 0, last = 0, seen = true;
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; });
    if (ref.current) io.observe(ref.current);
    // معاينة/اختبار: ?face-demo=1 يشغّل كلامًا تجريبيًا بأشكال الحروف
    const demo = new URLSearchParams(location.search).has("face-demo");
    if (demo && !textRef.current) { textRef.current = "هلا فيك بتكوين، كل فرع مربوط وكل طلب محسوب، وأنا أتابع طلبات فروعك لحظة بلحظة"; s.speechAt = performance.now(); }
    // معاينة v13: تدوير المشاعر لعرضها بالمقطع
    const demoMoods = ["surprise", "joy", "focus", "care", "farewell"];
    let demoMoodAt = 0, demoMoodI = 0;

    const arrive = (i) => {
      setCounts((c) => c.map((v, j) => (j === i ? v + 1 : v)));
      setPulse(i); setActive(-1); s.happy = 1700; s.nextIn = 1800; s.nodAt = performance.now();
      s.blinkIn = Math.min(s.blinkIn, 420);
      setCaption(`وصل طلب من ${CATS[i].id}… وانحسب ✓`);
      clearTimeout(capTimer.current);
      capTimer.current = setTimeout(() => { setPulse(-1); setCaption(null); }, 1700);
    };

    const frame = (now) => {
      rafId = requestAnimationFrame(frame);
      const dt = Math.min(now - (last || now), 50); last = now;
      if (!seen || document.hidden) return;
      const el = faceRef.current, dot = dotRef.current;
      if (!el) return;
      const busy = stateRef.current === "speaking" || stateRef.current === "thinking";

      const st = stateRef.current;
      const speakingNow = st === "speaking" || demo;

      // v13: تنعيم المشاعر نحو هدفها، وانطفاؤها بهدوء بعد مدتها
      if (demo && now > demoMoodAt) {
        demoMoodAt = now + 2400;
        s.moodType = demoMoods[demoMoodI++ % demoMoods.length];
        s.moodUntil = now + 2100;
        if (s.moodType === "joy" || s.moodType === "farewell") s.nodAt = now + 250;
        if (s.moodType === "surprise") s.blinkIn = Math.max(s.blinkIn, 850);
      }
      const moodOn = now < s.moodUntil ? s.moodType : null;
      const mK = 1 - Math.exp(-dt / 240);
      s.joy = lerp(s.joy, moodOn === "joy" ? 1 : 0, mK);
      s.surprise = lerp(s.surprise, moodOn === "surprise" ? 1 : 0, 1 - Math.exp(-dt / 130));
      s.focus = lerp(s.focus, moodOn === "focus" ? 1 : 0, mK);
      s.farewell = lerp(s.farewell, moodOn === "farewell" ? 1 : 0, mK);
      s.care = lerp(s.care, moodOn === "care" ? 1 : 0, mK);

      // طلبات متتالية بصفّ: واحد يسافر، يصل فيُحسب وتبتسم، ثم التالي
      if (!s.order && !s.queue.length && !busy && (s.nextIn -= dt) < 0)
        s.queue.push(ORDER_SEQ[s.seq++ % ORDER_SEQ.length]);
      if (!s.order && s.queue.length) { s.order = { i: s.queue.shift(), p: 0 }; setActive(s.order.i); }
      let tx = null, ty = 0, browT = 0;
      if (s.order) {
        const o = s.order, n = NODES[o.i];
        o.p += dt / (s.queue.length ? 780 : 1550); // يسرّع إذا تراكمت الطلبات
        const k = Math.min(o.p, 1), q = k * k * (3 - 2 * k); // انطلاق ووصول ناعمان
        const cx = (50 + n.x) / 2, cy = (45 + n.y) / 2 - 4, u = 1 - q;
        const x = u * u * n.x + 2 * u * q * cx + q * q * 50;
        const y = u * u * n.y + 2 * u * q * cy + q * q * 45;
        if (dot) {
          dot.setAttribute("transform", `translate(${x * 6} ${y * 3.4})`);
          dot.style.opacity = k < 0.06 ? k / 0.06 : k > 0.88 ? Math.max(0, (1 - k) / 0.12) : 1;
        }
        // ذيل ضوئي يلحق الطلب بتأخير خفيف
        const trK = 1 - Math.exp(-dt / 95);
        s.trail.x = lerp(s.trail.x, x, trK); s.trail.y = lerp(s.trail.y, y, trK);
        if (trailRef.current) {
          trailRef.current.setAttribute("transform", `translate(${s.trail.x * 6} ${s.trail.y * 3.4})`);
          trailRef.current.style.opacity = dot ? Number(dot.style.opacity || 0) * 0.5 : 0;
        }
        tx = Math.max(-1, Math.min(1, (x - 50) / 26));
        ty = Math.max(-1, Math.min(1, (y - 45) / 22));
        browT = Math.pow(Math.max(0, Math.min(1, (k - 0.42) / 0.34)), 2);
        if (o.p >= 1) { const i = o.i; s.order = null; if (dot) dot.style.opacity = 0;
          if (trailRef.current) trailRef.current.style.opacity = 0; arrive(i); }
      }

      // النظر حسب الحالة: طلب مسافر، أو تفكير للأعلى، أو إصغاء للزائر، أو تجوّل حيّ
      const pointerFresh = now - s.pointer.at < 2800;
      if (tx === null) {
        if (now < s.glance.until) { tx = s.glance.x; ty = s.glance.y; } // تنظر لاختيار العميل لحظة
        else if (s.focus > 0.45) { tx = 0; ty = 0.16; } // تركيز: نظر ثابت للعميل
        else if (s.farewell > 0.45 || s.care > 0.45) { tx = 0; ty = 0.05; }
        else if (st === "thinking") { tx = -0.55; ty = -0.52; }
        else if (pointerFresh && !speakingNow) { tx = s.pointer.x * 0.9; ty = s.pointer.y * 0.75; } // تنظر ليد العميل/مؤشره
        else if (st === "listening") { tx = 0; ty = 0.1; }
        else if (st === "celebrate" || st === "present") { tx = 0; ty = -0.06; }
        else {
          if ((s.wander.next -= dt) < 0) {
            s.wander.next = 2400 + Math.random() * 2600;
            const c = Math.random() < 0.38;
            s.wander.x = c ? 0 : (Math.random() * 2 - 1) * (speakingNow ? 0.34 : 0.72);
            s.wander.y = c ? 0.02 : (Math.random() * 2 - 1) * 0.4;
            // قفزة نظر طبيعية تصاحبها رمشة أحيانًا، مثل الإنسان
            if (Math.abs(s.wander.x - s.gx) > 0.45 && Math.random() < 0.55)
              s.blinkIn = Math.min(s.blinkIn, 60);
          }
          tx = s.wander.x; ty = s.wander.y;
        }
      }
      // عين سريعة (قفزة) ورأس يلحقها بنابض ناعم بتجاوز خفيف — لا انزلاق آلي
      const eyeK = 1 - Math.exp(-dt / 62);
      s.gx = lerp(s.gx, tx, eyeK); s.gy = lerp(s.gy, ty, eyeK);
      const stiff = 0.00034, damp = Math.exp(-dt / 245);
      s.hvx = (s.hvx + (s.gx - s.hx) * stiff * dt) * damp;
      s.hvy = (s.hvy + (s.gy - s.hy) * stiff * dt) * damp;
      s.hx += s.hvx * dt; s.hy += s.hvy * dt;
      s.greet = Math.max(0, s.greet - dt);
      s.happy = Math.max(0, s.happy - dt);

      // حواجب حقيقية: ترتفع والطلب جاي، ومع التفكير والإصغاء والاحتفال
      browT = Math.max(browT, s.happy ? 0.55 : 0, s.greet ? 0.9 : 0,
        s.surprise, s.joy * 0.6, s.focus * 0.3, s.care * 0.45, s.farewell * 0.5,
        st === "thinking" ? 0.42 : st === "listening" ? 0.34 :
        st === "celebrate" ? 0.85 : st === "present" ? 0.5 : 0);
      s.brow = lerp(s.brow, browT, 1 - Math.exp(-dt / 170));

      // الشفايف v14: قوة الصوت تفتح، وعائلة الحرف تختار طبقة الشفايف الحقيقية،
      // مع استباق (coarticulation): شكلها يبدأ يميل للحرف التالي قبل نطقه كالبشر.
      let mouth = s.level, wT = 1, vT = { round: 0, teeth: 0, wide: 0 };
      const text = textRef.current;
      if (text && speakingNow) {
        const idx = Math.floor((now - s.speechAt) / 84);
        const ch = text[idx % text.length], nx = text[(idx + 1) % text.length];
        const sh = shapeFor(ch || " "), sn = shapeFor(nx || " ");
        wT = sh.w * 0.72 + sn.w * 0.28;
        mouth = Math.max(s.level * (0.35 + sh.o * 0.75), demo ? sh.o * 0.85 : 0);
        if (sh.v === "rest") mouth *= 0.22; // وقفة بين الكلمات
        const amp = Math.min(1, 0.35 + mouth * 1.15); // الطبقة تظهر بقوة الكلام
        for (const k of ["round", "teeth", "wide"])
          vT[k] = ((sh.v === k ? 0.78 : 0) + (sn.v === k ? 0.34 : 0)) * amp;
      } else mouth = 0;
      const mTau = mouth > s.mouthSm ? 36 : 108; // فتح سريع وإغلاق أهدأ، بدون رجفة
      s.mouthSm = lerp(s.mouthSm, Math.min(1, mouth), 1 - Math.exp(-dt / mTau));
      s.mouthW = lerp(s.mouthW, wT, 1 - Math.exp(-dt / 48));
      const vK = 1 - Math.exp(-dt / 58); // خلط طبقات الشفايف بلا قفزات
      s.vRound = lerp(s.vRound, Math.min(1, vT.round), vK);
      s.vTeeth = lerp(s.vTeeth, Math.min(1, vT.teeth), vK);
      s.vWide = lerp(s.vWide, Math.min(1, vT.wide), vK);
      const vMax = Math.max(s.vRound, s.vTeeth, s.vWide);
      // فكّ ينزل مع الفتحة الكبيرة، ويهدأ أسرع من الشفايف
      s.jaw = lerp(s.jaw, s.mouthSm, 1 - Math.exp(-dt / 70));
      // دهشة بلا كلام: فم صغير مستدير لحظة؛ والطبقات الخاصة تخفف العامة
      const half = Math.min(1, s.mouthSm * 2.1 + (!speakingNow ? s.surprise * 0.5 : 0)) * (1 - vMax * 0.82);
      const talk = Math.max(0, Math.min(1, (s.mouthSm - 0.3) / 0.58)) * (1 - vMax * 0.85);

      // ابتسامة حقيقية: وصول طلب واحتفال وعرض، وخفيفة بين جمل الكلام
      const smileT = s.greet ? 1 : s.happy ? 1 : s.joy > 0.4 ? 1 : s.farewell > 0.4 ? 0.92 :
        s.care > 0.4 ? 0.62 : s.surprise > 0.4 ? 0.18 : s.focus > 0.4 ? 0.34 :
        st === "celebrate" ? 1 : st === "present" ? 0.85 :
        speakingNow ? (s.mouthSm < 0.16 ? 0.42 : 0.1) :
        st === "listening" ? 0.5 : st === "thinking" ? 0.12 : 0.3;
      s.smile = lerp(s.smile, smileT, 1 - Math.exp(-dt / (smileT > s.smile ? 190 : 340)));

      // رمش طبيعي غير متماثل: إغلاق سريع وفتح أهدأ، ورمشة مزدوجة أحيانًا
      s.blinkIn -= dt;
      let lid = 0;
      if (s.blinkT < 0 && s.blinkIn <= 0) { s.blinkT = 0; s.blinkDepth = Math.random() < 0.16 ? 0.82 : 1; }
      if (s.blinkT >= 0) {
        s.blinkT += dt;
        const t = s.blinkT;
        lid = (t < 92 ? (t / 92) ** 1.35 : Math.max(0, 1 - (t - 92) / 152)) * s.blinkDepth;
        if (t >= 244) { s.blinkT = -1;
          s.blinkIn = Math.random() < 0.18 ? 300 : 2300 + Math.random() * 2800; }
      }
      // دهشة/تركيز: عين مفتوحة أكثر؛ فرح/وداع: عين تبتسم
      s.lid = lerp(s.lid, Math.max(lid * (1 - s.surprise * 0.55 - s.focus * 0.3),
        s.smile * 0.14 + s.joy * 0.1 + s.farewell * 0.08), 1 - Math.exp(-dt / 30));

      // إيقاع الكلام: إيماءة رأس صغيرة على المقاطع القوية، وإيماء إصغاء دوري
      if (speakingNow && s.prevMouth < 0.52 && s.mouthSm >= 0.52) s.beat = 1;
      s.prevMouth = s.mouthSm;
      s.beat *= Math.exp(-dt / 190);
      if (st === "listening" && (s.listenNodIn -= dt) < 0) {
        s.listenNodIn = 2600 + Math.random() * 1800;
        if (now - s.nodAt > 1200) s.nodAt = now;
      }
      // وضعية حية: نقلة وزن خفيفة كل بضع ثوانٍ، وميلان رأس حسب الحالة
      if ((s.postureNext -= dt) < 0) {
        s.postureNext = 8000 + Math.random() * 6000;
        s.postureT = (Math.random() * 2 - 1) * 0.55;
      }
      s.posture = lerp(s.posture, s.postureT, 1 - Math.exp(-dt / 1400));
      const tiltT = s.farewell > 0.3 ? 2.6 + Math.sin(now / 300) * 1.5 * s.farewell : // تلويح وداع بالميلان
        s.care > 0.3 ? 3.1 : s.surprise > 0.3 ? -1.2 : s.focus > 0.3 ? 0.7 :
        st === "listening" ? 2.1 : st === "thinking" ? -2.7 :
        st === "celebrate" ? Math.sin(now / 260) * 1.6 : s.greet ? 1.8 : s.posture * 1.5;
      s.tiltSm = lerp(s.tiltSm, tiltT, 1 - Math.exp(-dt / 320));
      // اقتراب خفيف: إصغاء وتحية واحتفال تقرّبها من العميل؛ دهشة ترجعها قليلًا
      const leanT = s.surprise > 0.3 ? -0.42 : s.focus > 0.3 ? 0.66 : s.care > 0.3 ? 0.58 :
        s.joy > 0.3 ? 0.7 : s.farewell > 0.3 ? 0.4 :
        s.greet ? 1 : st === "listening" ? 0.72 : st === "celebrate" ? 0.85 :
        speakingNow ? 0.34 : st === "thinking" ? -0.3 : 0;
      s.leanSm = lerp(s.leanSm, leanT, 1 - Math.exp(-dt / 380));

      // تنفس غير منتظم كالبشر وإيماءة وصول وتمايل رأس بطيء
      const breath = Math.sin(now / 690) * 0.78 + Math.sin(now / 1730 + 1.3) * 0.22;
      const sway = Math.sin(now / 5300) * 0.75 + Math.sin(now / 9100) * 0.4;
      const nodAge = now - s.nodAt;
      const nod = (nodAge < 900 ? Math.sin(nodAge / 95) * Math.exp(-nodAge / 300) : 0)
        + (speakingNow ? s.mouthSm * 0.3 + s.beat * 0.42 : 0);

      const root = ref.current;
      root.style.setProperty("--gx", s.gx.toFixed(3));
      root.style.setProperty("--gy", s.gy.toFixed(3));
      root.style.setProperty("--brow", s.brow.toFixed(3));
      root.style.setProperty("--lid", s.lid.toFixed(3));
      root.style.setProperty("--mouth", s.mouthSm.toFixed(3));
      root.style.setProperty("--mouthw", s.mouthW.toFixed(3));
      root.style.setProperty("--half", half.toFixed(3));
      root.style.setProperty("--talk", talk.toFixed(3));
      root.style.setProperty("--smile", s.smile.toFixed(3));
      root.style.setProperty("--breath", breath.toFixed(3));
      root.style.setProperty("--sway", sway.toFixed(3));
      root.style.setProperty("--nod", nod.toFixed(3));
      root.style.setProperty("--hx", s.hx.toFixed(3));
      root.style.setProperty("--hy", s.hy.toFixed(3));
      root.style.setProperty("--tilt", s.tiltSm.toFixed(3));
      root.style.setProperty("--lean", s.leanSm.toFixed(3));
      root.style.setProperty("--beat", s.beat.toFixed(3));
      root.style.setProperty("--yaw", (1 - Math.abs(s.hx) * 0.032).toFixed(4));
      root.style.setProperty("--joy", s.joy.toFixed(3));
      root.style.setProperty("--surprise", s.surprise.toFixed(3));
      root.style.setProperty("--focus", s.focus.toFixed(3));
      root.style.setProperty("--farewell", s.farewell.toFixed(3));
      root.style.setProperty("--care", s.care.toFixed(3));
      root.style.setProperty("--vround", s.vRound.toFixed(3));
      root.style.setProperty("--vteeth", s.vTeeth.toFixed(3));
      root.style.setProperty("--vwide", s.vWide.toFixed(3));
      root.style.setProperty("--jaw", s.jaw.toFixed(3));
    };
    rafId = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(rafId); io.disconnect(); clearTimeout(capTimer.current); };
  }, [reduced]);

  const loop = () => {
    const el = ref.current, p = pos.current;
    if (!el) return;
    p.x += (p.tx - p.x) * .085;
    p.y += (p.ty - p.y) * .085;
    el.style.setProperty("--ry", `${(p.x * 10).toFixed(2)}deg`);
    el.style.setProperty("--rx", `${(-p.y * 8).toFixed(2)}deg`);
    el.style.setProperty("--mx", p.x.toFixed(3));
    el.style.setProperty("--my", p.y.toFixed(3));
    if (Math.abs(p.tx - p.x) > .001 || Math.abs(p.ty - p.y) > .001) raf.current = requestAnimationFrame(loop);
    else raf.current = 0;
  };
  const kick = () => { if (!raf.current) raf.current = requestAnimationFrame(loop); };
  const tilt = (e) => {
    const el = ref.current;
    if (!el || reduced) return;
    const r = el.getBoundingClientRect();
    pos.current.tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - .5) * 2));
    pos.current.ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - .5) * 2));
    eng.current.pointer = { x: pos.current.tx, y: pos.current.ty, at: performance.now() };
    kick();
  };
  const untilt = () => { pos.current.tx = 0; pos.current.ty = 0; kick(); };
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  return (
    <div className={`ap-scene ap-pulse-scene is-${state}`} ref={ref}
      onPointerMove={tilt} onPointerLeave={untilt}>
      <div className="ap-glow" aria-hidden="true" />
      {!reduced && PARTICLES.map(([x, y, d], i) => (
        <span key={i} className="ap-particle" aria-hidden="true"
          style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${-d}s` }} />
      ))}
      <div className="ap-stage">
        <svg className="ap-net" viewBox="0 0 600 340" preserveAspectRatio="none" aria-hidden="true">
          {NODES.map((n, i) => {
            const x = n.x * 6, y = n.y * 3.4;
            const mx = (300 + x) / 2, my = (153 + y) / 2 - 14;
            const d = `M${x} ${y} Q${mx} ${my} 300 153`;
            return <path key={i} d={d}
              className={`ap-link${active === i || pulse === i ? " hot" : ""}${selected === CATS[i]?.id ? " sel" : ""}`} />;
          })}
          <circle cx="300" cy="153" r="86" className="ap-net-ring" />
          <circle cx="300" cy="153" r="128" className="ap-net-ring faint" />
          {!reduced && (
            <g ref={trailRef} className="ap-order-trail" style={{ opacity: 0 }}>
              <circle r="8" className="ap-order-halo" /><circle r="2.8" />
            </g>
          )}
          {!reduced && (
            <g ref={dotRef} className="ap-order-dot" style={{ opacity: 0 }}>
              <circle r="11" className="ap-order-halo" /><circle r="4.6" />
            </g>
          )}
        </svg>

        <div className={`ap-face${pulse >= 0 ? " smiling" : ""}${videoOk && speakingNowFace ? " has-video" : ""}`} ref={faceRef}
          role="button" tabIndex={-1} aria-label="حيّ أصيل | تكوين"
          onPointerDown={() => { const s = eng.current, now = performance.now();
            s.greet = 1500; s.nodAt = now; s.blinkIn = Math.min(s.blinkIn, 240);
            s.pointer = { x: 0, y: 0.05, at: now }; navigator.vibrate?.(10); }}>
          <span className="ap-face-aura" /><span className="ap-face-halo" /><span className="ap-face-halo h2" />
          <span className="ap-core-pulse" /><span className="ap-core-pulse p2" />
          <img className="ap-face-img" src="/assistant-face/face8-base.webp" alt="" fetchPriority="high" decoding="sync" />
          <video ref={(v) => { videoRef.current = v; if (v) { v.muted = true; v.defaultMuted = true; } }}
            className={`ap-face-video${videoOk && speakingNowFace ? " on" : ""}`}
            poster="/assistant-face/face8-base.webp"
            muted loop playsInline preload="auto" aria-hidden="true"
            onLoadedData={(e) => { setVideoOk(true); if (!speakingNowFace) e.currentTarget.pause(); }} onPlaying={() => setVideoOk(true)}
            onError={() => setVideoOk(false)}>
            <source src="/videos/aseel-flow.webm" type="video/webm" />
            <source src="/videos/aseel-flow.mp4" type="video/mp4" />
          </video>
          <img className="ap-face-layer ap-layer-smile-eyes" src="/assistant-face/face8-smile.webp" alt="" decoding="async" />
          <img className="ap-face-layer ap-layer-brow" src="/assistant-face/face8-brow.webp" alt="" decoding="async" />
          <img className="ap-face-layer ap-layer-blink" src="/assistant-face/face8-blink.webp" alt="" decoding="async" />
          <img className="ap-face-layer ap-layer-smile" src="/assistant-face/face8-smile.webp" alt="" decoding="async" />
          <img className="ap-face-layer ap-layer-half" src="/assistant-face/face8-half.webp" alt="" decoding="async" />
          <img className="ap-face-layer ap-layer-talk" src="/assistant-face/face8-talk.webp" alt="" decoding="async" />
          <img className="ap-face-layer ap-layer-wide" src="/assistant-face/face8-wide.webp" alt="" decoding="async" />
          <img className="ap-face-layer ap-layer-teeth" src="/assistant-face/face8-teeth.webp" alt="" decoding="async" />
          <img className="ap-face-layer ap-layer-round" src="/assistant-face/face8-round.webp" alt="" decoding="async" />
          <span className="ap-face-sheen" aria-hidden="true" />
          <span className="ap-face-glass" />
          {pulse >= 0 && !reduced && (
            <span key={counts.reduce((a, b) => a + b, 0)} className="ap-burst">
              {Array.from({ length: 10 }, (_, i) => <i key={i} style={{ "--a": `${i * 36}deg` }} />)}
            </span>
          )}
          <span className="ap-face-badge"><span className="ap-columns"><i /><i /><i /></span> أصيل | تكوين</span>
        </div>
        <span className="ap-eq" aria-hidden="true"><i /><i /><i /><i /><i /></span>

        {CATS.map((c, i) => {
          const Icon = NODE_ICONS[c.id] || Store;
          const n = NODES[i];
          return (
            <button key={c.id} type="button"
              className={`ap-node ap-node-${i + 1}${selected === c.id ? " sel" : ""}${pulse === i ? " pulse" : ""}${active === i ? " active" : ""}`}
              style={{ left: `${n.x}%`, top: `${n.y}%` }}
              onClick={() => { enqueue(i);
                eng.current.glance = { x: Math.max(-1, Math.min(1, (n.x - 50) / 30)),
                  y: Math.max(-1, Math.min(1, (n.y - 45) / 30)), until: performance.now() + 950 };
                onPick?.(c.id); }}
              aria-label={`اختر نشاط ${c.id}`} aria-pressed={selected === c.id}>
              <span className="ap-node-ico"><Icon size={17} /></span>
              <span className="ap-node-name">{c.id}</span>
              <span className="ap-node-count" title="عدّاد تجريبي">{counts[i]}</span>
              {pulse === i && <span className="ap-node-plus" aria-hidden="true">+1</span>}
            </button>
          );
        })}
      </div>
      <p className={`ap-tagline${caption ? " caption" : ""}`} aria-live="polite">
        {caption || <>كل فرع مربوط… <b>وكل طلب محسوب</b></>}
      </p>
      <small className="ap-demo-note">العدّادات تجريبية للعرض</small>
    </div>
  );
}


const CAT_ICONS = { "مطعم": UtensilsCrossed, "كافيه": Coffee, "مخبز": Croissant, "ملابس": Shirt, "بقالة": ShoppingBasket, "ورود": Flower2 };
const LS_KEY = "takween-assistant-v5";

function PreviewCard({ card, info, onVariant, waHref, onSend }) {
  const canvasRef = useRef(null);
  const [variant, setVariant] = useState(card.variant || 0);
  useEffect(() => { if (canvasRef.current) drawPreview(canvasRef.current, info, variant); }, [info, variant]);
  const download = () => {
    const a = document.createElement("a");
    a.href = canvasRef.current.toDataURL("image/png");
    a.download = "takween-preview.png"; a.click();
  };
  return (
    <span className="ap-preview">
      <canvas ref={canvasRef} className="ap-preview-img" role="img"
        aria-label={`صورة معاينة تقريبية لموقع ${info.bizName || info.cat || "نشاطك"}`} />
      <span className="ap-preview-btns">
        <button onClick={download}><Download size={15} /> نزّل الصورة</button>
        <button onClick={() => { setVariant((v) => v + 1); onVariant?.(); }}><RefreshCw size={15} /> غيّر الشكل</button>
        <a href={waHref} target="_blank" rel="noreferrer" onClick={onSend}><MessageCircle size={15} /> أرسلها مع طلبي واتساب</a>
      </span>
      <small className="ap-preview-note">واتساب يفتح بالملخص جاهزًا، وأرفق الصورة من جهازك بعد تنزيلها.</small>
    </span>
  );
}

function MatchCard({ match, waHref, onSend }) {
  const { top, alt } = match;
  return (
    <span className="ap-match">
      <span className="ap-match-label">أقرب نموذج لطلبك</span>
      <img className="ap-match-img" src={top.image} alt={`نموذج ${top.name}`} loading="lazy" />
      <span className="ap-match-body">
        <b>{top.name}</b>
        <small>{top.category} · {top.tag}</small>
        <small className="ap-match-why">{top.reason}</small>
        <span className="ap-match-btns">
          {top.to === "/oat-ember"
            ? <a className="ap-match-try" href={top.to}>جرّب النموذج</a>
            : <Link className="ap-match-try" to={top.to}>جرّب النموذج</Link>}
          <a className="ap-match-like" href={waHref} target="_blank" rel="noreferrer" onClick={onSend}><MessageCircle size={15} /> أبغى مثله</a>
        </span>
        {alt && <span className="ap-match-alt">أو هذا: {alt.to === "/oat-ember" ? <a href={alt.to}>{alt.name}</a> : <Link to={alt.to}>{alt.name}</Link>}<small> · {alt.style}</small></span>}
      </span>
    </span>
  );
}

export default function AssistantPage() {
  const [msgs, setMsgs] = useState([HELLO]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [focused, setFocused] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [stage, setStage] = useState("idle");
  const [known, setKnown] = useState({});
  const [multiSel, setMultiSel] = useState([]);
  const [autoRead, setAutoRead] = useState(false);
  const [speakingId, setSpeakingId] = useState(-1);
  const [speakingText, setSpeakingText] = useState("");
  const [mood, setMood] = useState(null);
  const autoReadRef = useRef(false); autoReadRef.current = autoRead;
  const ctxRef = useRef({ step: "cat" });
  const stageTimer = useRef(0);
  const orbState = typing ? "thinking" : stage !== "idle" ? stage : speaking ? "speaking" : (focused || input.trim()) ? "listening" : "idle";
  const status = { idle: "يرد فورًا", listening: "يسمعك…", thinking: "يفكّر…", speaking: "يرد عليك", choosing: "اختر…", present: "هذا الأقرب لطلبك 👑", celebrate: "اكتمل طلبك 👑" }[orbState];
  const listRef = useRef(null);
  const inputRef = useRef(null);

  // استرجاع المحادثة المحفوظة محليًا فقط
  useEffect(() => {
    document.title = "مساعد تكوين الذكي | TAKWEEN";
    window.scrollTo(0, 0);
    try {
      const prefs = JSON.parse(localStorage.getItem(LS_KEY + "-voice") || "null");
      if (prefs) { setAutoRead(!!prefs.autoRead); }
    } catch { /* افتراضي */ }
    try {
      const saved = JSON.parse(localStorage.getItem(LS_KEY) || "null");
      if (saved?.msgs?.length > 1) {
        setMsgs(saved.msgs); ctxRef.current = saved.ctx || { step: "cat" }; setKnown(saved.ctx || {});
      }
    } catch { /* محادثة جديدة */ }
    return () => { document.title = "منصة تكوين | TAKWEEN — تصميم مواقع ومتاجر للمطاعم والمحلات في اليمن والسعودية"; };
  }, []);
  useEffect(() => {
    try { localStorage.setItem(LS_KEY, JSON.stringify({ msgs: msgs.slice(-40), ctx: ctxRef.current })); } catch { /* ممتلئ */ }
  }, [msgs]);
  useEffect(() => {
    try { localStorage.setItem(LS_KEY + "-voice", JSON.stringify({ autoRead })); } catch { /* ممتلئ */ }
  }, [autoRead]);
  useEffect(() => { listRef.current?.scrollTo({ top: 1e9, behavior: "smooth" }); }, [msgs, typing]);

  const clearAll = () => {
    try { localStorage.removeItem(LS_KEY); } catch { /* لا شيء */ }
    ctxRef.current = { step: "cat" }; setKnown({}); setMultiSel([]); setMsgs([HELLO]);
  };

  const send = (raw) => {
    const text = String(raw || "").trim();
    if (!text || typing) return;
    if (/ابدا من جديد|ابدأ من جديد/.test(text)) { clearAll(); }
    setMsgs((m) => [...( /ابدأ من جديد/.test(text) ? [HELLO] : m), { from: "me", text }]);
    setInput(""); setMultiSel([]); setTyping(true);
    const m = moodOf(text); if (m) setMood({ type: m, at: Date.now() });
    const r = brain(text, /ابدأ من جديد/.test(text) ? { step: "cat" } : ctxRef.current);
    if (r.ctx) { ctxRef.current = r.ctx; setKnown(r.ctx); }
    const c = r.ctx || {};
    const demoA = (r.actions || []).find((a) => a.to && (a.to.startsWith("/demo/") || a.to === "/oat-ember"));
    let card = r.card || null;
    if (!card && (c.plan || (demoA && c.cat))) card = { kind: "demo", cat: c.cat, plan: c.plan, demoTo: demoA?.to };
    if (card?.kind === "match-preview" || card?.kind === "preview") card = { ...card, info: { cat: c.cat, bizName: c.bizName, city: c.city, district: c.district, branches: c.branches, need: c.need, needs: c.needs, plan: c.plan } };
    const actions = card?.demoTo && card.kind === "demo" ? (r.actions || []).filter((a) => a !== demoA) : r.actions;
    const chips = [...new Set([...(r.chips || []),
      ...(c.cat && c.step !== "done" ? ["كم السعر تقريبًا؟"] : []),
      ...(c.step === "done" ? ["طلّع أقرب نموذج", "كيف الدفع؟"] : []),
    ])].slice(0, 6);
    setTimeout(() => {
      setTyping(false);
      if (r.stage) {
        setStage(r.stage); clearTimeout(stageTimer.current);
        stageTimer.current = setTimeout(() => setStage("idle"), r.stage === "celebrate" ? 2600 : 2000);
        if (r.stage === "celebrate") navigator.vibrate?.([18, 60, 28]);
      }
      setMsgs((m) => {
        const next = [...m, { from: "bot", text: r.text, voice: r.voice, voiceSeq: r.voiceSeq, chips, actions, card, quick: r.quick }];
        if (autoReadRef.current) {
          const id = next.length - 1;
          setTimeout(() => readAloud(r, id), 60);
        }
        return next;
      });
      navigator.vibrate?.(12);
    }, 320 + Math.random() * 260);
  };

  const readAloud = (msg, id = -2) => {
    if (speakingId === id) { stopSpeaking(); setSpeaking(false); setSpeakingId(-1); setSpeakingText(""); return; }
    speakSeq(msg?.voiceSeq, {
      onStart: () => { setSpeaking(true); setSpeakingId(id); setSpeakingText(msg?.text || ""); },
      onEnd: () => { setSpeaking(false); setSpeakingId(-1); setSpeakingText(""); },
    });
  };
  const steps = [["النشاط", known.cat], ["الفروع", known.branches], ["الحاجة", known.need], ["المدينة", known.city]];
  const waHref = (m) => (m.actions || []).find((a) => a.final)?.href
    || `https://wa.me/967714402608?text=${encodeURIComponent("السلام عليكم، خلّصت مع مساعد تكوين وأبغى موقعًا مثل صورة المعاينة اللي بنزلها وبأرفقها هنا 👑")}`;

  // حفظ الليد بالقاعدة المشتركة فقط عند ضغط إرسال واتساب (موافقة واضحة)
  const sendLead = (m) => () => {
    const slug = demoSlugOf(m?.card?.match?.top?.to) || demoSlugOf(m?.card?.demoTo);
    saveLead(ctxRef.current, slug);
    trackEvent("assistant_lead", slug, "assistant");
  };

  const renderQuick = (q) => {
    if (q.type === "cat") return (
      <span className="ap-quick ap-quick-cat">{q.options.map((o) => {
        const Icon = CAT_ICONS[o] || Store;
        return <button key={o} onClick={() => send(o)}><Icon size={20} />{o}</button>;
      })}</span>);
    if (q.type === "need") return (
      <span className="ap-quick-wrap">
        <span className="ap-quick">{q.options.map((o) => (
          <button key={o} className={multiSel.includes(o) ? "sel" : ""} aria-pressed={multiSel.includes(o)}
            onClick={() => setMultiSel((s) => s.includes(o) ? s.filter((x) => x !== o) : [...s, o])}>
            {multiSel.includes(o) && <Check size={14} />}{o}</button>))}</span>
        <button className="ap-quick-go" disabled={!multiSel.length}
          onClick={() => send(`أحتاج: ${multiSel.join(" + ")}`)}>تمام، هذي حاجتي</button>
      </span>);
    return <span className="ap-quick">{q.options.map((o) =>
      <button key={o} onClick={() => send(q.type === "branches" ? o : o)}>{o}</button>)}</span>;
  };

  return (
    <main className="ap">
      <header className="ap-head">
        <Link className="ap-back" to="/" aria-label="الرجوع للرئيسية">
          <ArrowRight size={20} /><span>الرئيسية</span>
        </Link>
        <span className="ap-title">
          <span className="ap-avatar"><Sparkles size={18} /></span>
          <span><b>مساعد تكوين</b><small><i className="ap-dot" /> {status}<span className="ap-slogan"> · كل فرع مربوط، وكل طلب محسوب</span></small></span>
        </span>
        <span className="ap-head-btns">
          <Link className="ap-back" to="/#gallery" aria-label="تصفح نماذج تكوين"><span>النماذج</span></Link>
          <button onClick={() => send("عدّل معلومة")} aria-label="عدّل معلومة" title="عدّل معلومة"><Pencil size={16} /></button>
          <button onClick={clearAll} aria-label="ابدأ من جديد ومسح المحادثة" title="ابدأ من جديد"><RotateCcw size={16} /></button>
        </span>
      </header>

      <div className="ap-main">
        <Scene state={orbState} selected={known.cat} speakingText={speakingText} mood={mood} onPick={(cat)=>send(cat)} />

        <section className="ap-chat" aria-label="محادثة مساعد تكوين الذكي">
          {steps.some(([, v]) => v) && (
            <div className="ap-steps" aria-label="تقدم التأهيل">
              {steps.map(([label, v]) => (
                <span key={label} className={v ? "on" : ""}>{v ? <Check size={13} /> : null}{v || label}</span>
              ))}
              <small className="ap-local">محادثتك محفوظة بجوالك فقط</small>
            </div>)}
          <div className="ap-list" ref={listRef}>
            {msgs.map((m, i) => (
              <div key={i} className={`ap-msg ${m.from}`}>
                <p>{m.text}</p>
                {(m.card?.kind === "match-preview" || m.card?.kind === "preview") && (
                  <span className="ap-finale">
                    {m.card.match && <MatchCard match={m.card.match} waHref={m.card.waHref || waHref(m)} onSend={sendLead(m)} />}
                    <span className="ap-finale-label">وصورة تشبه طلبك</span>
                    <PreviewCard card={m.card} info={m.card.info || { cat: m.card.cat, plan: m.card.plan }} waHref={waHref(m)} onSend={sendLead(m)} />
                  </span>)}
                {m.card?.kind === "plans" && (
                  <span className="ap-card">{["الانطلاقة", "الاحترافية", "المتجر"].map((n) => (
                    <span key={n} className="ap-card-row"><Sparkles size={17} /><span><b>باقة {n}</b>
                      <small>{n === "الانطلاقة" ? "حضور وعرض شغل وطلب مباشر" : n === "الاحترافية" ? "فروع مربوطة وطلبات وحجز" : "منتجات وسلة وعروض وتقارير"} · السعر تقريبًا حسب مشروعك</small></span></span>))}
                  </span>)}
                {m.card?.kind === "steps" && (
                  <span className="ap-card">{["ملخص من هالمحادثة", "عرض سعر ومدة تقريبية", "بناء ومراجعة معك", "إطلاق موقعك"].map((n, j) => (
                    <span key={n} className="ap-card-row"><b className="ap-step-n">{j + 1}</b><span><b>{n}</b></span></span>))}
                  </span>)}
                {m.card?.kind === "demo" && (
                  <span className="ap-card">
                    {m.card.cat && <span className="ap-card-row"><Store size={17} /><span><b>نموذج {m.card.cat}</b><small>جرّبه بنفسك كعميل</small></span>
                      {m.card.demoTo && (m.card.demoTo === "/oat-ember" ? <a href={m.card.demoTo}>جرّب النموذج</a> : <Link to={m.card.demoTo}>جرّب النموذج</Link>)}</span>}
                    {m.card.plan && <span className="ap-card-row"><Sparkles size={17} /><span><b>باقة «{m.card.plan}»</b><small>الأنسب تقريبًا — السعر والمدة حسب مشروعك</small></span></span>}
                  </span>)}
                {m.from === "bot" && hasVoice(m) && (
                  <button className="ap-speak" onPointerEnter={() => preloadVoice(m.voiceSeq)} onTouchStart={() => preloadVoice(m.voiceSeq)} onClick={() => readAloud(m, i)}
                    aria-label={speakingId === i ? "أوقف الصوت" : "اسمع صوته"}>
                    {speakingId === i ? <Pause size={15} /> : <Volume2 size={15} />}</button>)}
                {m.actions && <span className="ap-actions">
                  {m.actions.map((a) => a.to
                    ? (a.to === "/oat-ember" ? <a key={a.label} href={a.to}>{a.label}</a> : <Link key={a.label} to={a.to}>{a.label}</Link>)
                    : <a key={a.label} className={a.final ? "ap-final" : undefined} href={a.href} target="_blank" rel="noreferrer" onClick={a.final ? sendLead(m) : undefined}><MessageCircle size={15} /> {a.label}</a>)}
                  {(m.actions || []).some((a) => a.final) && <small className="ap-local">بالضغط يُحفظ ملخص طلبك عند تكوين للمتابعة</small>}
                </span>}
                {i === msgs.length - 1 && !typing && m.quick && renderQuick(m.quick)}
                {m.chips && i === msgs.length - 1 && !typing && !m.quick && (
                  <span className="ap-chips">{m.chips.map((c) =>
                    <button key={c} onClick={() => send(c)}>{c}</button>)}</span>)}
              </div>))}
            {typing && <div className="ap-msg bot ap-typing" aria-label="يكتب"><i /><i /><i /></div>}
          </div>
          {(
            <div className="ap-voicebar">
              <button className={autoRead ? "on" : ""} aria-pressed={autoRead}
                onClick={() => { setAutoRead((v) => !v); if (autoRead) { stopSpeaking(); setSpeaking(false); setSpeakingId(-1); } }}>
                <Volume2 size={15} /> اسمع صوته تلقائيًا
              </button>
            </div>)}
          <form className="ap-input" onSubmit={(e) => { e.preventDefault(); send(input); inputRef.current?.focus(); }}>
            <input ref={inputRef} value={input} maxLength={300} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} onChange={(e) => setInput(e.target.value.slice(0, 300))}
              placeholder="اسأل أي شي…" aria-label="رسالتك" enterKeyHint="send" autoComplete="off" />
            <button type="submit" aria-label="إرسال" disabled={!input.trim()}><Send size={19} /></button>
          </form>
        </section>
      </div>
    </main>
  );
}
