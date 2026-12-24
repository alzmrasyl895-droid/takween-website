import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, Coffee, Croissant, Download, Flower2, MessageCircle, Pause, Pencil, RefreshCw, RotateCcw, Send, Shirt, ShoppingBasket, Sparkles, Store, UtensilsCrossed, Volume2 } from "lucide-react";
import { brain, CATS } from "./assistant-brain.js";
import { drawPreview } from "./preview-image.js";
import { speakSeq, stopSpeaking, hasVoice } from "./voice.js";
import { seqForText } from "./voice-map.js";
import { saveLead, trackEvent, demoSlugOf } from "./lib/shared-db.js";
import "./assistant-page.css";

// صفحة مساعد تكوين المستقلة v3 — فهم وتفاعل أكبر + صورة معاينة محلية.

// صفحة مساعد تكوين المستقلة — نفس عقل assistant-brain.js، تجربة 3D خفيفة.
const HELLO = { from: "bot", voice: "hello", voiceSeq: null, text: "هلا فيك بتكوين 👑 أنا مساعدك الذكي، اسألني أي شي عن الموقع والفكرة والباقات والدفع والفروع، أو قل لي نشاطك وأدلّك على النموذج المناسب.",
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
  { x: 20, y: 15 }, { x: 80, y: 15 }, { x: 17, y: 45 },
  { x: 83, y: 45 }, { x: 23, y: 74 }, { x: 77, y: 74 },
];
const NODE_ICONS = { "مطعم": UtensilsCrossed, "كافيه": Coffee, "مخبز": Croissant, "ملابس": Shirt, "بقالة": ShoppingBasket, "ورود": Flower2 };

// أشكال الشفايف حسب الحرف (من كود Claude، معدّلة لوجهنا الواقعي):
// ب/م تنغلق، و تستدير وتضيق، ا/ع تفتح، ي تتسع — تُركّب فوق مستوى الصوت الحقيقي.
const shapeFor = (ch) =>
  "بمف ،.".includes(ch) ? { w: 0.92, o: 0.04 } :
  "وؤ".includes(ch)     ? { w: 0.62, o: 0.55 } :
  "اأآإعح".includes(ch) ? { w: 1.0,  o: 0.95 } :
  "يىئ".includes(ch)    ? { w: 1.22, o: 0.32 } :
                          { w: 1.0,  o: 0.5 };
const lerp = (a, b, k) => a + (b - a) * k;
const ORDER_SEQ = [0, 3, 1, 4, 2, 5, 3, 0, 5, 2, 1, 4];

function Scene({ state, selected, onPick, speakingText }) {
  const ref = useRef(null);
  const raf = useRef(0);
  const pos = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const faceRef = useRef(null);
  const dotRef = useRef(null);
  const [counts, setCounts] = useState([12, 9, 7, 11, 8, 6]);
  const [pulse, setPulse] = useState(-1);   // فرع وصل طلبه توًا: عدّاد + ابتسامة
  const [active, setActive] = useState(-1); // فرع طلبه مسافر الآن: خط مضيء
  const [caption, setCaption] = useState(null);
  const [reduced] = useState(() => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches);
  // محرك المشهد كله بحلقة واحدة (منطق Claude): صف طلبات متتالية، رمش، نظر، شفايف
  const eng = useRef({ queue: [], order: null, nextIn: 900, seq: 0, happy: 0,
    blinkIn: 1600, lid: 0, gx: 0, gy: 0, brow: 0, level: 0, mouthW: 1, speechAt: 0 });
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

  const enqueue = (i) => { if (i >= 0 && i < 6) eng.current.queue.push(i); };

  useEffect(() => {
    if (reduced) return;
    const s = eng.current;
    let rafId = 0, last = 0, seen = true;
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; });
    if (ref.current) io.observe(ref.current);
    // معاينة/اختبار: ?face-demo=1 يشغّل كلامًا تجريبيًا بأشكال الحروف
    const demo = new URLSearchParams(location.search).has("face-demo");
    if (demo && !textRef.current) { textRef.current = "هلا فيك بتكوين، كل فرع مربوط وكل طلب محسوب، وأنا أتابع طلبات فروعك لحظة بلحظة"; s.speechAt = performance.now(); }

    const arrive = (i) => {
      setCounts((c) => c.map((v, j) => (j === i ? v + 1 : v)));
      setPulse(i); setActive(-1); s.happy = 1500; s.nextIn = 1700;
      setCaption(`وصل طلب من ${CATS[i].id}… وانحسب ✓`);
      setTimeout(() => { setPulse(-1); setCaption(null); }, 1600);
    };

    const frame = (now) => {
      rafId = requestAnimationFrame(frame);
      const dt = Math.min(now - (last || now), 50); last = now;
      if (!seen || document.hidden) return;
      const el = faceRef.current, dot = dotRef.current;
      if (!el) return;
      const busy = stateRef.current === "speaking" || stateRef.current === "thinking";

      // طلبات متتالية بصفّ: واحد يسافر، يصل فيُحسب وتبتسم، ثم التالي
      if (!s.order && !s.queue.length && !busy && (s.nextIn -= dt) < 0)
        s.queue.push(ORDER_SEQ[s.seq++ % ORDER_SEQ.length]);
      if (!s.order && s.queue.length) { s.order = { i: s.queue.shift(), p: 0 }; setActive(s.order.i); }
      let tx = 0, ty = 0, browT = 0;
      if (s.order) {
        const o = s.order, n = NODES[o.i];
        o.p += dt / (s.queue.length ? 750 : 1500); // يسرّع إذا تراكمت الطلبات
        const k = Math.min(o.p, 1), q = k * k * (3 - 2 * k); // انطلاق ووصول ناعمان
        const cx = (50 + n.x) / 2, cy = (45 + n.y) / 2 - 4, u = 1 - q;
        const x = u * u * n.x + 2 * u * q * cx + q * q * 50;
        const y = u * u * n.y + 2 * u * q * cy + q * q * 45;
        if (dot) {
          dot.setAttribute("transform", `translate(${x * 6} ${y * 3.4})`);
          dot.style.opacity = k < 0.06 ? k / 0.06 : k > 0.88 ? Math.max(0, (1 - k) / 0.12) : 1;
        }
        tx = Math.max(-1, Math.min(1, (x - 50) / 26));
        ty = Math.max(-1, Math.min(1, (y - 45) / 22));
        browT = Math.pow(Math.max(0, Math.min(1, (k - 0.42) / 0.34)), 2);
        if (o.p >= 1) { const i = o.i; s.order = null; if (dot) dot.style.opacity = 0; arrive(i); }
      }

      // النظر والحواجب بانسياب
      const slow = 1 - Math.exp(-dt / 160);
      s.gx = lerp(s.gx, tx, slow); s.gy = lerp(s.gy, ty, slow); s.brow = lerp(s.brow, browT, slow);
      s.happy = Math.max(0, s.happy - dt);

      // رمش ناعم عشوائي، وعيناها تضيقان قليلًا مع ابتسامة الوصول
      s.blinkIn -= dt;
      let lid = 0;
      if (s.blinkIn < 150) lid = Math.max(0, 1 - Math.abs(s.blinkIn - 75) / 75);
      if (s.blinkIn <= 0) s.blinkIn = (Math.random() < 0.2 ? 340 : 2300 + Math.random() * 2700);
      s.lid = lerp(s.lid, Math.max(lid, s.happy ? 0.16 : 0), 1 - Math.exp(-dt / 34));

      // الشفايف: قوة الصوت تفتح، وشكل الحرف يضبط العرض والفتحة
      let mouth = s.level, wT = 1;
      const text = textRef.current;
      if (text && (stateRef.current === "speaking" || demo)) {
        const idx = Math.floor((now - s.speechAt) / 88);
        const ch = text[idx % text.length];
        const sh = shapeFor(ch || " ");
        wT = sh.w;
        mouth = Math.max(s.level * (0.35 + sh.o * 0.75), demo ? sh.o * 0.85 : 0);
        if (ch === " " || "،.".includes(ch)) mouth *= 0.25; // وقفة بين الكلمات
      }
      s.mouthW = lerp(s.mouthW, wT, 1 - Math.exp(-dt / 52));

      el.style.setProperty("--gx", s.gx.toFixed(3));
      el.style.setProperty("--gy", s.gy.toFixed(3));
      el.style.setProperty("--brow", s.brow.toFixed(3));
      el.style.setProperty("--lid", s.lid.toFixed(3));
      el.style.setProperty("--mouth", Math.min(1, mouth).toFixed(3));
      el.style.setProperty("--mouthw", s.mouthW.toFixed(3));
    };
    rafId = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(rafId); io.disconnect(); };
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
    kick();
  };
  const untilt = () => { pos.current.tx = 0; pos.current.ty = 0; kick(); };
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  return (
    <div className={`ap-scene ap-pulse-scene is-${state}`} ref={ref}
      onPointerMove={tilt} onPointerLeave={untilt}>
      <div className="ap-glow" aria-hidden="true" />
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
            <g ref={dotRef} className="ap-order-dot" style={{ opacity: 0 }}>
              <circle r="11" className="ap-order-halo" /><circle r="4.6" />
            </g>
          )}
        </svg>

        <div className={`ap-face${pulse >= 0 ? " smiling" : ""}`} ref={faceRef} aria-hidden="true">
          <span className="ap-core-pulse" /><span className="ap-core-pulse p2" />
          <img className="ap-face-img" src="/assistant-face/face2-closed.webp" alt="" />
          <img className="ap-face-mouth" src="/assistant-face/face2-open.webp" alt="" />
          <img className="ap-face-blink" src="/assistant-face/face2-blink.webp" alt="" />
          <img className="ap-face-smile" src="/assistant-face/face2-open.webp" alt="" />
          <span className="ap-face-badge"><span className="ap-columns"><i /><i /><i /></span> مساعدة تكوين</span>
        </div>
        <span className="ap-eq" aria-hidden="true"><i /><i /><i /><i /><i /></span>

        {CATS.map((c, i) => {
          const Icon = NODE_ICONS[c.id] || Store;
          const n = NODES[i];
          return (
            <button key={c.id} type="button"
              className={`ap-node ap-node-${i + 1}${selected === c.id ? " sel" : ""}${pulse === i ? " pulse" : ""}${active === i ? " active" : ""}`}
              style={{ left: `${n.x}%`, top: `${n.y}%` }}
              onClick={() => { enqueue(i); onPick?.(c.id); }}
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
    }, 650 + Math.random() * 500);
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
        <Scene state={orbState} selected={known.cat} speakingText={speakingText} onPick={(cat)=>send(cat)} />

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
                  <button className="ap-speak" onClick={() => readAloud(m, i)}
                    aria-label={speakingId === i ? "أوقف الصوت" : "اسمع صوتها"}>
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
                <Volume2 size={15} /> اسمع صوتها تلقائيًا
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
