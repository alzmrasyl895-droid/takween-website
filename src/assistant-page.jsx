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

function Scene({ state }) {
  const ref = useRef(null);
  const raf = useRef(0);
  const pos = useRef({ x: 0, y: 0, tx: 0, ty: 0 });

  // ميلان 3D يتبع الإصبع/الماوس بتنعيم lerp عبر متغيرات CSS فقط (بدون إعادة رسم React)
  // --mx/--my تحرّك لمعة الزجاج على الكرة عكس الميلان كأن الإضاءة ثابتة بالغرفة.
  const loop = () => {
    const el = ref.current, p = pos.current;
    if (!el) return;
    p.x += (p.tx - p.x) * .085;
    p.y += (p.ty - p.y) * .085;
    el.style.setProperty("--ry", `${(p.x * 15).toFixed(2)}deg`);
    el.style.setProperty("--rx", `${(-p.y * 11).toFixed(2)}deg`);
    el.style.setProperty("--mx", p.x.toFixed(3));
    el.style.setProperty("--my", p.y.toFixed(3));
    if (Math.abs(p.tx - p.x) > .001 || Math.abs(p.ty - p.y) > .001) {
      raf.current = requestAnimationFrame(loop);
    } else { raf.current = 0; }
  };
  const kick = () => { if (!raf.current) raf.current = requestAnimationFrame(loop); };
  const tilt = (e) => {
    const el = ref.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = el.getBoundingClientRect();
    pos.current.tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - .5) * 2));
    pos.current.ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - .5) * 2));
    kick();
  };
  const untilt = () => { pos.current.tx = 0; pos.current.ty = 0; kick(); };
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  return (
    <div className={`ap-scene is-${state}`} ref={ref}
      onPointerMove={tilt} onPointerLeave={untilt} aria-hidden="true">
      <div className="ap-glow" />
      {PARTICLES.map(([l, t, d], i) => (
        <i key={i} className="ap-particle" style={{ left: `${l}%`, top: `${t}%`, animationDelay: `${d}s` }} />
      ))}
      <div className="ap-stage">
        <div className="ap-floor" />
        <div className="ap-ring ap-ring-3"><i className="ap-moon ap-moon-sm" /></div>
        <div className="ap-ring ap-ring-1"><i className="ap-moon" /></div>
        <div className="ap-ring ap-ring-2"><i className="ap-moon ap-moon-sm" /></div>
        <div className="ap-orb-shadow" />
        <div className="ap-orb-wrap">
          <span className="ap-halo" />
          <div className="ap-orb">
            <span className="ap-orb-core" />
            <span className="ap-orb-swirl" />
            <span className="ap-columns"><i /><i /><i /></span>
            <span className="ap-orb-glass" />
            <span className="ap-orb-rim" />
            <span className="ap-orb-spec" />
          </div>
        </div>
        <span className="ap-eq" aria-hidden="true"><i /><i /><i /><i /><i /></span>
        {CATS.map((c, i) => (
          <span key={c.id} className={`ap-orbit ap-orbit-${i + 1}`}>{c.id}</span>
        ))}
      </div>
      <p className="ap-tagline">اسألني… <b>وأدلّك على موقعك</b></p>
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
    if (speakingId === id) { stopSpeaking(); setSpeaking(false); setSpeakingId(-1); return; }
    speakSeq(msg?.voiceSeq, {
      onStart: () => { setSpeaking(true); setSpeakingId(id); },
      onEnd: () => { setSpeaking(false); setSpeakingId(-1); },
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
        <Scene state={orbState} />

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
