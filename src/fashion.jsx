import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft, ArrowRight, Check, ChevronLeft, ChevronRight, Cloud, Heart,
  Leaf, Pause, Play, Plus, Ruler, ShoppingBag, Truck, Wind, X,
} from "lucide-react";

// Original TAKWEEN interpretation of two motion-commerce ideas:
// 1) a colourway picker whose whole stage re-themes per product, and
// 2) a 3D-ring "try the look" runway with pins + a pieces panel.
// All names, prices and images are our own demo content.
const money = (n) => `${Math.round(n)} ر.س`;
const uimg = (id, w = 900) =>
  `https://images.unsplash.com/photo-${id}?w=${w}&q=82&auto=format&fit=crop`;
const reduced = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const COLOURWAYS = [
  { name: "انسياب القطب", color: "جليدي", price: 349, img: uimg("1595950653106-6c9ebd614d3a"),
    theme: { a: "#9aa8bd", b: "#e2e8f1", deep: "#6f7f99", ink: "#1e2a44", sub: "#3e4e6a", accent: "#5e7690", pale: "#eef2f8", disc: "#eaf0f7" } },
  { name: "موجة الشاطئ", color: "سماوي", price: 359, img: uimg("1608231387042-66d1773070a5"), isNew: true,
    theme: { a: "#7db4d6", b: "#ddeff8", deep: "#4c8db8", ink: "#12304a", sub: "#2d5470", accent: "#1e6e74", pale: "#eaf6fc", disc: "#e6f4fa" } },
  { name: "درب الزيتون", color: "زيتوني", price: 339, img: uimg("1460353581641-37baddab0fa2"),
    theme: { a: "#bfaf78", b: "#efe6c6", deep: "#9a8a50", ink: "#33300f", sub: "#57532a", accent: "#5f6a2e", pale: "#f8f3de", disc: "#f3eedb" } },
  { name: "شرارة الليمون", color: "ليموني", price: 379, img: uimg("1560769629-975ec94e6a86"),
    theme: { a: "#2b2d2a", b: "#4a4d47", deep: "#1a1b19", ink: "#f1f0e6", sub: "#b9bbae", accent: "#c8f04a", pale: "#e4f5a8", disc: "#ecede6" } },
  { name: "رمل الصحراء", color: "رملي", price: 329, img: uimg("1491553895911-0055eca6402d"),
    theme: { a: "#d2a47a", b: "#f4dec4", deep: "#b07e52", ink: "#3b2416", sub: "#6a4630", accent: "#7a4a2a", pale: "#fbebda", disc: "#f6ece2" } },
  { name: "جمرة الغروب", color: "برتقالي", price: 369, img: uimg("1549298916-b41d501d3772"),
    theme: { a: "#ec8961", b: "#fbcdaa", deep: "#cd5c34", ink: "#2a1a14", sub: "#5a3426", accent: "#c2461a", pale: "#fce4d4", disc: "#f4e9e2" } },
  { name: "ورد الطائف", color: "وردي", price: 359, img: uimg("1606107557195-0e29a4b5b4aa"), isNew: true,
    theme: { a: "#e99cb1", b: "#fbdde6", deep: "#cc6f8a", ink: "#4a1626", sub: "#7a3a4e", accent: "#d0607a", pale: "#fdeaf0", disc: "#fbeff3" } },
  { name: "ليل العاصمة", color: "كحلي", price: 389, img: uimg("1542291026-7eec264c27ff"),
    theme: { a: "#22305e", b: "#3e5191", deep: "#141d3e", ink: "#f4efe2", sub: "#b9c0d8", accent: "#f4c430", pale: "#f4d35e", disc: "#e9ecf4" } },
];
const SIZES = ["40", "41", "42", "43", "44", "45", "46"];

function ColourwayHero({ demo, cartTotal, onAdd }) {
  const [idx, setIdx] = useState(5);
  const [dir, setDir] = useState(1);
  const [size, setSize] = useState("42");
  const [wish, setWish] = useState(false);
  const [guide, setGuide] = useState(false);
  const [badge, setBadge] = useState(0);
  const touched = useRef(false);
  const stageRef = useRef(null);
  const bagRef = useRef(null);
  const shoeRef = useRef(null);
  const lock = useRef(0);
  const cw = COLOURWAYS[idx];
  const t = cw.theme;

  const go = useCallback((next, d = 1) => {
    setDir(d);
    setIdx(((next % COLOURWAYS.length) + COLOURWAYS.length) % COLOURWAYS.length);
  }, []);
  const step = useCallback((d) => {
    const now = Date.now();
    if (now - lock.current < 650) return;
    lock.current = now;
    touched.current = true;
    setIdx((v) => {
      const n = v + d;
      if (n < 0 || n >= COLOURWAYS.length) return v;
      setDir(d);
      return n;
    });
  }, []);

  // Autoplay until first interaction.
  useEffect(() => {
    if (reduced()) return;
    const id = setInterval(() => {
      if (!touched.current) go(idx + 1, 1);
    }, 4200);
    return () => clearInterval(id);
  }, [idx, go]);

  // Wheel stepping on desktop stage (non-passive so we can hold the page).
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    let acc = 0;
    const onWheel = (e) => {
      if (window.innerWidth < 900 || reduced()) return;
      acc += Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (Math.abs(acc) < 60) return;
      const d = acc > 0 ? 1 : -1;
      acc = 0;
      const can = d > 0 ? idx < COLOURWAYS.length - 1 : idx > 0;
      if (can) { e.preventDefault(); step(d); }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [idx, step]);

  const touch = useRef(null);
  const swipe = {
    onTouchStart: (e) => { touch.current = e.touches[0].clientX; },
    onTouchEnd: (e) => {
      if (touch.current == null) return;
      const dx = e.changedTouches[0].clientX - touch.current;
      touch.current = null;
      if (Math.abs(dx) > 45) step(dx < 0 ? 1 : -1);
    },
  };

  const addToBag = () => {
    touched.current = true;
    const item = { name: `حذاء ${cw.name}`, price: cw.price, img: cw.img };
    // Fly a copy of the shoe into the bag button, then commit the add.
    const from = shoeRef.current?.getBoundingClientRect();
    const to = bagRef.current?.getBoundingClientRect();
    if (from && to && !reduced() && document.body.animate) {
      const fly = document.createElement("img");
      fly.src = cw.img; fly.alt = ""; fly.className = "cw-flyer";
      Object.assign(fly.style, {
        left: `${from.left}px`, top: `${from.top}px`,
        width: `${from.width}px`, height: `${from.height}px`,
      });
      document.body.appendChild(fly);
      const dx = to.left + to.width / 2 - (from.left + from.width / 2);
      const dy = to.top + to.height / 2 - (from.top + from.height / 2);
      fly.animate([
        { transform: "translate(0,0) scale(1) rotate(0deg)", opacity: 1 },
        { transform: `translate(${dx * .55}px,${dy - 150}px) scale(.45) rotate(-12deg)`, opacity: 1, offset: .55 },
        { transform: `translate(${dx}px,${dy}px) scale(.08) rotate(-20deg)`, opacity: .2 },
      ], { duration: 900, easing: "cubic-bezier(.45,0,.35,1)" }).onfinish = () => fly.remove();
    }
    setTimeout(() => { setBadge((b) => b + 1); onAdd(item, 1, `مقاس ${size} · ${cw.color}`); }, reduced() ? 0 : 780);
  };

  const shipPct = Math.min(100, (cartTotal / demo.freeAbove) * 100);
  const vars = {
    "--cw-a": t.a, "--cw-b": t.b, "--cw-deep": t.deep, "--cw-ink": t.ink,
    "--cw-sub": t.sub, "--cw-accent": t.accent, "--cw-pale": t.pale, "--cw-disc": t.disc,
  };
  return (
    <section className="cw" style={vars} ref={stageRef} {...swipe}
      aria-label="مبدّل ألوان الحذاء — مرّر أو اسحب لتغيير اللون">
      <div className="cw-top">
        <div className="cw-member">
          <span className="cw-hex cw-hex-avatar"><img referrerPolicy="no-referrer" src={cw.img} alt="" width="64" height="64" /></span>
          <span className="cw-points"><small>نقاط العضو</small><b>٢٬٢٣٠</b></span>
          <span className="cw-gold">ذهبي</span>
        </div>
        <div className="cw-facts">
          <span className="cw-word">أحذية</span>
          <div className="cw-fact-head">
            <span className="cw-hex"><b>{String(idx + 1).padStart(2, "0")}</b></span>
            <span><b key={cw.name} className="cw-slide">{cw.name}</b>
              <small>جري · {cw.color}</small></span>
          </div>
          {[[Cloud, "نعل رغوي", "راحة"], [Wind, "قماش يتنفس", "خفيف"], [Leaf, "أربطة معاد تدويرها", "بيئي"]]
            .map(([Icon, title, sub]) => (
              <div className="cw-fact" key={title}>
                <span className="cw-hex cw-hex-sm"><Icon size={20} /></span>
                <span><b>{title}</b><small>{sub}</small></span>
              </div>
            ))}
        </div>
      </div>

      <div className="cw-stage">
        <h2 className="cw-giant" aria-hidden="true"><span key={cw.name} className="cw-giant-in">
          {cw.name.split(" ").map((w, wi) => (
            <span className="cw-word-mask" key={wi}>
              {[...w].map((ch, ci) => (
                <span className="cw-ch" key={ci} style={{ animationDelay: `${ci * 45 + wi * 160}ms` }}>{ch}</span>
              ))}
            </span>
          ))}
          </span>
        </h2>
        <span className="cw-shadow" aria-hidden="true" />
        <img referrerPolicy="no-referrer" ref={shoeRef} key={cw.name} src={cw.img} alt={`حذاء ${cw.name} — ${cw.color}`}
          className={`cw-shoe ${dir > 0 ? "from-next" : "from-prev"}`}
          width="900" height="600" draggable="false" />
      </div>

      <div className="cw-selector" role="group" aria-label="اختر اللون">
        <button className="cw-arrow" onClick={() => step(-1)} disabled={idx === 0} aria-label="اللون السابق"><ChevronRight size={20} /></button>
        <div className="cw-rail">
          {COLOURWAYS.map((c, i) => (
            <button key={c.name} className={`cw-thumb ${i === idx ? "on" : ""}`}
              aria-pressed={i === idx} aria-label={`${c.name} — ${c.color}`}
              onClick={() => { touched.current = true; go(i, i > idx ? 1 : -1); }}>
              {c.isNew && <i className="cw-new" aria-hidden="true" />}
              <span className="cw-disc"><img referrerPolicy="no-referrer" src={c.img} alt="" loading="lazy" width="120" height="90" /></span>
              {i === idx && <span className="cw-select"><i /></span>}
            </button>
          ))}
        </div>
        <button className="cw-arrow" onClick={() => step(1)} disabled={idx === COLOURWAYS.length - 1} aria-label="اللون التالي"><ChevronLeft size={20} /></button>
      </div>
      <p className="cw-desc">قماش خفيف يتنفس على نعل رغوي منحوت. مصمم للجري الطويل ومشاوير المدينة اليومية.</p>

      <div className="cw-bottom">
        <button className="cw-action" onClick={() => setGuide((g) => !g)} aria-expanded={guide}>
          <span className="cw-key"><Ruler size={16} /></span> دليل المقاسات
        </button>
        <div className="cw-sizes" role="group" aria-label="اختر المقاس">
          {SIZES.map((s) => (
            <button key={s} className={size === s ? "on" : ""} aria-pressed={size === s}
              onClick={() => { touched.current = true; setSize(s); }}>{s}</button>
          ))}
        </div>
        <button className="cw-action" onClick={() => setWish((w) => !w)} aria-pressed={wish}>
          <span className="cw-key"><Heart size={16} fill={wish ? "currentColor" : "none"} /></span>
          {wish ? "في المفضلة" : "المفضلة"}
        </button>
        <button className="cw-action cw-add" ref={bagRef} onClick={addToBag}>
          <span className="cw-key"><ShoppingBag size={16} />
            {badge > 0 && <em key={badge} className="cw-badge">{badge}</em>}</span>
          أضف للسلة · {money(cw.price)}
        </button>
      </div>
      {guide && (
        <p className="cw-guide" role="status">دليل المقاسات: مقاس ٤٢ يناسب قدمًا بطول ٢٦٫٥ سم تقريبًا. بين مقاسين؟ اختر الأكبر للجري الطويل.</p>
      )}
      <div className="cw-ship" aria-label="تقدم الشحن المجاني">
        <Truck size={20} />
        <span className="cw-ship-bar"><i style={{ width: `${shipPct}%` }} /></span>
        <b>{cartTotal >= demo.freeAbove
          ? "شحنك مجاني ✓"
          : `${money(cartTotal)} / ${money(demo.freeAbove)} للشحن المجاني`}</b>
      </div>
    </section>
  );
}

const LOOKS = [
  { name: "إطلالة المدينة", img: uimg("1515886657613-9f3515b0c78f", 700), pieces: [
    { name: "معطف خفيف", price: 449, img: uimg("1539109136881-3be0616acf4b", 300), sizes: ["S", "M", "L", "XL"] },
    { name: "قميص كتان صيفي", price: 189, img: uimg("1521572163474-6864f9cf17ab", 300), sizes: ["S", "M", "L", "XL"] },
    { name: "حذاء انسياب القطب", price: 349, img: uimg("1595950653106-6c9ebd614d3a", 300), sizes: SIZES } ] },
  { name: "افتتاح المعرض", img: uimg("1529139574466-a303027c1d8b", 700), pieces: [
    { name: "فستان انسيابي", price: 529, img: uimg("1509631179647-0177331693ae", 300), sizes: ["S", "M", "L"] },
    { name: "حقيبة جلد طبيعي", price: 429, img: uimg("1584917865442-de89df76afd3", 300), sizes: ["قياسي"] },
    { name: "حذاء ورد الطائف", price: 359, img: uimg("1606107557195-0e29a4b5b4aa", 300), sizes: SIZES } ] },
  { name: "يوم الاستوديو", img: uimg("1552374196-1ab2a1c593e8", 700), pieces: [
    { name: "تيشيرت قطن عضوي", price: 99, img: uimg("1523381210434-271e8be1f52b", 300), sizes: ["S", "M", "L", "XL"] },
    { name: "ساعة كلاسيكية", price: 549, img: uimg("1523275335684-37898b6baf30", 300), sizes: ["قياسي"] },
    { name: "حذاء ليل العاصمة", price: 389, img: uimg("1542291026-7eec264c27ff", 300), sizes: SIZES } ] },
  { name: "تسوق العطلة", img: uimg("1483985988355-763728e1935b", 700), pieces: [
    { name: "عباية انسيابية", price: 349, img: uimg("1445205170230-053b83016050", 300), sizes: ["S", "M", "L", "XL"] },
    { name: "حقيبة جلد طبيعي", price: 429, img: uimg("1584917865442-de89df76afd3", 300), sizes: ["قياسي"] },
    { name: "حذاء موجة الشاطئ", price: 359, img: uimg("1608231387042-66d1773070a5", 300), sizes: SIZES } ] },
  { name: "أبيض على أبيض", img: uimg("1496747611176-843222e1e57c", 700), pieces: [
    { name: "قميص كتان صيفي", price: 189, img: uimg("1521572163474-6864f9cf17ab", 300), sizes: ["S", "M", "L", "XL"] },
    { name: "معطف خفيف", price: 449, img: uimg("1539109136881-3be0616acf4b", 300), sizes: ["S", "M", "L", "XL"] },
    { name: "حذاء رمل الصحراء", price: 329, img: uimg("1491553895911-0055eca6402d", 300), sizes: SIZES } ] },
  { name: "لمسة المعرض", img: uimg("1539109136881-3be0616acf4b", 700), pieces: [
    { name: "فستان انسيابي", price: 529, img: uimg("1509631179647-0177331693ae", 300), sizes: ["S", "M", "L"] },
    { name: "ساعة كلاسيكية", price: 549, img: uimg("1523275335684-37898b6baf30", 300), sizes: ["قياسي"] },
    { name: "حذاء جمرة الغروب", price: 369, img: uimg("1549298916-b41d501d3772", 300), sizes: SIZES } ] },
];
const PIN_POS = [[50, 26], [44, 55], [52, 86]];

function Runway({ onAdd }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(!reduced());
  const [popup, setPopup] = useState(false);
  const [hot, setHot] = useState(-1);
  const [openPiece, setOpenPiece] = useState(-1);
  const [sizes, setSizes] = useState({});
  const [added, setAdded] = useState({});
  const [pos, setPos] = useState(0);
  const target = useRef(0);
  const raf = useRef(0);
  const look = LOOKS[index];

  const moveTo = useCallback((t) => {
    target.current = t;
    setIndex(((Math.round(t) % LOOKS.length) + LOOKS.length) % LOOKS.length);
    setHot(-1); setOpenPiece(-1);
    if (reduced()) { setPos(t); return; }
    cancelAnimationFrame(raf.current);
    let cur = null, vel = 0, last = performance.now();
    const tick = (now) => {
      if (cur === null) cur = posRef.current;
      const dt = Math.min(.034, (now - last) / 1000); last = now;
      const acc = -95 * (cur - target.current) - 19.5 * vel;
      vel += acc * dt; cur += vel * dt;
      if (Math.abs(cur - target.current) < .001 && Math.abs(vel) < .001) {
        setPos(target.current); posRef.current = target.current; return;
      }
      posRef.current = cur; setPos(cur);
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  }, []);
  const posRef = useRef(0);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  useEffect(() => {
    if (!playing || popup) return;
    const id = setTimeout(() => moveTo(Math.round(target.current) + 1), 5000);
    return () => clearTimeout(id);
  }, [playing, popup, index, moveTo]);

  const drag = useRef(null);
  const stageHandlers = {
    onPointerDown: (e) => { drag.current = e.clientX; },
    onPointerUp: (e) => {
      if (drag.current == null) return;
      const dx = e.clientX - drag.current; drag.current = null;
      if (Math.abs(dx) > 40) { setPlaying(false); moveTo(Math.round(target.current) + (dx < 0 ? 1 : -1)); }
    },
    onKeyDown: (e) => {
      if (e.key === "ArrowLeft") { setPlaying(false); moveTo(Math.round(target.current) + 1); }
      if (e.key === "ArrowRight") { setPlaying(false); moveTo(Math.round(target.current) - 1); }
    },
  };

  const pieceKey = (li, pi) => `${li}-${pi}`;
  const addPiece = (li, pi) => {
    const p = LOOKS[li].pieces[pi];
    const size = sizes[pieceKey(li, pi)] || p.sizes[Math.min(1, p.sizes.length - 1)];
    onAdd({ name: p.name, price: p.price, img: p.img }, 1,
      size === "قياسي" ? "" : `مقاس ${size}`);
    setAdded((a) => ({ ...a, [pieceKey(li, pi)]: true }));
    setOpenPiece(-1); setPlaying(false);
  };
  const bundle = look.pieces.reduce((s, p) => s + p.price, 0);
  const bundlePrice = Math.round(bundle * .9);
  const allAdded = look.pieces.every((_, pi) => added[pieceKey(index, pi)]);

  const ringStyle = (i) => {
    let off = ((i - pos) % LOOKS.length + LOOKS.length * 1.5) % LOOKS.length - LOOKS.length / 2;
    const phi = off * (Math.PI * 2 / (LOOKS.length * 2));
    const depth = 1 - Math.cos(phi);
    const persp = 1.65 / (1.65 + .62 * depth);
    const x = Math.sin(phi) * 62 * persp;
    const scale = persp * (1 + .08 * Math.max(0, 1 - Math.abs(off)));
    const blur = Math.min(6.5, Math.abs(off) * 1.9);
    const opacity = Math.max(0, Math.min(1, (Math.cos(phi) + .55) / .3));
    return {
      transform: `translate(-50%,0) translateX(${x}cqw) translateY(${-depth * 46}px) scale(${scale})`,
      filter: blur > .1 ? `blur(${blur.toFixed(1)}px)` : "none",
      opacity, zIndex: Math.round(scale * 100),
      pointerEvents: opacity < .35 ? "none" : "auto",
    };
  };

  return (
    <section className="rw" aria-label="جرّب الإطلالة — عرض دوّار">
      <div className="rw-main">
        <div className="rw-head">
          <div>
            <span className="demo-eyebrow">جرّب الإطلالة</span>
            <h2>ست إطلالات، من الرأس للقدم</h2>
            <p>اسحب لتدوير العرض، واضغط الإطلالة الأمامية لترى قطعها بدبابيس مرقمة.</p>
          </div>
          <span className="rw-live" aria-live="polite">إطلالة {index + 1}: {look.name}</span>
        </div>
        <div className="rw-stage" tabIndex="0" role="region" aria-roledescription="carousel"
          aria-label="عرض الإطلالات — استخدم الأسهم أو السحب" {...stageHandlers}>
          {LOOKS.map((l, i) => (
            <button key={l.name + i} className={`rw-model ${i === index ? "front" : ""}`}
              style={ringStyle(i)} aria-label={`إطلالة ${i + 1}: ${l.name}`}
              aria-hidden={Math.abs(((i - index + 9) % 6) - 3) > 2}
              tabIndex={Math.abs(((i - index + 9) % 6) - 3) > 2 ? -1 : 0}
              onClick={() => {
                if (i === index) { setPopup(true); setPlaying(false); }
                else {
                  setPlaying(false);
                  let d = ((i - index) % 6 + 9) % 6 - 3;
                  moveTo(Math.round(target.current) + d);
                }
              }}>
              <span className="rw-shadow" aria-hidden="true" />
              <img referrerPolicy="no-referrer" src={l.img} alt={l.name} width="420" height="560" draggable="false"
                loading={i === 0 ? "eager" : "lazy"} />
              {i === index && <span className="rw-view">عرض الإطلالة</span>}
            </button>
          ))}
          {popup && (
            <div className="rw-popup" role="dialog" aria-label={`عرض إطلالة ${look.name}`}
              onClick={() => setPopup(false)}>
              <div className="rw-popup-top">
                <span><small>إطلالة {String(index + 1).padStart(2, "0")}</small><b>{look.name}</b></span>
                <button className="rw-close" aria-label="إغلاق" autoFocus
                  onClick={() => setPopup(false)}><X size={18} /></button>
              </div>
              <div className="rw-popup-model" onClick={(e) => e.stopPropagation()}>
                <img referrerPolicy="no-referrer" src={look.img} alt={look.name} width="420" height="560" />
                {look.pieces.map((p, pi) => (
                  <button key={p.name} className={`rw-pin ${hot === pi ? "hot" : ""}`}
                    style={{ left: `${PIN_POS[pi][0]}%`, top: `${PIN_POS[pi][1]}%`, animationDelay: `${.25 + pi * .12}s` }}
                    aria-label={`${pi + 1}: ${p.name}`}
                    onClick={() => { setHot(pi); setOpenPiece(pi); }}>
                    <span>{pi + 1}</span><em>{p.name} · {money(p.price)}</em>
                  </button>
                ))}
              </div>
              <p className="rw-hint">اضغط الدبوس لتسوق القطعة</p>
            </div>
          )}
        </div>
        <div className="rw-controls">
          <button className="rw-icon" aria-label="الإطلالة السابقة"
            onClick={() => { setPlaying(false); moveTo(Math.round(target.current) - 1); }}>
            <ArrowRight size={20} /></button>
          <div className="rw-ticks">
            {LOOKS.map((l, i) => (
              <button key={i} className={`rw-tick ${i === index ? "on" : i < index ? "past" : ""}`}
                aria-current={i === index} aria-label={`إطلالة ${i + 1}: ${l.name}`}
                onClick={() => {
                  setPlaying(false);
                  let d = ((i - index) % 6 + 9) % 6 - 3;
                  moveTo(Math.round(target.current) + d);
                }}>
                <span className="rw-tick-bar">
                  {i === index && playing && <i key={index} className="rw-tick-fill" />}
                </span>
                <small>{String(i + 1).padStart(2, "0")}{i === index && `  ${l.name}`}</small>
              </button>
            ))}
          </div>
          <button className="rw-icon" aria-pressed={playing}
            aria-label={playing ? "إيقاف التشغيل التلقائي" : "تشغيل تلقائي"}
            onClick={() => setPlaying((p) => !p)}>
            {playing ? <Pause size={18} /> : <Play size={18} />}</button>
          <button className="rw-icon" aria-label="الإطلالة التالية"
            onClick={() => { setPlaying(false); moveTo(Math.round(target.current) + 1); }}>
            <ArrowLeft size={20} /></button>
        </div>
      </div>

      <aside className="rw-panel" aria-label="قطع الإطلالة الحالية">
        <div className="rw-panel-head"><h3>في هذه الإطلالة</h3><span>٣ قطع</span></div>
        <ul className="rw-items">
          {look.pieces.map((p, pi) => {
            const k = pieceKey(index, pi);
            const isAdded = added[k];
            return (
              <li key={p.name} className={`rw-item ${hot === pi ? "hot" : ""}`}
                onMouseEnter={() => setHot(pi)} onMouseLeave={() => setHot(-1)}>
                <span className="rw-thumb"><img referrerPolicy="no-referrer" src={p.img} alt="" loading="lazy" width="92" height="115" />
                  <em>{pi + 1}</em></span>
                <span className="rw-info">
                  <small>دار الأناقة</small><b>{p.name}</b><span>{money(p.price)}</span>
                </span>
                <button className={`rw-plus ${isAdded ? "added" : ""}`}
                  aria-expanded={openPiece === pi}
                  aria-label={isAdded ? `أُضيفت ${p.name}` : `أضف ${p.name} — اختر المقاس`}
                  onClick={() => { if (!isAdded) { setOpenPiece(openPiece === pi ? -1 : pi); setPlaying(false); } }}>
                  {isAdded ? <Check size={20} /> : <Plus size={20} />}
                </button>
                {openPiece === pi && !isAdded && (
                  <div className="rw-picker">
                    <span>{p.sizes.length > 1 && p.sizes[0] !== "قياسي" ? "المقاس" : "الخيار"}</span>
                    <div className="rw-pill-row">
                      {p.sizes.map((s) => {
                        const cur = sizes[k] || p.sizes[Math.min(1, p.sizes.length - 1)];
                        return (
                          <button key={s} className={cur === s ? "on" : ""} aria-pressed={cur === s}
                            onClick={() => setSizes((v) => ({ ...v, [k]: s }))}>{s}</button>
                        );
                      })}
                    </div>
                    <button className="rw-confirm" onClick={() => addPiece(index, pi)}>
                      أضف للسلة · {money(p.price)}
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        <div className="rw-bundle">
          <div className="rw-bundle-row">
            <span><b>أكمل الإطلالة</b><small>اجمع القطع الثلاث ووفّر ١٠٪</small></span>
            <span className="rw-bundle-price"><s>{money(bundle)}</s><strong>{money(bundlePrice)}</strong></span>
          </div>
          <button className="rw-cta" disabled={allAdded}
            onClick={() => look.pieces.forEach((_, pi) => {
              if (!added[pieceKey(index, pi)]) addPiece(index, pi);
            })}>
            {allAdded ? "الإطلالة كاملة في سلتك ✓" : `أضف الإطلالة كاملة · ${money(bundlePrice)}`}
            {!allAdded && <ArrowLeft size={18} />}
          </button>
          <small className="rw-note">خصمك يظهر في السلة بكود WELCOME10.</small>
        </div>
      </aside>
    </section>
  );
}

export default function FashionShowcase({ demo, cartTotal, onAdd }) {
  return (
    <>
      <ColourwayHero demo={demo} cartTotal={cartTotal} onAdd={onAdd} />
      <Runway onAdd={onAdd} />
    </>
  );
}
