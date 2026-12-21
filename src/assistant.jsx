import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Bot, MessageCircle, Send, Sparkles, X } from "lucide-react";
import { brain, CATS } from "./assistant-brain.js";

// واجهة مساعد تكوين الذكي — الفهم كله في assistant-brain.js (محلي، بدون تكلفة).
const HELLO = { from: "bot", text: "هلا فيك بتكوين 👑 أنا مساعدك الذكي، اسألني أي شي عن الموقع والفكرة والباقات والدفع والفروع، أو قل لي نشاطك وأدلّك على النموذج المناسب.",
  chips: [...CATS.map((c) => c.id), "وش فكرة تكوين؟", "كم السعر تقريبًا؟"] };

export default function Assistant({ autoOpen = false }) {
  const [open, setOpen] = useState(autoOpen);
  const [msgs, setMsgs] = useState([HELLO]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const ctxRef = useRef({ step: "cat" });
  const listRef = useRef(null);
  const loc = useLocation();
  useEffect(() => { listRef.current?.scrollTo({ top: 1e9, behavior: "smooth" }); }, [msgs, typing, open]);
  useEffect(() => { setOpen(false); }, [loc.pathname]);

  const send = (raw) => {
    const text = String(raw || "").trim();
    if (!text || typing) return;
    setMsgs((m) => [...m, { from: "me", text }]);
    setInput(""); setTyping(true);
    const r = brain(text, ctxRef.current);
    if (r.ctx) ctxRef.current = r.ctx;
    setTimeout(() => {
      setTyping(false);
      setMsgs((m) => [...m, { from: "bot", text: r.text, chips: r.chips, actions: r.actions }]);
      navigator.vibrate?.(12);
    }, 650 + Math.random() * 500);
  };

  return (<>
    <button className="ai-fab" onClick={() => setOpen(!open)} aria-label="مساعد تكوين الذكي" aria-expanded={open}>
      {open ? <X size={24} /> : <Bot size={26} />}
      {!open && <span>اسألني</span>}
    </button>
    {open && (
      <section className="ai-chat" role="dialog" aria-label="مساعد تكوين الذكي">
        <header className="ai-head">
          <span className="ai-avatar"><Sparkles size={20} /></span>
          <span><b>مساعد تكوين الذكي</b><small>يرد فورًا · كل فرع مربوط، وكل طلب محسوب</small></span>
          <button onClick={() => setOpen(false)} aria-label="إغلاق"><X size={20} /></button>
        </header>
        <div className="ai-list" ref={listRef}>
          {msgs.map((m, i) => (
            <div key={i} className={`ai-msg ${m.from}`}>
              <p>{m.text}</p>
              {m.actions && <span className="ai-actions">
                {m.actions.map((a) => a.to
                  ? <Link key={a.label} to={a.to} onClick={() => setOpen(false)}>{a.label}</Link>
                  : <a key={a.label} className={a.final ? "ai-final" : undefined} href={a.href} target="_blank" rel="noreferrer"><MessageCircle size={15} /> {a.label}</a>)}
              </span>}
              {m.chips && i === msgs.length - 1 && !typing && (
                <span className="ai-chips">{m.chips.map((c) =>
                  <button key={c} onClick={() => send(c)}>{c}</button>)}</span>)}
            </div>))}
          {typing && <div className="ai-msg bot ai-typing" aria-label="يكتب"><i /><i /><i /></div>}
        </div>
        <form className="ai-input" onSubmit={(e) => { e.preventDefault(); send(input); }}>
          <input value={input} maxLength={300} onChange={(e) => setInput(e.target.value.slice(0, 300))}
            placeholder="اسأل أي شي… مثال: عندي مطعم بفرعين" aria-label="رسالتك" enterKeyHint="send" />
          <button type="submit" aria-label="إرسال" disabled={!input.trim()}><Send size={19} /></button>
        </form>
      </section>)}
  </>);
}
