import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, MessageCircle, Send, Sparkles, Store, Volume2 } from "lucide-react";
import { brain, CATS } from "./assistant-brain.js";
import "./assistant-page.css";

// صفحة مساعد تكوين المستقلة — نفس عقل assistant-brain.js، تجربة 3D خفيفة.
const HELLO = { from: "bot", text: "هلا فيك بتكوين 👑 أنا مساعدك الذكي، اسألني أي شي عن الموقع والفكرة والباقات والدفع والفروع، أو قل لي نشاطك وأدلّك على النموذج المناسب.",
  chips: [...CATS.map((c) => c.id), "وش فكرة تكوين؟", "كم السعر تقريبًا؟"] };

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

export default function AssistantPage() {
  const [msgs, setMsgs] = useState([HELLO]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [focused, setFocused] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [known, setKnown] = useState({});
  const ctxRef = useRef({ step: "cat" });
  const speakTimer = useRef(0);
  // حالة الكرة: تستمع وقت الكتابة، تفكّر وقت الرد، ترد بعد وصوله
  const orbState = typing ? "thinking" : speaking ? "speaking" : (focused || input.trim()) ? "listening" : "idle";
  const status = { idle: "يرد فورًا", listening: "يسمعك…", thinking: "يفكّر…", speaking: "يرد عليك" }[orbState];
  const listRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    document.title = "مساعد تكوين الذكي | TAKWEEN";
    window.scrollTo(0, 0);
    return () => { document.title = "منصة تكوين | TAKWEEN — تصميم مواقع ومتاجر للمطاعم والمحلات في اليمن والسعودية"; };
  }, []);
  useEffect(() => { listRef.current?.scrollTo({ top: 1e9, behavior: "smooth" }); }, [msgs, typing]);

  const send = (raw) => {
    const text = String(raw || "").trim();
    if (!text || typing) return;
    setMsgs((m) => [...m, { from: "me", text }]);
    setInput(""); setTyping(true);
    const r = brain(text, ctxRef.current);
    if (r.ctx) { ctxRef.current = r.ctx; setKnown(r.ctx); }
    const c = r.ctx || {};
    // بطاقة نموذج/باقة داخل المحادثة عند الترشيح أو اكتمال التأهيل
    const demoA = (r.actions || []).find((a) => a.to && a.to.startsWith("/demo/"));
    const card = (c.plan || (demoA && c.cat)) ? { cat: c.cat, plan: c.plan, demoTo: demoA?.to } : null;
    const actions = card?.demoTo ? (r.actions || []).filter((a) => a !== demoA) : r.actions;
    // اقتراحات ذكية تتغير حسب السياق
    const chips = [...new Set([...(r.chips || []),
      ...(c.cat && c.step !== "done" ? ["كم السعر تقريبًا؟"] : []),
      ...(c.step === "done" ? ["كيف الدفع؟", "كم المدة تقريبًا؟"] : []),
    ])].slice(0, 6);
    setTimeout(() => {
      setTyping(false); setSpeaking(true);
      clearTimeout(speakTimer.current);
      speakTimer.current = setTimeout(() => setSpeaking(false), 1700);
      setMsgs((m) => [...m, { from: "bot", text: r.text, chips, actions, card }]);
      navigator.vibrate?.(12);
    }, 650 + Math.random() * 500);
  };

  // قراءة الرد بصوت المتصفح نفسه (مجاني، بدون ميكروفون وبدون إرسال صوت لأي خادم)
  const readAloud = (text) => {
    try {
      const u = new SpeechSynthesisUtterance(text.replace(/[👑•]/g, ""));
      u.lang = "ar-SA"; u.rate = 1.02;
      u.onend = u.onerror = () => setSpeaking(false);
      speechSynthesis.cancel(); setSpeaking(true); speechSynthesis.speak(u);
    } catch { setSpeaking(false); }
  };
  const steps = [["النشاط", known.cat], ["الفروع", known.branches], ["الحاجة", known.need], ["المدينة", known.city]];

  return (
    <main className="ap">
      <header className="ap-head">
        <Link className="ap-back" to="/" aria-label="الرجوع للرئيسية">
          <ArrowRight size={20} /><span>الرئيسية</span>
        </Link>
        <span className="ap-title">
          <span className="ap-avatar"><Sparkles size={18} /></span>
          <span><b>مساعد تكوين الذكي</b><small><i className="ap-dot" /> {status}<span className="ap-slogan"> · كل فرع مربوط، وكل طلب محسوب</span></small></span>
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
            </div>)}
          <div className="ap-list" ref={listRef}>
            {msgs.map((m, i) => (
              <div key={i} className={`ap-msg ${m.from}`}>
                <p>{m.text}</p>
                {m.card && (
                  <span className="ap-card">
                    {m.card.cat && <span className="ap-card-row"><Store size={17} /><span><b>نموذج {m.card.cat}</b><small>جرّبه بنفسك كعميل</small></span>
                      {m.card.demoTo && <Link to={m.card.demoTo}>جرّب النموذج</Link>}</span>}
                    {m.card.plan && <span className="ap-card-row"><Sparkles size={17} /><span><b>باقة «{m.card.plan}»</b><small>الأنسب تقريبًا — السعر والمدة حسب مشروعك</small></span></span>}
                  </span>)}
                {m.from === "bot" && "speechSynthesis" in window && (
                  <button className="ap-speak" onClick={() => readAloud(m.text)} aria-label="اسمع الرد"><Volume2 size={15} /></button>)}
                {m.actions && <span className="ap-actions">
                  {m.actions.map((a) => a.to
                    ? <Link key={a.label} to={a.to}>{a.label}</Link>
                    : <a key={a.label} className={a.final ? "ap-final" : undefined} href={a.href} target="_blank" rel="noreferrer"><MessageCircle size={15} /> {a.label}</a>)}
                </span>}
                {m.chips && i === msgs.length - 1 && !typing && (
                  <span className="ap-chips">{m.chips.map((c) =>
                    <button key={c} onClick={() => send(c)}>{c}</button>)}</span>)}
              </div>))}
            {typing && <div className="ap-msg bot ap-typing" aria-label="يكتب"><i /><i /><i /></div>}
          </div>
          <form className="ap-input" onSubmit={(e) => { e.preventDefault(); send(input); inputRef.current?.focus(); }}>
            <input ref={inputRef} value={input} maxLength={300} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} onChange={(e) => setInput(e.target.value.slice(0, 300))}
              placeholder="اسأل أي شي… مثال: عندي مطعم بفرعين" aria-label="رسالتك" enterKeyHint="send" autoComplete="off" />
            <button type="submit" aria-label="إرسال" disabled={!input.trim()}><Send size={19} /></button>
          </form>
        </section>
      </div>
    </main>
  );
}
