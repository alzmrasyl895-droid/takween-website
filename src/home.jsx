import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import {
  ArrowLeft, BadgeCheck, Check, ChevronDown, Code2, Eye, Globe2,
  Instagram, Menu, MessageCircle, MonitorSmartphone, Palette, Rocket,
  Building2, Send, ShieldCheck, ShoppingBag, Sparkles, Star, X, Zap,
} from "lucide-react";
import { hasSupabase, supabase } from "./lib/supabase";
import { visibleDemos as demos, WHATSAPP_NUMBER, waLink } from "./data.js";

export function useReveal(dep) {
  useEffect(() => {
    const els = document.querySelectorAll(".reveal:not(.in)");
    if (!("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      }),
      { threshold: 0.1 }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [dep]);
}

// Lightweight 3D tilt/parallax for the main site: CSS variables only, no libraries.
// Skips touch-only and reduced-motion users so phones stay smooth and uncluttered.
const finePointer = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(hover:hover) and (pointer:fine)").matches &&
  !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function tiltHandlers(max = 7) {
  return {
    onPointerMove(e) {
      if (!finePointer()) return;
      const el = e.currentTarget, r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      el.style.setProperty("--ry", `${(x - .5) * max * 2}deg`);
      el.style.setProperty("--rx", `${(.5 - y) * max * 2}deg`);
      el.style.setProperty("--mx", `${x * 100}%`);
      el.style.setProperty("--my", `${y * 100}%`);
      el.classList.add("tilting");
    },
    onPointerLeave(e) {
      const el = e.currentTarget;
      el.classList.remove("tilting");
      el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg");
    },
  };
}
// Hero parallax: pointer position (-1..1) drives layered depth via --px/--py.
const heroParallax = {
  onPointerMove(e) {
    if (!finePointer()) return;
    const el = e.currentTarget, r = el.getBoundingClientRect();
    el.style.setProperty("--px", (((e.clientX - r.left) / r.width) - .5) * 2);
    el.style.setProperty("--py", (((e.clientY - r.top) / r.height) - .5) * 2);
    el.style.setProperty("--gx", `${((e.clientX - r.left) / r.width) * 100}%`);
    el.style.setProperty("--gy", `${((e.clientY - r.top) / r.height) * 100}%`);
  },
  onPointerLeave(e) {
    e.currentTarget.style.removeProperty("--px");
    e.currentTarget.style.removeProperty("--py");
  },
};

// Cursor glow for dark sections: position vars only, CSS paints the light.
const glowHandlers = {
  onPointerMove(e) {
    if (!finePointer()) return;
    const el = e.currentTarget, r = el.getBoundingClientRect();
    el.style.setProperty("--gx", `${((e.clientX - r.left) / r.width) * 100}%`);
    el.style.setProperty("--gy", `${((e.clientY - r.top) / r.height) * 100}%`);
  },
};

// Magnetic pull for primary CTAs: button leans toward the cursor, springs back on leave.
function magneticHandlers(strength = .28) {
  return {
    onPointerMove(e) {
      if (!finePointer()) return;
      const el = e.currentTarget, r = el.getBoundingClientRect();
      el.style.setProperty("--magx", `${(e.clientX - r.left - r.width / 2) * strength}px`);
      el.style.setProperty("--magy", `${(e.clientY - r.top - r.height / 2) * strength}px`);
      el.classList.add("magnetized");
    },
    onPointerLeave(e) {
      const el = e.currentTarget;
      el.classList.remove("magnetized");
      el.style.setProperty("--magx", "0px"); el.style.setProperty("--magy", "0px");
    },
  };
}

export function Brand() {
  return (
    <Link to="/" className="brand" aria-label="تكوين — الرئيسية">
      <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
      <span className="brand-text"><b>تكوين</b><small>TAKWEEN</small></span>
    </Link>
  );
}

function RequestModal({ open, close, preset }) {
  const [form, setForm] = useState({ name: "", phone: "", business: "", details: "" });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  useEffect(() => {
    if (open) {
      setForm((f) => ({ ...f, business: preset || f.business }));
      setMessage(""); setSent(false);
    }
  }, [open, preset]);
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && close();
    if (open) window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);
  if (!open) return null;
  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  async function submit(e) {
    e.preventDefault(); setBusy(true); setMessage("");
    try {
      if (hasSupabase) {
        const { error } = await supabase.from("requests").insert([{ ...form, status: "جديد" }]);
        if (error) throw error;
        setMessage("وصل طلبك بنجاح! نرد عليك عادة خلال يوم عمل واحد.");
      } else {
        const items = JSON.parse(localStorage.getItem("takween_requests") || "[]");
        items.unshift({ ...form, id: Date.now(), created_at: new Date().toISOString(), status: "جديد" });
        localStorage.setItem("takween_requests", JSON.stringify(items));
        setMessage("تم حفظ طلبك. سنتواصل معك قريبًا.");
      }
      setSent(true);
      setForm({ name: "", phone: "", business: "", details: "" });
    } catch {
      setMessage("تعذر إرسال الطلب الآن. حاول مرة أخرى بعد قليل.");
    }
    setBusy(false);
  }
  return (
    <div className="modal-backdrop" onMouseDown={close}>
      <div className="modal" role="dialog" aria-modal="true" aria-label="طلب مشروع"
        onMouseDown={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={close} aria-label="إغلاق"><X size={22} /></button>
        <span className="eyebrow"><Sparkles size={15} /> ابدأ مشروعك</span>
        <h2>خلّنا نصنع حضورك الرقمي</h2>
        <p className="muted">عبّ النموذج القصير، ونرجع لك بخطة واضحة وعرض سعر يناسب نشاطك.</p>
        {sent ? (
          <div className="sent-box">
            <BadgeCheck size={48} />
            <p>{message}</p>
            <button className="btn btn-primary" onClick={close}>تمام، شكرًا</button>
          </div>
        ) : (
          <form onSubmit={submit} className="form-grid">
            <label>الاسم <em>*</em>
              <input required name="name" value={form.name} onChange={update} placeholder="اسمك" autoComplete="name" />
            </label>
            <label>رقم التواصل (واتساب) <em>*</em>
              <input required name="phone" value={form.phone} onChange={update}
                placeholder="7xxxxxxxx" inputMode="tel" autoComplete="tel" />
            </label>
            <label className="full">نوع النشاط أو الموقع المطلوب
              <input name="business" value={form.business} onChange={update}
                placeholder="مثال: مطعم، كافيه، مخبز، ملابس، بقالة، ورود..." />
            </label>
            <label className="full">تفاصيل إضافية
              <textarea name="details" rows="3" value={form.details} onChange={update}
                placeholder="اكتب فكرتك باختصار: وش تبيع؟ وش أهم شي تبغاه في الموقع؟" />
            </label>
            <button className="btn btn-primary full" disabled={busy}>
              {busy ? "جارٍ الإرسال..." : "أرسل الطلب"} <Send size={17} />
            </button>
            <a className="btn btn-whatsapp full" target="_blank" rel="noreferrer"
              href={waLink(`مرحبًا تكوين، أبغى موقع${form.business ? ` (${form.business})` : ""} وأبغى أعرف التفاصيل وعرض السعر.`)}>
              <MessageCircle size={18} /> أو اطلب مباشرة عبر واتساب
            </a>
            <p className="form-privacy full">
              <ShieldCheck size={15} /> بياناتك لا تُشارك مع أي طرف ثالث، وتُستخدم فقط للرد على طلبك.
              نرد عادة خلال يوم عمل واحد.
            </p>
            {message && <div className="notice full">{message}</div>}
          </form>
        )}
      </div>
    </div>
  );
}

const services = [
  { icon: MonitorSmartphone, title: "مواقع تعريفية فاخرة", text: "واجهة تليق بعلامتك وتحوّل الزائر إلى عميل.",
    points: ["تصميم خاص بهويتك", "متجاوب مع كل الشاشات", "نموذج طلب وحجز مدمج"] },
  { icon: ShoppingBag, title: "متاجر إلكترونية", text: "منتجات وسلة ودفع، بتجربة شراء سريعة وواضحة.",
    points: ["سلة وفلاتر وبحث", "ربط واتساب للطلبات", "طلبات منظمة لكل فرع"] },
  { icon: Palette, title: "هوية وتجربة مستخدم", text: "ألوان وخطوط وتفاصيل تصنع انطباعًا لا يُنسى.",
    points: ["هوية بصرية متكاملة", "تجربة استخدام مدروسة", "صور ومحتوى منسجم"] },
  { icon: Code2, title: "تطوير وربط الفروع", text: "كل فرع مربوط بموقعك، وكل طلب محسوب على فرعه.",
    points: ["كل فرع مربوط، وكل طلب محسوب", "قاعدة بيانات آمنة", "سرعة وأداء عالٍ"] },
];

const steps = [
  { n: "01", title: "نسمع فكرتك", text: "مكالمة قصيرة نفهم فيها نشاطك وهدفك من الموقع.", time: "يوم واحد" },
  { n: "02", title: "نصمم الواجهة", text: "تصميم خاص بهويتك تراجعه وتطلب تعديلاتك عليه.", time: "2–4 أيام" },
  { n: "03", title: "نطوّر ونربط", text: "بناء الموقع وربط الطلبات وواتساب وفروعك، بحيث يُحسب كل طلب على فرعه.", time: "3–6 أيام" },
  { n: "04", title: "نطلق وندعم", text: "نشر الموقع على رابطك الرسمي ودعم بعد الإطلاق.", time: "إطلاق فوري" },
];

const plans = [
  { name: "الانطلاقة", desc: "لنشاط يحتاج حضورًا أنيقًا وسريعًا.", featured: false,
    points: ["صفحة رئيسية غنية بالأقسام", "معرض أعمال أو قائمة خدمات", "نموذج طلب يصلك مباشرة", "ربط واتساب وإنستغرام", "تصميم متجاوب مع الجوال"] },
  { name: "الاحترافية", desc: "موقع متكامل بطلبات منظمة لكل فرع.", featured: true,
    points: ["كل مزايا الانطلاقة", "كل فرع مربوط، وكل طلب محسوب", "طلبات كل فرع وحالاتها ظاهرة لك", "صفحات إضافية حسب نشاطك", "حجز أو طلب أونلاين"] },
  { name: "المتجر", desc: "متجر إلكتروني يبيع على مدار الساعة.", featured: false,
    points: ["كل مزايا الاحترافية", "منتجات وسلة شراء وفلاتر", "إدارة منتجات وأسعار", "عروض وكوبونات خصم", "تقارير طلبات ومبيعات"] },
];

const faqs = [
  { q: "كم يستغرق بناء موقعي؟", a: "غالبًا من أسبوع إلى أسبوعين حسب حجم الموقع والمحتوى. نحدد لك جدولًا واضحًا قبل أن نبدأ، ونطلعك على التقدم أولًا بأول." },
  { q: "هل أقدر أعدّل موقعي بنفسي بعد الإطلاق؟", a: "نعم، تقدر تشوف طلبات كل فرع وتعدّل بيانات التواصل بنفسك، ونعلّمك بخطوات بسيطة. والتعديلات الكبيرة نسويها لك." },
  { q: "هل النماذج المعروضة مواقع حقيقية؟", a: "هي نماذج تجريبية كاملة بنيناها لعرض مستوى الشغل: ادخل أي نموذج وجرّب القائمة والسلة والحجز بنفسك. موقعك يُصمم خصيصًا لنشاطك وهويتك." },
  { q: "وش تحتاجون مني للبدء؟", a: "اسم نشاطك وشعارك إن وجد، وصور منتجاتك أو أطباقك، وبيانات التواصل. وإن نقصك شيء نساعدك في تجهيزه." },
  { q: "كيف أعرف السعر؟", a: "أرسل طلبك من النموذج ونرجع لك بعرض سعر واضح حسب احتياجك، بدون التزام. السعر يعتمد على عدد الصفحات والمزايا مثل المتجر أو الحجز." },
];

function Header({ onRequest }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const progressRef = useRef(null);
  useEffect(() => {
    // No React re-render per scroll frame: write the progress bar style
    // directly, cache the page height, and only flip `scrolled` on change.
    let ticking = false, max = 1, wasScrolled = false;
    const measure = () => { max = Math.max(1, document.documentElement.scrollHeight - innerHeight); };
    const update = () => {
      ticking = false;
      const y = scrollY;
      if (progressRef.current)
        progressRef.current.style.transform = `scaleX(${Math.min(1, y / max)})`;
      const isScrolled = y > 24;
      if (isScrolled !== wasScrolled) { wasScrolled = isScrolled; setScrolled(isScrolled); }
    };
    const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    const onResize = () => { measure(); onScroll(); };
    measure(); update();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onResize, { passive: true });
    return () => { removeEventListener("scroll", onScroll); removeEventListener("resize", onResize); };
  }, []);
  const loc = useLocation();
  useEffect(() => setOpen(false), [loc.pathname, loc.hash]);
  const links = [
    ["#gallery", "النماذج التجريبية"], ["#services", "خدماتنا"],
    ["#steps", "طريقة العمل"], ["#plans", "الباقات"], ["#faq", "الأسئلة"], ["#contact", "تواصل"],
  ];
  return (
    <header className={`header ${scrolled ? "scrolled" : ""}`}>
      <span className="scroll-progress" ref={progressRef} aria-hidden="true" />
      <div className="container nav-wrap">
        <Brand />
        <nav className={`nav ${open ? "nav-open" : ""}`} aria-label="التنقل الرئيسي">
          {links.map(([href, label]) => (
            <a key={href} href={`/${href}`} onClick={() => setOpen(false)}>{label}</a>
          ))}
          <button className="btn btn-primary nav-mobile-cta"
            onClick={() => { setOpen(false); onRequest(""); }}>
            اطلب موقعك <ArrowLeft size={16} />
          </button>
        </nav>
        <span className="header-actions">
          <button className="btn btn-primary nav-cta magnetic" onClick={() => onRequest("")} {...magneticHandlers(.22)}>
            اطلب موقعك <ArrowLeft size={16} />
          </button>
          <button className="menu-btn" onClick={() => setOpen(!open)}
            aria-label={open ? "إغلاق القائمة" : "فتح القائمة"} aria-expanded={open}>
            {open ? <X size={26} /> : <Menu size={26} />}
          </button>
        </span>
      </div>
    </header>
  );
}

// Lightweight motion video: loads/plays only when on screen, pauses off
// screen, poster-only for reduced-motion. Muted loop, no audio track.
function LazyVideo({ src, poster, label, className = "" }) {
  const ref = useRef(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => {
        if (e.isIntersecting) { v.play().catch(() => {}); } else { v.pause(); }
      }),
      { threshold: 0.25 }
    );
    io.observe(v);
    return () => io.disconnect();
  }, []);
  return (
    <video ref={ref} className={className} src={src} poster={poster}
      muted loop playsInline preload="none" aria-label={label} />
  );
}

const motionSteps = [
  { n: "01", title: "فكرتك", text: "نشاطك ومنتجاتك وفروعك، نسمعها ونرسم الخطة." },
  { n: "02", title: "التصميم يتحرك", text: "واجهة فخمة بهويتك، صور وأسعار وزر طلب واضح." },
  { n: "03", title: "العميل يطلب بضغطة", text: "يختار أقرب فرع ويطلب، بدون انتظار رد." },
  { n: "04", title: "موقع يبيع عنك", text: "كل فرع مربوط، وكل طلب محسوب على فرعه." },
];
// Four category browsing clips: a real customer scrolling each business
// site, choosing, and ordering. Short muted loops, play only on screen.
const motionCats = [
  { id: "food", title: "مطاعم وأكل", text: "يطلب وجبته ويتتبعها حتى باب بيته",
    demo: "/demo/dar-shawarma", action: "جرّب نموذج مطعم" },
  { id: "fashion", title: "ملابس وأزياء", text: "إعلان تشكيلة، يختار مقاسه ويشتري",
    demo: "/demo/dar-anaqa", action: "جرّب نموذج متجر ملابس" },
  { id: "company", title: "شركات وخدمات", text: "يحجز اجتماعه بيوم ووقت يناسبه",
    request: "موقع شركة", action: "أبغى موقع شركتي كذا" },
  { id: "factory", title: "مصانع وتصنيع", text: "يختار الكمية ويطلب التوريد بضغطة",
    request: "موقع مصنع", action: "أبغى موقع مصنعي كذا" },
];
function MotionShowcase({ onRequest }) {
  return (
    <section className="section motion-section" id="motion">
      <div className="container">
        <SectionHead center eyebrow="شوفها تتحرك" title="زبونك يتصفح… ويطلب بضغطة"
          desc="أربع فئات، وكل وحدة كأن زبون حقيقي داخل موقع نشاطه: يمرّر، يختار، ويطلب — وموقعك يبيع عنه." />
        <div className="motion-cats">
          {motionCats.map((c) => (
            <figure className={`motion-cat motion-${c.id} reveal`} key={c.id}>
              <div className="motion-phone">
                <LazyVideo src={`/videos/cat-${c.id}.mp4`} poster={`/videos/cat-${c.id}.jpg`}
                  label={`فيديو زبون يتصفح موقع ${c.title} ويطلب`} />
                <span className="motion-live"><i /> {c.title}</span>
              </div>
              <figcaption>
                <b>{c.title}</b><span>{c.text}</span>
                {c.demo
                  ? <Link className="motion-cat-link" to={c.demo}>{c.action} <ArrowLeft size={15} /></Link>
                  : <button className="motion-cat-link" onClick={() => onRequest(c.request)}>{c.action} <ArrowLeft size={15} /></button>}
              </figcaption>
            </figure>
          ))}
        </div>
        <ol className="motion-steps">
          {motionSteps.map((s) => (
            <li className="reveal" key={s.n}>
              <span>{s.n}</span>
              <div><h3>{s.title}</h3><p>{s.text}</p></div>
            </li>
          ))}
        </ol>
        <div className="motion-cta reveal">
          <button className="btn btn-primary btn-lg" onClick={() => onRequest("موقع يبيع عني")}>
            أبغى موقعي يبيع كذا <ArrowLeft size={18} />
          </button>
        </div>
      </div>
    </section>
  );
}

function SectionHead({ eyebrow, title, desc, center }) {
  return (
    <div className={`section-head reveal ${center ? "center" : ""}`}>
      <span className="eyebrow">{eyebrow}</span>
      <h2>{title}</h2>
      {desc && <p>{desc}</p>}
    </div>
  );
}


const finderOptions = {
  activity: [
    { id: "مطعم", label: "مطعم", demo: "dar-shawarma", demoName: "دار الشاورما" },
    { id: "كافيه", label: "كافيه", demo: "cafe-rukn", demoName: "كافيه رُكن" },
    { id: "مخبز", label: "مخبز", demo: "lawz-bakery", demoName: "مخبز لوز" },
    { id: "ملابس", label: "ملابس", demo: "dar-anaqa", demoName: "دار الأناقة" },
    { id: "بقالة", label: "بقالة", demo: "souq-alkhayr", demoName: "سوبرماركت الخير" },
    { id: "ورود", label: "ورود", demo: "ward-wa-hadaya", demoName: "ورد وهدايا" },
  ],
  goal: [
    { id: "حضور", label: "حضور أنيق يجلب عملاء", plan: "الانطلاقة" },
    { id: "طلبات", label: "طلبات وحجوزات منظمة", plan: "الاحترافية" },
    { id: "بيع", label: "بيع منتجات أونلاين", plan: "المتجر" },
  ],
};
function PackageFinder({ onRequest }) {
  const [activity, setActivity] = useState(finderOptions.activity[0]);
  const [goal, setGoal] = useState(finderOptions.goal[1]);
  return (
    <section className="section glow-zone" id="finder" {...glowHandlers}>
      <div className="container">
        <div className="finder reveal">
          <div>
            <span className="eyebrow"><Sparkles size={15} /> محدّد الباقة الذكي</span>
            <h2>وش نشاطك؟ ووش هدفك؟</h2>
            <p>اختر، ونقترح عليك النموذج الأقرب لنشاطك والباقة المناسبة لهدفك، ثم اطلب بعرض سعر واضح.</p>
            <div className="finder-group" role="group" aria-label="نوع النشاط">
              {finderOptions.activity.map((a) => (
                <button key={a.demo} className={activity.demo === a.demo ? "on" : ""}
                  onClick={() => setActivity(a)} aria-pressed={activity.demo === a.demo}>{a.label}</button>
              ))}
            </div>
            <div className="finder-group" role="group" aria-label="هدف الموقع">
              {finderOptions.goal.map((g) => (
                <button key={g.id} className={goal.id === g.id ? "on" : ""}
                  onClick={() => setGoal(g)} aria-pressed={goal.id === g.id}>{g.label}</button>
              ))}
            </div>
          </div>
          <div className="finder-result tilt" aria-live="polite" {...tiltHandlers(5)}>
            <span>اقتراحنا لك</span>
            <h3>نموذج {activity.demoName} + باقة {goal.plan}</h3>
            <p>جرّب النموذج الحي أولًا، وإذا عجبك ننفذ مثله بهوية نشاطك وبياناتك الحقيقية.</p>
            <Link className="btn btn-ghost btn-block" to={`/demo/${activity.demo}`}>
              <Eye size={17} /> جرّب نموذج {activity.demoName}
            </Link>
            <button className="btn btn-primary btn-block"
              onClick={() => onRequest(`${activity.id} — باقة ${goal.plan} (مثل ${activity.demoName})`)}>
              اطلب هذا الموقع <ArrowLeft size={16} />
            </button>
          </div>
        </div>
        <div className="compare reveal">
          <div className="compare-col bad tilt" {...tiltHandlers(4)}>
            <h3>موقع عادي يخسرك عملاء</h3>
            <ul>
              <li>قائمة PDF صغيرة لا تُقرأ على الجوال</li>
              <li>لا أسعار ولا زر طلب واضح</li>
              <li>العميل يبحث عن رقمك ولا يجده</li>
              <li>طلبات ضائعة بين الرسائل</li>
              <li>بطيء وصور ثقيلة على الجوال</li>
            </ul>
          </div>
          <div className="compare-vs" aria-hidden="true">VS</div>
          <div className="compare-col good tilt" {...tiltHandlers(6)}>
            <h3>موقع تكوين يبيع عنك</h3>
            <ul>
              <li><Check size={17} /> قائمة بصور وأسعار وطلب بضغطة</li>
              <li><Check size={17} /> تقييمات وعناصر ثقة ظاهرة</li>
              <li><Check size={17} /> زر واتساب وحجز ثابت على الجوال</li>
              <li><Check size={17} /> طلبات منظمة، كل طلب محسوب على فرعه</li>
              <li><Check size={17} /> سريع ومتجاوب مع كل الشاشات</li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  const [filter, setFilter] = useState("الكل");
  const [modal, setModal] = useState(false);
  const [preset, setPreset] = useState("");
  const [settings, setSettings] = useState({ whatsapp: WHATSAPP_NUMBER, instagram: "" });
  const [openFaq, setOpenFaq] = useState(0);
  const [params, setParams] = useSearchParams();
  useReveal(filter);
  useEffect(() => { document.title = "تكوين | TAKWEEN — تصميم وتطوير المواقع"; }, []);
  useEffect(() => {
    const req = params.get("request");
    if (req) {
      setPreset(req); setModal(true);
      const next = new URLSearchParams(params); next.delete("request");
      setParams(next, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (hasSupabase) {
      supabase.from("site_settings").select("key,value").then(({ data }) => {
        if (data) { const s = {}; data.forEach((x) => { if (x.value) s[x.key] = x.value; }); setSettings((prev) => ({ ...prev, ...s })); }
      });
    }
  }, []);
  const categories = ["الكل", "مطعم", "كافيه", "مخبز", "ملابس", "بقالة", "ورود"];
  const filtered = filter === "الكل" ? demos : demos.filter((d) => d.category === filter);
  const request = (business) => { setPreset(business || ""); setModal(true); };
  const waNumber = (settings.whatsapp || WHATSAPP_NUMBER).replace(/\D/g, "");
  const wa = waLink("مرحبًا تكوين، أبغى أطلب موقع لنشاطي وأعرف التفاصيل وعرض السعر.", waNumber);

  return (
    <>
      <Header onRequest={request} />
      <main>
        <section className="hero" id="home" {...heroParallax}>
          <div className="hero-bg" aria-hidden="true"><i /><i /><i /><i /><i /></div>
          <div className="hero-stars" aria-hidden="true">
            {Array.from({ length: 22 }, (_, i) => (
              <i key={i} style={{ "--x": `${(i * 37 + 11) % 97}%`, "--y": `${(i * 23 + 7) % 88}%`,
                "--s": `${2 + (i % 3)}px`, "--d": `${3.4 + (i % 5) * .9}s`, "--dl": `${-(i % 7) * .8}s` }} />
            ))}
          </div>
          <div className="container hero-grid">
            <div className="hero-copy reveal in">
              <span className="eyebrow"><span className="dot" /> استوديو تصميم مواقع عربي</span>
              <h1><span className="kinetic-line"><span>موقعك القادم</span></span><span className="kinetic-line"><span><em>يُبهر من أول ثانية.</em></span></span></h1>
              <p>
نصمم مواقع فاخرة لست فئات نتقنها: مطعم، كافيه، مخبز، ملابس، بقالة، ورود — كل فرع مربوط، وكل طلب محسوب.
              </p>
              <div className="hero-actions">
                <button className="btn btn-primary btn-lg magnetic" onClick={() => request("")} {...magneticHandlers()}>
                  اطلب موقعك الآن <ArrowLeft size={19} />
                </button>
                <a className="btn btn-quiet" href="#gallery">
                  <Eye size={19} /> جرّب النماذج الحية
                </a>
                <a className="btn btn-quiet btn-quiet-wa" href={wa} target="_blank" rel="noreferrer">
                  <MessageCircle size={19} /> اطلب عبر واتساب
                </a>
              </div>
              <ul className="hero-proof">
                <li><BadgeCheck size={18} /> نماذج تجريبية كاملة تتصفحها الآن</li>
                <li><Zap size={18} /> إطلاق سريع على رابطك الرسمي</li>
                <li><ShieldCheck size={18} /> بياناتك وطلباتك محمية</li>
              </ul>
            </div>
            <div className="hero-visual reveal in" aria-hidden="true">
              <div className="hero-orbits"><i /><i /><i /></div>
              <div className="browser-frame">
                <div className="browser-bar"><i /><i /><i /><span>مطعم مذاق — نموذج تجريبي</span></div>
                <div className="browser-body">
                  <img src={demos[0].image.replace("w=1200","w=1600")} alt={`${demos[0].name} — نموذج موقع من تكوين`} width="1040" height="660" fetchPriority="high" />
                  <div className="browser-overlay">
                    <b>حيث تُروى الحكاية على المائدة</b>
                    <span>قائمة موسمية · حجز طاولة</span>
                    <em>احجز طاولتك</em>
                  </div>
                </div>
              </div>
              <div className="phone-frame">
                <img src={demos[3].image} alt={`${demos[3].name} — نموذج موقع من تكوين`} width="392" height="600" loading="lazy" />
                <div className="phone-overlay"><b>كافيه رُكن</b><span>فلات وايت · 19 ر.س</span><em>اطلب الآن</em></div>
              </div>
              <div className="float-chip chip-a"><MessageCircle size={16} /> طلب جديد — محسوب على فرعه</div>
              <div className="float-chip chip-b"><Building2 size={16} /> كل فرع مربوط، وكل طلب محسوب</div>
              <div className="float-chip chip-c"><Star size={16} /> تقييمات تبني الثقة</div>
            </div>
          </div>
          <div className="marquee" aria-hidden="true">
            <div className="marquee-track">
              {[0, 1].map((n) => (
                <span key={n}>
                  مطاعم فاخرة ✦ شاورما ومشاوي ✦ كافيهات مختصة ✦ مخابز وحلويات ✦ ملابس وأزياء ✦ بقالة وتوصيل ✦ ورود وهدايا ✦ مندي يمني ✦ برجر ✦&nbsp;
                </span>
              ))}
            </div>
          </div>
        </section>

        <MotionShowcase onRequest={request} />

        <section className="section has-ghost" id="gallery">
          <span className="ghost-word" aria-hidden="true">نماذج</span>
          <div className="container">
            <SectionHead eyebrow="النماذج التجريبية الحية" title="ادخل الموقع، لا تتفرج على صورة"
              desc="١٠ نماذج حية في ٦ فئات فقط نتقنها: مطعم، كافيه، مخبز، ملابس، بقالة، ورود. كل نموذج موقع كامل بهوية مختلفة: تصفح، اختر فرعك، خصّص طلبك، وتتبعه. هكذا سيبدو موقعك، لكن بهويتك أنت." />
            <div className="filters" role="tablist" aria-label="تصفية النماذج">
              {categories.map((c) => (
                <button key={c} role="tab" aria-selected={filter === c}
                  className={filter === c ? "active" : ""} onClick={() => setFilter(c)}>{c}</button>
              ))}
            </div>
            <div className="sites-grid">
              {filtered.map((d) => (
                <article className="site-card reveal tilt" key={d.slug} {...tiltHandlers(7)}>
                  <div className="site-image">
                    <img src={d.image} alt={`${d.name} — ${d.tag}`} loading="lazy" width="800" height="520" />
                    <span className="site-tag">{d.tag}</span>
                    <span className="site-demo-badge">نموذج تجريبي</span>
                  </div>
                  <div className="site-info">
                    <h3>{d.name}</h3>
                    <p>{d.desc}</p>
                    <div className="site-actions">
                      <Link className="btn btn-primary" to={`/demo/${d.slug}`}>
                        <Eye size={17} /> عرض الموقع التجريبي
                      </Link>
                      <button className="btn btn-ghost"
                        onClick={() => request(`${d.category} — مثل ${d.name}`)}>
                        أريد موقعًا مشابهًا
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <PackageFinder onRequest={request} />
        <section className="section section-alt has-ghost glow-zone" id="services" {...glowHandlers}>
          <span className="ghost-word" aria-hidden="true">خدمات</span>
          <div className="container">
            <SectionHead center eyebrow="خدماتنا" title="كل ما يحتاجه حضورك الرقمي"
              desc="من أول فكرة إلى الإطلاق والدعم، فريق واحد يهتم بالتفاصيل كلها." />
            <div className="services-grid">
              {services.map((s) => (
                <article className="service-card reveal tilt" key={s.title} {...tiltHandlers(6)}>
                  <span className="service-icon"><s.icon size={26} /></span>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                  <ul>{s.points.map((p) => <li key={p}><Check size={16} /> {p}</li>)}</ul>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section has-ghost" id="steps">
          <span className="ghost-word" aria-hidden="true">خطوات</span>
          <div className="container">
            <SectionHead eyebrow="طريقة العمل" title="أربع خطوات، وموقعك حيّ"
              desc="عملية واضحة بلا تعقيد، تعرف فيها وين وصلنا في كل مرحلة." />
            <div className="steps-grid">
              {steps.map((s) => (
                <article className="step-card reveal tilt" key={s.n} {...tiltHandlers(5)}>
                  <span className="step-num">{s.n}</span>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                  <span className="step-time">{s.time}</span>
                </article>
              ))}
            </div>
            <div className="why-band reveal">
              <div>
                <h3>ليش تكوين؟</h3>
                <p>
                  لأننا لا نسلّمك قالبًا جاهزًا، بل موقعًا مصممًا لنشاطك،
                  وفروعك مربوطة بموقعك: كل فرع مربوط، وكل طلب محسوب، ودعم يرد عليك بعد الإطلاق.
                </p>
              </div>
              <ul>
                <li><Check size={18} /> تصميم خاص، لا قوالب مكررة</li>
                <li><Check size={18} /> طلبات وحجوزات تصلك مباشرة، محسوبة على فروعها</li>
                <li><Check size={18} /> سرعة تحميل وتجربة جوال ممتازة</li>
                <li><Check size={18} /> تعديلات ودعم بعد الإطلاق</li>
              </ul>
            </div>
          </div>
        </section>

        <section className="section section-alt has-ghost glow-zone" id="plans" {...glowHandlers}>
          <span className="ghost-word" aria-hidden="true">باقات</span>
          <div className="container">
            <SectionHead center eyebrow="الباقات" title="اختر ما يناسب مرحلتك"
              desc="السعر النهائي يعتمد على احتياجك، اطلب عرض سعر ونرجع لك برقم واضح بلا مفاجآت." />
            <div className="plans-grid">
              {plans.map((p) => (
                <article className={`plan-card reveal tilt ${p.featured ? "featured" : ""}`} key={p.name} {...tiltHandlers(p.featured ? 8 : 6)}>
                  {p.featured && <span className="plan-badge">الأكثر طلبًا</span>}
                  <h3>{p.name}</h3>
                  <p>{p.desc}</p>
                  <ul>{p.points.map((x) => <li key={x}><Check size={17} /> {x}</li>)}</ul>
                  <button className={`btn ${p.featured ? "btn-primary" : "btn-ghost"} btn-block`}
                    onClick={() => request(`باقة ${p.name}`)}>
                    اطلب عرض سعر <ArrowLeft size={16} />
                  </button>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section has-ghost" id="faq">
          <span className="ghost-word" aria-hidden="true">أسئلة</span>
          <div className="container faq-wrap">
            <SectionHead eyebrow="الأسئلة الشائعة" title="قبل ما تسأل، جاوبنا" />
            <div className="faq-list">
              {faqs.map((f, i) => (
                <div className={`faq-item reveal ${openFaq === i ? "open" : ""}`} key={f.q}>
                  <button onClick={() => setOpenFaq(openFaq === i ? -1 : i)} aria-expanded={openFaq === i}>
                    {f.q} <ChevronDown size={20} />
                  </button>
                  <div className="faq-body"><div><p>{f.a}</p></div></div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="section contact-section has-ghost" id="contact">
          <span className="ghost-word" aria-hidden="true">ابدأ</span>
          <div className="container">
            <div className="cta-band reveal glow-zone" {...glowHandlers}>
              <span className="eyebrow"><Rocket size={15} /> الخطوة الأولى تبدأ هنا</span>
              <h2>جاهز يشوف عملاؤك موقعًا<br />يليق بطموحك؟</h2>
              <p>أرسل طلبك اليوم، ونرجع لك بخطة وعرض سعر خلال يوم عمل واحد.</p>
              <button className="btn btn-primary btn-lg magnetic" onClick={() => request("")} {...magneticHandlers()}>
                ابدأ مشروعك الآن <ArrowLeft size={19} />
              </button>
            </div>
            <div className="contact-grid">
              <div className="reveal">
                <SectionHead eyebrow="تواصل معنا" title="خلّنا نسمع فكرتك"
                  desc="شاركنا نبذة عن مشروعك، وسنعود إليك لمناقشة الخطوة المناسبة. نعمل على مشاريع من مختلف المناطق، ونرد عادة خلال يوم عمل." />
                <div className="contact-methods">
                  <a href={wa} target="_blank" rel="noreferrer">
                    <MessageCircle size={20} /> واتساب: <span dir="ltr">+{waNumber}</span> <ArrowLeft size={16} />
                  </a>
                  {settings.instagram && (
                    <a href={settings.instagram} target="_blank" rel="noreferrer">
                      <Instagram size={20} /> حساب إنستغرام <ArrowLeft size={16} />
                    </a>
                  )}
                  <span><Globe2 size={20} /> مواقع عربية RTL مصممة لعملائك</span>
                </div>
              </div>
              <div className="contact-card reveal tilt" {...tiltHandlers(5)}>
                <span className="eyebrow">طلب سريع</span>
                <h3>كل فكرة كبيرة تبدأ برسالة.</h3>
                <p>أربع خانات فقط، وبعدها علينا الباقي: خطة، تصميم، تطوير، وإطلاق.</p>
                <button className="btn btn-primary btn-block" onClick={() => request("")}>
                  أرسل طلبك <Send size={17} />
                </button>
                <a className="btn btn-whatsapp btn-block" href={wa} target="_blank" rel="noreferrer">
                  <MessageCircle size={18} /> أو كلمنا واتساب مباشرة
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>
      <footer className="footer">
        <div className="container footer-main">
          <Brand />
          <p>نصنع حضورًا رقميًا يليق بطموحك.</p>
          <div className="footer-links">
            <a href="#gallery">النماذج</a><a href="#services">خدماتنا</a>
            <a href="#plans">الباقات</a><a href="#contact">تواصل معنا</a>
            <a href={wa} target="_blank" rel="noreferrer"><MessageCircle size={16} /> واتساب <span dir="ltr">+{waNumber}</span></a>
            {settings.instagram && <a href={settings.instagram} target="_blank" rel="noreferrer"><Instagram size={16} /> إنستغرام</a>}
          </div>
        </div>
        <div className="container footer-bottom">
          <span dir="ltr">© {new Date().getFullYear()} TAKWEEN</span>
          <span>جميع الحقوق محفوظة — صُنع بعناية في تكوين</span>
        </div>
      </footer>
      <div className="home-sticky-cta">
        <button className="btn btn-primary" onClick={() => request("")}>اطلب موقعك <ArrowLeft size={16} /></button>
        <a className="btn btn-whatsapp" href={wa} target="_blank" rel="noreferrer"><MessageCircle size={16} /> واتساب</a>
        <a className="btn btn-ghost" href="#gallery"><Eye size={16} /> النماذج</a>
      </div>
      <a className="wa-float home-wa-float" href={wa} target="_blank" rel="noreferrer"
        aria-label="تواصل مع تكوين عبر واتساب">
        <MessageCircle size={27} />
      </a>
      <RequestModal open={modal} close={() => setModal(false)} preset={preset} />
    </>
  );
}
