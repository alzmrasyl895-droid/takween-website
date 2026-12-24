import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import {
  ArrowLeft, BadgeCheck, Check, Eye, Globe2,
  Instagram, Menu, MessageCircle, Rocket,
  Building2, Send, ShieldCheck, Sparkles, X, Zap,
} from "lucide-react";
import { hasSupabase, getSupabase } from "./lib/supabase";
import { trackEvent } from "./lib/shared-db.js";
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
  const [trap, setTrap] = useState("");
  const openedAt = useRef(Date.now());
  useEffect(() => {
    if (open) {
      setForm((f) => ({ ...f, business: preset || f.business }));
      setMessage(""); setSent(false); setTrap(""); openedAt.current = Date.now();
    }
  }, [open, preset]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [open, close]);
  if (!open) return null;
  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    // Anti-spam: honeypot + minimum fill time + per-device cooldown.
    if (trap || Date.now() - openedAt.current < 2500) return;
    const last = Number(localStorage.getItem("takween_last_request") || 0);
    if (Date.now() - last < 60000) { setMessage("وصلنا طلبك قبل قليل. انتظر دقيقة قبل إرسال طلب جديد، أو كلمنا واتساب."); return; }
    const clean = (v, max) => v.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
    const payload = { name: clean(form.name, 80), phone: clean(form.phone, 20), business: clean(form.business, 120), details: clean(form.details, 1000) };
    if (payload.name.length < 2 || !/^[0-9+ ]{9,15}$/.test(payload.phone)) { setMessage("تأكد من الاسم ورقم الجوال ثم حاول مرة أخرى."); return; }
    setBusy(true); setMessage("");
    try {
      if (!hasSupabase) throw new Error("offline");
      const supabase = await getSupabase();
      // Send only the four public columns; status defaults to 'جديد' in the DB.
      const { error } = await supabase.from("requests").insert([payload]);
      if (error) throw error;
      localStorage.setItem("takween_last_request", String(Date.now()));
      trackEvent("request_submit", null, "platform");
      setMessage("وصل طلبك بنجاح! نرد عليك عادة خلال يوم عمل واحد.");
      setSent(true);
      setForm({ name: "", phone: "", business: "", details: "" });
    } catch {
      setMessage("تعذر إرسال الطلب الآن. كلمنا واتساب مباشرة أو حاول بعد قليل.");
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
            <input type="text" name="website" value={trap} onChange={(e) => setTrap(e.target.value)}
              tabIndex={-1} autoComplete="off" aria-hidden="true"
              style={{ position: "absolute", left: "-9999px", width: 1, height: 1, opacity: 0 }} />
            <label><span>الاسم <em>*</em></span>
              <input required autoFocus={typeof window !== "undefined" && window.matchMedia("(hover:hover) and (pointer:fine)").matches} name="name" maxLength={80} value={form.name} onChange={update} placeholder="اسمك" autoComplete="name" />
            </label>
            <label><span>رقم التواصل (واتساب) <em>*</em></span>
              <input required name="phone" maxLength={20} value={form.phone} onChange={update}
                placeholder="05xxxxxxxx" pattern="[0-9+ ]{9,15}" title="رقم جوال صحيح" inputMode="tel" autoComplete="tel" />
            </label>
            <label className="full">نوع النشاط أو الموقع المطلوب
              <input name="business" maxLength={120} value={form.business} onChange={update}
                placeholder="مثال: مطعم، كافيه، مخبز، ملابس، بقالة، ورود..." />
            </label>
            <label className="full">تفاصيل إضافية
              <textarea name="details" rows="3" maxLength={1000} value={form.details} onChange={update}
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
            {message && <div className="notice full" role="status" aria-live="polite">{message}</div>}
          </form>
        )}
      </div>
    </div>
  );
}



const plans = [
  { name: "الانطلاقة", desc: "لنشاط يحتاج حضورًا أنيقًا وسريعًا.", featured: false,
    points: ["صفحة رئيسية غنية بالأقسام", "معرض أعمال أو قائمة خدمات", "نموذج طلب يصلك مباشرة", "ربط واتساب وإنستغرام", "تصميم متجاوب مع الجوال"] },
  { name: "الاحترافية", desc: "موقع متكامل بطلبات منظمة لكل فرع.", featured: true,
    points: ["كل مزايا الانطلاقة", "كل فرع مربوط، وكل طلب محسوب", "طلبات كل فرع وحالاتها ظاهرة لك", "صفحات إضافية حسب نشاطك", "حجز أو طلب أونلاين"] },
  { name: "المتجر", desc: "متجر إلكتروني يبيع على مدار الساعة.", featured: false,
    points: ["كل مزايا الاحترافية", "منتجات وسلة شراء وفلاتر", "إدارة منتجات وأسعار", "عروض وكوبونات خصم", "تقارير طلبات ومبيعات"] },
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
    ["#motion", "شوفها تتحرك"], ["#gallery", "النماذج"], ["/assistant", "المساعد"], ["#plans", "الباقات"], ["#contact", "تواصل"],
  ];
  return (
    <header className={`header ${scrolled ? "scrolled" : ""}`}>
      <span className="scroll-progress" ref={progressRef} aria-hidden="true" />
      <div className="container nav-wrap">
        <Brand />
        <nav className={`nav ${open ? "nav-open" : ""}`} aria-label="التنقل الرئيسي">
          {links.map(([href, label]) => (
            <a key={href} href={href.startsWith("/") ? href : `/${href}`} onClick={() => setOpen(false)}>{label}</a>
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
    if (navigator.connection?.saveData) return;
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => {
        if (e.isIntersecting) {
          if (window.innerWidth <= 900) document.querySelectorAll("video").forEach((o) => { if (o !== v) o.pause(); });
          v.play().catch(() => {});
        } else { v.pause(); }
      }),
      { threshold: 0.35, rootMargin: "60px 0px" }
    );
    io.observe(v);
    return () => io.disconnect();
  }, []);
  return (
    <video ref={ref} className={className} src={src} poster={poster}
      muted loop playsInline preload="none" aria-label={label}
      onClick={(e) => { const v = e.currentTarget; v.paused ? v.play().catch(() => {}) : v.pause(); }} />
  );
}

// Four category browsing clips: a real customer scrolling each business
// site, choosing, and ordering. Short muted loops, play only on screen.
const motionCats = [
  { id: "food", title: "مطعم", text: "يطلب وجبته ويتتبعها حتى باب بيته",
    demo: "/demo/dar-shawarma", action: "جرّب نموذج مطعم" },
  { id: "fashion", title: "محل ملابس", text: "إعلان تشكيلة، يختار مقاسه ويشتري",
    demo: "/demo/dar-anaqa", action: "جرّب نموذج متجر ملابس" },
  { id: "grocery", title: "بقالة", text: "مقاضي طازجة تُجهَّز وتوصل بموعدها",
    demo: "/demo/souq-alkhayr", action: "جرّب نموذج بقالة" },
  { id: "flowers", title: "محل ورود", text: "ينسّق باقته وبطاقة إهدائه وتوصل اليوم",
    demo: "/demo/ward-wa-hadaya", action: "جرّب نموذج محل ورود" },
];
const cardArgument = { "مطعم":"يبني وجبته ويتتبعها", "كافيه":"يطلب ويحجز ركنه", "مخبز":"يطلب قبل ما يخلص الفرن",
  "ملابس":"يشتري الإطلالة كاملة", "بقالة":"مقاضيه توصل بموعدها", "ورود":"هديته توصل اليوم" };
function MotionShowcase({ onRequest }) {
  return (
    <section className="section motion-section" id="motion">
      <div className="container">
        <SectionHead center eyebrow="شوفها تتحرك" title="زبونك يتصفح… ويطلب بضغطة"
          desc="مطعم، ملابس، بقالة، ورود — زبونك يتصفح ويطلب، وكل فرع مربوط وكل طلب محسوب." />
        <div className="motion-cats">
          {motionCats.map((c, i) => (
            <figure className={`motion-cat motion-${c.id} reveal`} key={c.id} style={{ "--i": i }}>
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



export default function Home() {
  const [filter, setFilter] = useState("الكل");
  const [modal, setModal] = useState(false);
  const [preset, setPreset] = useState("");
  const [settings, setSettings] = useState({ whatsapp: WHATSAPP_NUMBER, instagram: "" });
  const [gallery, setGallery] = useState(demos);
  const [params, setParams] = useSearchParams();
  useReveal(filter);
  // Lenis (darkroomengineering/lenis, MIT) smooth scroll — desktop fine-pointer
  // only, dynamically imported so phones download zero extra bytes.
  useEffect(() => {
    if (!finePointer() || innerWidth < 901) return;
    let lenis, dead = false;
    import("lenis").then(({ default: Lenis }) => {
      if (dead) return;
      lenis = new Lenis({ lerp: 0.09, anchors: { offset: -96 }, autoRaf: true });
    }).catch(() => {});
    return () => { dead = true; lenis?.destroy(); };
  }, []);
  useEffect(() => { document.title = "منصة تكوين | TAKWEEN — تصميم مواقع ومتاجر للمطاعم والمحلات في اليمن والسعودية"; }, []);
  useEffect(() => {
    const req = params.get("request");
    if (req) {
      setPreset(String(req).slice(0, 120)); setModal(true);
      const next = new URLSearchParams(params); next.delete("request");
      setParams(next, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const hashId = location.hash.slice(1);
    if (["home", "motion", "gallery", "plans", "contact"].includes(hashId))
      setTimeout(() => document.getElementById(hashId)?.scrollIntoView({ behavior: "smooth" }), 80);
  }, []);
  useEffect(() => {
    if (hasSupabase) {
      // Cache public settings/gallery 5 min: 10 simultaneous visitors
      // must not mean 20 fresh database queries every page load.
      try {
        const cached = JSON.parse(localStorage.getItem("takween-public-cache-v2") || "null");
        if (cached && Date.now() - cached.at < 300000) {
          if (cached.settings) setSettings((prev) => ({ ...prev, ...cached.settings }));
          if (cached.gallery?.length) setGallery(cached.gallery);
          return;
        }
      } catch {}
      const run = () => getSupabase().then(async (supabase) => {
        if (!supabase) return;
        const { data } = await supabase.from("site_settings").select("key,value").in("key", ["whatsapp", "instagram"]);
        if (data) { const s = {}; data.forEach((x) => { if (x.value) s[x.key] = x.value; }); setSettings((prev) => ({ ...prev, ...s })); }
        // Dashboard gallery control: published model rows override the
        // curated cards (name/category/tag/desc/image); a hidden model
        // disappears from the gallery. No rows yet = curated gallery.
        const { data: rows } = await supabase.from("sites")
          .select("slug,title,category,tag,desc,image").eq("published", true);
        if (rows?.length) {
          const cats = ["مطعم", "كافيه", "مخبز", "ملابس", "بقالة", "ورود"];
          const bySlug = new Map(rows.filter((r) => r.slug).map((r) => [r.slug, r]));
          const merged = demos.filter((d) => bySlug.has(d.slug)).map((d) => {
            if (d.slug === "cafe-rukn") return d; // Oat & Ember card is curated
            const r = bySlug.get(d.slug);
            return { ...d,
              name: String(r.title || d.name).slice(0, 80),
              category: cats.includes(r.category) ? r.category : d.category,
              tag: String(r.tag || d.tag).slice(0, 60),
              desc: String(r.desc || d.desc).slice(0, 300),
              image: (() => { try { const h = new URL(r.image).hostname;
                return ["images.unsplash.com","images.pexels.com"].includes(h) ? r.image : d.image;
              } catch { return d.image; } })() };
          });
          if (merged.length) {
            setGallery(merged);
            try { localStorage.setItem("takween-public-cache-v2",
              JSON.stringify({ at: Date.now(), gallery: merged })); } catch {}
          }
        }
      }).catch(() => {});
      if ("requestIdleCallback" in window) requestIdleCallback(run, { timeout: 2500 });
      else setTimeout(run, 900);
    }
  }, []);
  const categories = ["الكل", "مطعم", "كافيه", "مخبز", "ملابس", "بقالة", "ورود"];
  const filtered = filter === "الكل" ? gallery : gallery.filter((d) => d.category === filter);
  const request = (business) => { setPreset(business || ""); setModal(true); };
  const standalone = typeof window !== "undefined" &&
    (window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone);
  const rawWa = String(settings.whatsapp || "").replace(/\D/g, "");
  const waNumber = /^[0-9]{9,15}$/.test(rawWa) ? rawWa : WHATSAPP_NUMBER;
  const instagramUrl = /^https:\/\/(www\.)?instagram\.com\/[A-Za-z0-9._\/-]+$/.test(settings.instagram || "") ? settings.instagram : "";
  const wa = waLink("مرحبًا تكوين، أبغى أطلب موقع لنشاطي وأعرف التفاصيل وعرض السعر.", waNumber);

  return (
    <>
      <a className="skip-link" href="#gallery">تخطَّ إلى النماذج</a>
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
              <p>مواقع فاخرة لمطعمك وكافيهك ومخبزك ومحلك وبقالتك وورودك — كل فرع مربوط، وكل طلب محسوب.</p>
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
            </div>
            <div className="hero-visual reveal in" aria-hidden="true">
              <div className="hero-orbits"><i /><i /><i /></div>
              <div className="browser-frame">
                <div className="browser-bar"><i /><i /><i /><span>مطعم مذاق — نموذج تجريبي</span></div>
                <div className="browser-body">
                  <img referrerPolicy="no-referrer" src={demos[0].image.replace("w=800","w=900")} srcSet={`${demos[0].image.replace("w=800","w=560")} 560w, ${demos[0].image.replace("w=800","w=900")} 900w, ${demos[0].image.replace("w=800","w=1400")} 1400w`} sizes="(max-width:900px) 92vw, 1040px" decoding="async" alt={`${demos[0].name} — نموذج موقع من تكوين`} width="1040" height="660" fetchpriority="high" />
                  <div className="browser-overlay">
                    <b>حيث تُروى الحكاية على المائدة</b>
                    <span>قائمة موسمية · حجز طاولة</span>
                    <em>احجز طاولتك</em>
                  </div>
                </div>
              </div>
              <div className="phone-frame">
                <img referrerPolicy="no-referrer" src={(demos.find((d)=>d.slug==="cafe-rukn")||demos[0]).image} alt="شوفان وجمر — نموذج موقع من تكوين" width="392" height="600" loading="lazy" />
                <div className="phone-overlay"><b>شوفان وجمر</b><span>اسكبها دوّامات</span><em>جرّب النموذج</em></div>
              </div>
              <div className="float-chip chip-a"><MessageCircle size={16} /> طلب جديد — محسوب على فرعه</div>
              <div className="float-chip chip-b"><Building2 size={16} /> كل فرع مربوط، وكل طلب محسوب</div>
            </div>
          </div>
        </section>

        <MotionShowcase onRequest={request} />

        <section className="section has-ghost" id="gallery">
          <span className="ghost-word" aria-hidden="true">نماذج</span>
          <div className="container">
            <SectionHead eyebrow="النماذج التجريبية الحية" title="ادخل الموقع، لا تتفرج على صورة"
              desc="١٠ نماذج حية في ٦ فئات: مطعم، كافيه، مخبز، ملابس، بقالة، ورود. ادخل وجرّب بنفسك." />
            <div className="filters" role="group" aria-label="تصفية النماذج">
              {categories.map((c) => (
                <button key={c} aria-pressed={filter === c}
                  className={filter === c ? "active" : ""} onClick={() => setFilter(c)}>{c}</button>
              ))}
            </div>
            <div className="sites-grid">
              {filtered.map((d, i) => (
                <article className="site-card reveal tilt" key={d.slug} style={{ "--i": i % 6 }} {...tiltHandlers(7)}>
                  <div className="site-image">
                    <img referrerPolicy="no-referrer" src={d.image.replace("w=800", "w=520")} alt={`${d.name} — ${d.tag}`} loading="lazy" decoding="async" width="800" height="520" />
                    <span className="site-tag">{d.tag}</span>
                    <span className="site-demo-badge">نموذج تجريبي</span>
                  </div>
                  <div className="site-info">
                    <h3>{d.name}</h3>
                    <p>{d.desc}</p>
                    <span className="site-argument">✦ {cardArgument[d.category]}</span>
                    <div className="site-actions">
                      {d.slug === "cafe-rukn"
                        ? <a className="btn btn-primary" href="/oat-ember"
                            {...(standalone ? {} : { target: "_blank", rel: "noreferrer" })}>
                            <Eye size={15} /> جرّب النموذج
                          </a>
                        : <Link className="btn btn-primary" to={`/demo/${d.slug}`}
                            {...(standalone ? {} : { target: "_blank", rel: "noreferrer" })}>
                            <Eye size={15} /> جرّب النموذج
                          </Link>}
                      <button className="btn btn-ghost"
                        onClick={() => request(`${d.category} — مثل ${d.name}`)}>
                        أريد مثله
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>



        <section className="section section-alt has-ghost glow-zone" id="plans" {...glowHandlers}>
          <span className="ghost-word" aria-hidden="true">باقات</span>
          <div className="container">
            <SectionHead center eyebrow="الباقات" title="اختر ما يناسب مرحلتك"
              desc="اطلب عرض سعر ونرجع لك برقم واضح." />
            <div className="plans-grid">
              {plans.map((p, i) => (
                <article className={`plan-card reveal tilt ${p.featured ? "featured" : ""}`} key={p.name} style={{ "--i": i }} {...tiltHandlers(p.featured ? 8 : 6)}>
                  {p.featured && <span className="plan-badge">الأكثر طلبًا</span>}
                  <h3>{p.name}</h3>
                  <p>{p.desc}</p>
                  <ul>{p.points.slice(0, 3).map((x) => <li key={x}><Check size={17} /> {x}</li>)}</ul>
                  <button className={`btn ${p.featured ? "btn-primary" : "btn-ghost"} btn-block`}
                    onClick={() => request(`باقة ${p.name}`)}>
                    اطلب عرض سعر <ArrowLeft size={16} />
                  </button>
                </article>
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
              <p>أرسل طلبك، ونرجع لك بعرض سعر خلال يوم عمل.</p>
              <div className="hero-actions cta-actions">
                <button className="btn btn-primary btn-lg magnetic" onClick={() => request("")} {...magneticHandlers()}>
                  ابدأ مشروعك الآن <ArrowLeft size={19} />
                </button>
                <a className="btn btn-whatsapp btn-lg" href={wa} target="_blank" rel="noreferrer">
                  <MessageCircle size={19} /> واتساب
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
            <a href="#gallery">النماذج</a><a href="/assistant">مساعد تكوين</a><a href="#plans">الباقات</a><a href="#contact">تواصل معنا</a>
            <a href={wa} target="_blank" rel="noreferrer"><MessageCircle size={16} /> واتساب <span dir="ltr">+{waNumber}</span></a>
            {instagramUrl && <a href={instagramUrl} target="_blank" rel="noreferrer"><Instagram size={16} /> إنستغرام</a>}
          </div>
        </div>
        <div className="container footer-bottom">
          <span dir="ltr">© {new Date().getFullYear()} TAKWEEN</span>
          <span>جميع الحقوق محفوظة — صُنع بعناية في تكوين</span>
        </div>
      </footer>
      <a className="wa-float home-wa-float" href={wa} target="_blank" rel="noreferrer"
        aria-label="تواصل مع تكوين عبر واتساب">
        <MessageCircle size={20} /><span>واتساب</span>
      </a>
      <RequestModal open={modal} close={() => setModal(false)} preset={preset} />
    </>
  );
}
