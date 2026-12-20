import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Bot, MessageCircle, Send, Sparkles, X } from "lucide-react";
import { visibleDemos, waLink } from "./data.js";

// مساعد تكوين الذكي — محرك ردود محلي فوري بمعرفة من بيانات الموقع الحقيقية.
// لا مفاتيح ولا تكلفة. قابل للتوسع: استبدل brain() بنداء API لاحقًا مع بقاء الواجهة.
// يقود الزبون بأسئلة تأهيلية: نوع النشاط ← الفروع ← وش يحتاج ← النموذج والباقة والطلب.

const norm = (s) => String(s || "").toLowerCase()
  .replace(/[\u064B-\u0652\u0640]/g, "")
  .replace(/[إأآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي")
  .replace(/[؟?!.,،؛:()«»"']/g, " ").replace(/\s+/g, " ").trim();

const CATS = [
  { id: "مطعم", keys: ["مطعم", "اكل", "شاورما", "برجر", "مندي", "وجبات", "ماكولات"],
    demo: "dar-shawarma", plan: "الاحترافية",
    pitch: "عميلك جوعان الآن، ما راح ينتظر ردك على واتساب. بالموقع يشوف المنيو والسعر ويطلب بضغطة، وكل فرع مربوط وكل طلب محسوب: تعرف أي فرع يبيع وأي فرع نايم." },
  { id: "كافيه", keys: ["كافيه", "قهوه", "مقهي", "كوفي", "حلويات وقهوه"],
    demo: "cafe-rukn", plan: "الاحترافية",
    pitch: "عميلك يطلب قهوته قبل ما يوصل ويحجز ركنه، بدون طابور وبدون انتظار رد. وكل طلب محسوب على فرعه." },
  { id: "مخبز", keys: ["مخبز", "خبز", "كيك", "معجنات", "حلويات"],
    demo: "lawz-bakery", plan: "الاحترافية",
    pitch: "عميلك يطلب من الفرن إلى العلبة وهو دافئ، قبل ما يخلص. طلب مسبق للمناسبات وكل طلب محسوب." },
  { id: "ملابس", keys: ["ملابس", "ازياء", "بوتيك", "عبايات", "احذيه", "شنط"],
    demo: "dar-anaqa", plan: "المتجر",
    pitch: "عميلك يشتري الطقم كامل، مو قطعة وحدة: يختار المقاس واللون ويضيف الإطلالة كاملة بضغطة." },
  { id: "بقالة", keys: ["بقاله", "سوبر", "ماركت", "مقاضي", "تموينات", "خضار"],
    demo: "souq-alkhayr", plan: "المتجر",
    pitch: "مقاضي عميلك على الطريق: بديل إذا خلص صنف، موعد توصيل من أقرب فرع، والسعر النهائي واضح من البداية." },
  { id: "ورود", keys: ["ورود", "ورد", "زهور", "هدايا", "باقات"],
    demo: "ward-wa-hadaya", plan: "المتجر",
    pitch: "باقة تُنسّق قدامه، بطاقة إهداء باسمه، وتوصل اليوم. هدية ما تنتظر رد واتساب." },
];
const NEEDS = [
  { id: "طلبات أونلاين", keys: ["طلبات", "طلب", "توصيل", "استلام"] },
  { id: "حجز", keys: ["حجز", "طاوله", "موعد"] },
  { id: "متجر وسلة شراء", keys: ["متجر", "سله", "بيع", "شراء", "منتجات"] },
  { id: "حضور ومعرض أعمال", keys: ["حضور", "معرض", "تعريفي", "صفحه"] },
];
const PLANS = {
  "الانطلاقة": "صفحة رئيسية غنية، معرض أعمال أو قائمة خدمات، نموذج طلب يصلك مباشرة، ربط واتساب وإنستغرام، وتصميم متجاوب مع الجوال.",
  "الاحترافية": "كل مزايا الانطلاقة، وكل فرع مربوط وكل طلب محسوب، طلبات كل فرع وحالاتها ظاهرة لك، وحجز أو طلب أونلاين.",
  "المتجر": "كل مزايا الاحترافية، منتجات وسلة شراء وفلاتر، إدارة منتجات وأسعار، عروض وكوبونات، وتقارير طلبات ومبيعات.",
};
const demoName = (slug) => visibleDemos.find((d) => d.slug === slug)?.name || slug;

const has = (t, keys) => keys.some((k) => t.includes(norm(k)));
const findCat = (t) => CATS.find((c) => has(t, c.keys));

// حالة التأهيل: cat → branches → need → done
function brain(raw, ctx) {
  const t = norm(raw);
  const next = { ...ctx };
  const cat = findCat(t);
  if (cat) next.cat = cat.id;
  const num = t.match(/\d+/);
  if (/فرع|فروع/.test(t) && num) next.branches = num[0];
  else if (/فرع واحد|فرع بس|واحد/.test(t) && ctx.step === "branches") next.branches = "1";
  const need = NEEDS.find((n) => has(t, n.keys));
  if (need && ctx.step === "need") next.need = need.id;

  const askBranches = () => ({ text: `تمام، ${next.cat} 👑 كم فرع عندك؟`, chips: ["فرع واحد", "فرعين", "3 فروع أو أكثر"], ctx: { ...next, step: "branches" } });
  const askNeed = () => ({ text: "وش أهم شي تحتاجه بالموقع؟", chips: NEEDS.map((n) => n.id), ctx: { ...next, step: "need" } });
  const recommend = () => {
    const c = CATS.find((x) => x.id === next.cat) || CATS[0];
    const plan = next.need === "متجر وسلة شراء" ? "المتجر"
      : next.need === "حضور ومعرض أعمال" && (!next.branches || next.branches === "1") ? "الانطلاقة" : c.plan;
    const summary = `السلام عليكم، عندي ${c.id}${next.branches ? ` (${next.branches} فرع)` : ""} وأحتاج ${next.need || "موقعًا"}، وأبغى باقة ${plan}.`;
    return {
      text: `${c.pitch}\n\nالأنسب لك: باقة «${plan}» — ${PLANS[plan]}\nجرّب نموذج «${demoName(c.demo)}» بنفسك كأنه متجرك، وإذا عجبك أرسل طلبك بضغطة وحدة.`,
      actions: [
        { label: `جرّب نموذج ${c.id}`, to: `/demo/${c.demo}` },
        { label: "أرسل طلبي واتساب", href: waLink(summary) },
      ],
      chips: ["كم السعر؟", "كم ياخذ وقت؟", "عندي سؤال ثاني"],
      ctx: { ...next, step: "done", plan },
    };
  };

  // تدفق التأهيل أولًا إذا كنا وسطه
  if (ctx.step === "cat" && next.cat) return askBranches();
  if (ctx.step === "branches" && (next.branches || /فرعين/.test(t))) {
    if (/فرعين/.test(t)) next.branches = "2";
    if (/اكثر|٣|3/.test(t)) next.branches = "3+";
    return askNeed();
  }
  if (ctx.step === "need" && next.need) return recommend();

  if (has(t, ["سلام", "هلا", "مرحبا", "اهلا", "صباح", "مساء"]))
    return { text: "هلا فيك بتكوين 👑 نصمم مواقع تبيع عنك. عشان أدلّك على الأنسب: وش نوع نشاطك؟",
      chips: CATS.map((c) => c.id), ctx: { ...next, step: "cat" } };
  if (has(t, ["سعر", "كم يكلف", "تكلفه", "بكم", "اسعار", "غالي", "خصم", "عرض"]))
    return { text: "السعر يعتمد على نشاطك وعدد فروعك، وما نعطي رقمًا عشوائيًا يضلّلك. عندنا 3 باقات: الانطلاقة، الاحترافية، والمتجر. جاوبني سؤالين وأعطيك الأنسب، أو أرسل طلبك ونرجع لك بعرض سعر خلال يوم عمل.",
      actions: [{ label: "اطلب عرض سعر واتساب", href: waLink("السلام عليكم، أبغى عرض سعر لموقع لنشاطي.") }],
      chips: CATS.map((c) => c.id), ctx: { ...next, step: "cat" } };
  if (has(t, ["باقه", "باقات", "انطلاقه", "احترافيه", "متجر"]))
    return { text: Object.entries(PLANS).map(([n, d]) => `باقة ${n}: ${d}`).join("\n\n") + "\n\nوش نوع نشاطك عشان أقولك أيها تناسبك؟",
      chips: CATS.map((c) => c.id), ctx: { ...next, step: "cat" } };
  if (has(t, ["نموذج", "نماذج", "مثال", "امثله", "شوف", "اجرب", "تجربه"]))
    return { text: `عندنا ${visibleDemos.length} نماذج حية في 6 فئات: مطعم، كافيه، مخبز، ملابس، بقالة، ورود. كل نموذج متجر كامل: تصفح، سلة، فروع، وتتبع طلب. وش نشاطك وأفتح لك نموذجه؟`,
      actions: [{ label: "تصفح كل النماذج", to: "/#gallery" }],
      chips: CATS.map((c) => c.id), ctx: { ...next, step: "cat" } };
  if (has(t, ["وقت", "مده", "كم يوم", "متى يجهز", "سرعه التنفيذ", "تسليم"]))
    return { text: "المدة تعتمد على حجم موقعك وعدد فروعك ومنتجاتك. أرسل طلبك ونرجع لك بالمدة والسعر معًا خلال يوم عمل، بدون التزام.",
      actions: [{ label: "اسأل عن المدة واتساب", href: waLink("السلام عليكم، كم مدة تنفيذ موقع لنشاطي؟") }],
      chips: ["كم السعر؟", "وش نوع نشاطي يناسبه؟"] };
  if (has(t, ["واتساب", "تواصل", "رقم", "اتصال", "اكلم", "بشري", "موظف", "انسان"]))
    return { text: "تقدر تكلمنا واتساب مباشرة، نرد عادة خلال يوم عمل. وإذا تبغى، أكمل معك هنا وأجهّز لك الطلب قبل ما ترسله.",
      actions: [{ label: "افتح واتساب", href: waLink("السلام عليكم، عندي استفسار عن تصميم موقع.") }],
      chips: CATS.map((c) => c.id), ctx: { ...next, step: "cat" } };
  if (has(t, ["طلب", "اطلب", "ابغى موقع", "ابي موقع", "ابدأ", "ابدا", "اشترك", "سجل"]))
    return { text: "أبشر 👑 عشان أجهّز لك الطلب صح: وش نوع نشاطك؟",
      chips: CATS.map((c) => c.id), ctx: { ...next, step: "cat" } };
  if (has(t, ["فرع", "فروع"]))
    return { text: "هذا قلب شغلنا: كل فرع مربوط، وكل طلب محسوب. تعرف أي فرع يبيع وأي فرع نايم، وطلبات كل فرع وحالاتها ظاهرة لك. كم فرع عندك ووش نشاطك؟",
      chips: CATS.map((c) => c.id), ctx: { ...next, step: "cat" } };
  if (has(t, ["دفع", "مدى", "ابل باي", "فيزا", "تقسيط", "كاش"]))
    return { text: "موقعك يقدر يستقبل الدفع بالطريقة اللي تناسب عملاءك: عند الاستلام، مدى، Apple Pay وغيرها حسب بوابة الدفع. تفاصيلها نضبطها معك عند الطلب.",
      actions: [{ label: "اسأل واتساب", href: waLink("السلام عليكم، أبغى أعرف طرق الدفع المتاحة بموقعي.") }],
      chips: ["كم السعر؟", "أبغى أطلب"] };
  if (has(t, ["انستقرام", "انستغرام", "تيك توك", "سوشيال"]))
    return { text: "نربط موقعك بواتساب وإنستغرام، وعميلك يطلب من الموقع مباشرة بدل ما ينتظر رد الرسائل. وش نوع نشاطك؟",
      chips: CATS.map((c) => c.id), ctx: { ...next, step: "cat" } };
  if (has(t, ["شكرا", "يعطيك العافيه", "تمام", "حلو", "ممتاز"]))
    return { text: "العفو 👑 إذا جاهز، أرسل طلبك واتساب ونرجع لك بعرض سعر خلال يوم عمل.",
      actions: [{ label: "أرسل طلبي واتساب", href: waLink("السلام عليكم، أبغى أطلب موقعًا لنشاطي.") }] };
  if (next.cat && !ctx.cat) return askBranches();
  return { text: "أقدر أدلّك على النموذج والباقة المناسبة لنشاطك، وأجاوب عن الأسعار والمدة والفروع. وش نوع نشاطك؟",
    chips: CATS.map((c) => c.id),
    actions: [{ label: "أو كلمنا واتساب", href: waLink("السلام عليكم، عندي استفسار.") }],
    ctx: { ...next, step: "cat" } };
}

const HELLO = { from: "bot", text: "هلا فيك بتكوين 👑 أنا مساعدك الذكي، أرد عليك فورًا. وش نوع نشاطك عشان أدلّك على النموذج والباقة المناسبة؟",
  chips: CATS.map((c) => c.id) };

export default function Assistant() {
  const [open, setOpen] = useState(false);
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
                  : <a key={a.label} href={a.href} target="_blank" rel="noreferrer"><MessageCircle size={15} /> {a.label}</a>)}
              </span>}
              {m.chips && i === msgs.length - 1 && !typing && (
                <span className="ai-chips">{m.chips.map((c) =>
                  <button key={c} onClick={() => send(c)}>{c}</button>)}</span>)}
            </div>))}
          {typing && <div className="ai-msg bot ai-typing" aria-label="يكتب"><i /><i /><i /></div>}
        </div>
        <form className="ai-input" onSubmit={(e) => { e.preventDefault(); send(input); }}>
          <input value={input} onChange={(e) => setInput(e.target.value)}
            placeholder="اكتب سؤالك… مثال: عندي مطعم" aria-label="رسالتك" enterKeyHint="send" />
          <button type="submit" aria-label="إرسال" disabled={!input.trim()}><Send size={19} /></button>
        </form>
      </section>)}
  </>);
}
