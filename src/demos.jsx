import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft, BadgePercent, CalendarCheck, CheckCircle2, ChevronDown, Clock,
  CreditCard, Flame, Leaf, MapPin, MessageCircle, Minus, Plus, RotateCcw,
  Search, ShieldCheck, ShoppingBag, SlidersHorizontal, Sparkles, Star,
  Bike, Car, Store, Trash2, Truck, UtensilsCrossed, X, Home, LayoutGrid, ArrowRight,
} from "lucide-react";
import { demoBySlug, waLink } from "./data.js";
import FashionShowcase from "./fashion.jsx";
import { saveDemoOrder, trackEvent } from "./lib/shared-db.js";

const money = (n) => `${Math.round(n)} ر.س`;
// Brand-style ordering (بيت الشاورما/البيك pattern): order type + nearest branch.
const BRANCHES = [
  { name: "فرع الياسمين", area: "حي الياسمين، الرياض", delivery: "25–35 دقيقة", pickup: "جاهز خلال 10 دقائق" },
  { name: "فرع العليا", area: "حي العليا، الرياض", delivery: "20–30 دقيقة", pickup: "جاهز خلال 8 دقائق" },
  { name: "فرع ظهرة لبن", area: "ظهرة لبن، الرياض", delivery: "30–40 دقيقة", pickup: "جاهز خلال 12 دقيقة" },
  { name: "فرع الملقا", area: "حي الملقا، الرياض", delivery: "25–40 دقيقة", pickup: "جاهز خلال 10 دقائق" },
];
const ORDER_TYPES = [
  { id: "delivery", label: "توصيل", icon: Bike },
  { id: "pickup", label: "استلام من الفرع", icon: Store },
  { id: "car", label: "استلام من السيارة", icon: Car },
  { id: "dinein", label: "داخل المطعم", icon: UtensilsCrossed },
];
const isFoodDemo = (demo) => ["food", "restaurant", "cafe"].includes(demo.type);
export const Stars = ({ value, size = 15 }) => (
  <span className="stars" aria-label={`التقييم ${value} من 5`}>
    {[1, 2, 3, 4, 5].map((i) => (
      <Star key={i} size={size} fill={i <= Math.round(value) ? "currentColor" : "none"} />
    ))}
  </span>
);


// Lightweight 3D tilt/parallax: CSS variables only, no libraries.
// Skips touch-only and reduced-motion users so phones stay smooth.
const finePointer = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(hover:hover) and (pointer:fine)").matches &&
  !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function tiltHandlers(max = 9) {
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

function useCart() {
  const [cart, setCart] = useState({});
  const add = (item, qty = 1, option = "") => {
    const key = option ? `${item.name} · ${option}` : item.name;
    setCart((c) => ({ ...c, [key]: { key, item, option, qty: Math.min(99, (c[key]?.qty || 0) + qty) } }));
  };
  const setQty = (key, qty) =>
    setCart((c) => {
      const next = { ...c };
      if (qty <= 0) delete next[key];
      else next[key] = { ...next[key], qty: Math.min(99, qty) };
      return next;
    });
  const lines = Object.values(cart);
  const count = lines.reduce((s, l) => s + l.qty, 0);
  const total = lines.reduce((s, l) => s + l.qty * l.item.price, 0);
  return { lines, count, total, add, setQty, clear: () => setCart({}) };
}

function CartDrawer({ open, close, cart, demo, kind, order }) {
  const [step, setStep] = useState(1); // 1 cart, 2 details, 3 done
  const [coupon, setCoupon] = useState("");
  const [applied, setApplied] = useState(false);
  const [couponTried, setCouponTried] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", city: "", pay: "عند الاستلام", branch: BRANCHES[0].name, slot: "اليوم — خلال ساعتين" });
  const [orderNo, setOrderNo] = useState("");
  const [track, setTrack] = useState(0);
  useEffect(() => { if (open) { setStep(1); setTrack(0); } else if (step === 3) { cart.clear(); setApplied(false); setCoupon(""); } }, [open ]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [open, close]);
  useEffect(() => {
    if (step !== 3) return;
    const id = setInterval(() => setTrack((t) => Math.min(2, t + 1)), 2200);
    return () => clearInterval(id);
  }, [step]);
  if (!open) return null;
  const discount = applied ? cart.total * 0.1 : 0;
  const afterDiscount = cart.total - discount;
  const isDelivery = !order || order.type === "delivery";
  const delivery = !isDelivery || cart.total === 0 || afterDiscount >= demo.freeAbove ? 0 : demo.deliveryFee;
  const grand = afterDiscount + delivery;
  const progress = Math.min(100, (afterDiscount / demo.freeAbove) * 100);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const confirm = (e) => {
    e.preventDefault();
    const no = `TK-${Math.floor(100000 + Math.random() * 900000)}`;
    setOrderNo(no);
    // القاعدة المشتركة: طلب النموذج يُحسب على فرعه (أفضل جهد، لا يكسر الطلب)
    saveDemoOrder({ demoSlug: demo.slug, branchName: order && isFoodDemo(demo) ? order.branch.name : form.branch,
      orderNo: no, items: cart.lines.map((l) => ({ name: l.item.name, qty: l.qty, price: l.item.price })),
      total: grand, name: form.name, phone: form.phone });
    trackEvent("demo_order", demo.slug, "demo");
    setStep(3);
  };
  return createPortal(
    <div className="demo demo-portal demo-drawer-backdrop" style={{"--d-bg":demo.theme.bg,"--d-surface":demo.theme.surface,"--d-accent":demo.theme.accent,"--d-accent2":demo.theme.accent2,"--d-text":demo.theme.text,"--d-muted":demo.theme.muted}} onMouseDown={close}>
      <aside className="demo-drawer" role="dialog" aria-modal="true" onMouseDown={(e) => e.stopPropagation()} aria-label="السلة وإتمام الطلب">
        <div className="demo-drawer-head">
          <h3><ShoppingBag size={20} /> {kind === "shop" ? "سلة التسوق" : "طلبك"}</h3>
          <button className="demo-icon-btn" onClick={close} aria-label="إغلاق"><X /></button>
        </div>
        <ol className="checkout-steps" aria-label="خطوات إتمام الطلب">
          {["السلة", "بياناتك", "التأكيد"].map((s, i) => (
            <li key={s} className={step >= i + 1 ? "on" : ""}><span>{i + 1}</span>{s}</li>
          ))}
        </ol>
        {step === 3 ? (
          <div className="demo-done">
            <CheckCircle2 size={56} />
            <h4>تم تأكيد طلبك يا {form.name || "ضيفنا"}</h4>
            <p className="order-no">رقم الطلب: <b dir="ltr">{orderNo}</b></p>
            <p>المجموع {money(grand)} · الدفع {form.pay}. سيصلك تأكيد الطلب على واتساب فورًا، وتقدر تتابع حالته من هنا.</p>
            {(
              <div className="order-track" aria-label="تتبع حالة الطلب">
                <b>{order && isFoodDemo(demo) ? `${ORDER_TYPES.find((t) => t.id === order.type)?.label} · ${order.branch.name}` : `${form.branch} · ${form.slot}`}</b>
                <ol>
                  {(order && isFoodDemo(demo)
                    ? ["استلمنا طلبك", "يجهز الآن في المطبخ", order.type === "delivery" ? "في الطريق إليك" : order.type === "car" ? "جاهز، نوصله لسيارتك" : order.type === "dinein" ? "جاهز على طاولتك" : "جاهز للاستلام"]
                    : ["استلمنا طلبك", demo.category === "ورود" ? "يُنسَّق وردك الآن" : demo.category === "بقالة" ? "تُجهَّز مقاضيك طازجة" : demo.category === "ملابس" ? "يُجهَّز طلبك ويُغلَّف" : "يُجهَّز طلبك الآن", "خرج للتوصيل إليك"]).map((label, i) => (
                    <li key={label} className={track >= i ? "on" : ""}><span>{track > i ? "✓" : i + 1}</span>{label}</li>
                  ))}
                </ol>
                <small>{order && isFoodDemo(demo) ? (order.type === "delivery" ? `الوصول المتوقع: ${order.branch.delivery}` : order.branch.pickup) : `موعدك: ${form.slot} · محسوب على ${form.branch}`} · تتبع مباشر لحالة طلبك</small>
              </div>
            )}
            <a className="demo-btn demo-btn-accent" target="_blank" rel="noreferrer"
              href={waLink(`مرحبًا ${demo.name}، أكملت طلبًا (${orderNo}):\n${cart.lines.map((l) => `• ${l.item.name}${l.option ? ` (${l.option})` : ""} × ${l.qty} — ${money(l.item.price * l.qty)}`).join("\n")}\nالفرع: ${order && isFoodDemo(demo) ? order.branch.name : form.branch} · ${order && isFoodDemo(demo) ? ORDER_TYPES.find((t) => t.id === order.type)?.label : form.slot}\nالدفع: ${form.pay} · الإجمالي: ${money(grand)}`)}>
              <MessageCircle size={18} /> أكّد طلبك واتساب
            </a>
            <button className="demo-btn demo-btn-ghost" onClick={() => { cart.clear(); close(); }}>متابعة التصفح</button>
          </div>
        ) : cart.lines.length === 0 ? (
          <div className="demo-done">
            <ShoppingBag size={48} />
            <h4>سلتك فارغة</h4>
            <p>أضف شيئًا يعجبك من {kind === "shop" ? "المنتجات" : "القائمة"} وستظهر التكاليف كاملة هنا من أول لحظة، بلا مفاجآت.</p>
            <button className="demo-btn demo-btn-accent" onClick={close}>تصفح الآن</button>
          </div>
        ) : step === 1 ? (
          <>
            <div className="free-ship">
              {!isDelivery
                ? <p><Truck size={17} /> الاستلام من الفرع بدون رسوم توصيل</p>
                : delivery === 0
                ? <p><Truck size={17} /> مبروك، التوصيل/الشحن مجاني لطلبك</p>
                : <p><Truck size={17} /> أضف {money(demo.freeAbove - afterDiscount)} ليصبح التوصيل مجانيًا</p>}
              <div className="free-ship-bar"><i style={{ width: `${progress}%` }} /></div>
            </div>
            <ul className="demo-cart-lines">
              {cart.lines.map(({ key, item, option, qty }) => (
                <li key={key}>
                  {item.img && <img referrerPolicy="no-referrer" src={item.img} alt={item.name || ""} width="54" height="54" loading="lazy" />}
                  <div className="demo-cart-info">
                    <b>{item.name}</b>
                    {option && <span>{option}</span>}
                    <span>{money(item.price)} للقطعة</span>
                  </div>
                  <div className="demo-qty">
                    <button onClick={() => cart.setQty(key, qty + 1)} aria-label="زيادة الكمية"><Plus size={15} /></button>
                    <span aria-label="الكمية">{qty}</span>
                    <button onClick={() => cart.setQty(key, qty - 1)} aria-label="إنقاص الكمية"><Minus size={15} /></button>
                  </div>
                  <b className="demo-cart-sum">{money(item.price * qty)}</b>
                  <button className="demo-trash" onClick={() => cart.setQty(key, 0)} aria-label={`حذف ${item.name}`}><Trash2 size={16} /></button>
                </li>
              ))}
            </ul>
            <form className="coupon" onSubmit={(e) => { e.preventDefault(); setCouponTried(true); setApplied(coupon.trim().toUpperCase() === "WELCOME10"); }}>
              <label htmlFor="coupon-input"><BadgePercent size={17} /> كود خصم: WELCOME10</label>
              <span>
                <input maxLength={120} id="coupon-input" value={coupon} onChange={(e) => { setCoupon(e.target.value); setCouponTried(false); setApplied(false); }} placeholder="WELCOME10" dir="ltr" />
                <button type="submit">تطبيق</button>
              </span>
              {applied && <em>تم خصم 10% بنجاح</em>}
              {couponTried && !applied && <em className="bad">الكود غير صحيح، جرّب WELCOME10</em>}
            </form>
            <dl className="cart-summary">
              <div><dt>المجموع الفرعي</dt><dd>{money(cart.total)}</dd></div>
              {applied && <div className="save"><dt>خصم WELCOME10 ‏(10%)</dt><dd>−{money(discount)}</dd></div>}
              <div><dt>{isDelivery ? "التوصيل/الشحن" : "الاستلام"}</dt><dd>{delivery === 0 ? (isDelivery ? "مجاني" : "بدون رسوم") : money(delivery)}</dd></div>
              <div className="grand"><dt>الإجمالي شامل الضريبة</dt><dd>{money(grand)}</dd></div>
            </dl>
            <p className="demo-note"><ShieldCheck size={15} /> كل التكاليف ظاهرة قبل الدفع، والدفع عند الاستلام وApple Pay متاحان في الموقع الفعلي.</p>
            <div className="cart-foot">
              <button className="demo-btn demo-btn-accent demo-btn-block" onClick={() => setStep(2)}>
                إتمام الطلب كضيف — بدون إنشاء حساب · {money(grand)}
              </button>
            </div>
          </>
        ) : (
          <form className="checkout-form" onSubmit={confirm}>
            <label>الاسم *<input maxLength={120} required value={form.name} onChange={set("name")} placeholder="اسمك" autoComplete="name" /></label>
            <label>رقم الجوال (واتساب) *<input maxLength={120} required value={form.phone} onChange={set("phone")} placeholder="05xxxxxxxx" pattern="[0-9+ ]{9,15}" title="رقم جوال صحيح" inputMode="tel" autoComplete="tel" /></label>
            <label>المدينة / الحي<input maxLength={120} value={form.city} onChange={set("city")} placeholder="مثال: الرياض — حي الياسمين" /></label>
            <label>الفرع الأقرب إليك
              <select value={form.branch} onChange={set("branch")}>
                {BRANCHES.map((b) => <option key={b.name} value={b.name}>{b.name} — {b.area}</option>)}
              </select>
            </label>
            <label>موعد التوصيل / الاستلام
              <select value={form.slot} onChange={set("slot")}>
                {["اليوم — خلال ساعتين", "اليوم — المساء", "بكرة — الصباح", "بكرة — المساء"].map((x) => <option key={x} value={x}>{x}</option>)}
              </select>
            </label>
            <fieldset>
              <legend><CreditCard size={16} /> طريقة الدفع</legend>
              {["عند الاستلام", "Apple Pay", "مدى / Visa"].map((p) => (
                <label key={p} className="pay-option">
                  <input maxLength={120} type="radio" name="pay" value={p} checked={form.pay === p} onChange={set("pay")} /> {p}
                </label>
              ))}
            </fieldset>
            <dl className="cart-summary">
              <div><dt>المنتجات ({cart.count})</dt><dd>{money(cart.total)}</dd></div>
              {applied && <div className="save"><dt>الخصم</dt><dd>−{money(discount)}</dd></div>}
              <div><dt>التوصيل</dt><dd>{delivery === 0 ? "مجاني" : money(delivery)}</dd></div>
              <div className="grand"><dt>الإجمالي</dt><dd>{money(grand)}</dd></div>
            </dl>
            <div className="cart-foot">
              <button className="demo-btn demo-btn-accent demo-btn-block" type="submit">تأكيد الطلب · {money(grand)}</button>
              <button className="demo-btn demo-btn-ghost demo-btn-block" type="button" onClick={() => setStep(1)}>رجوع للسلة</button>
            </div>
          </form>
        )}
      </aside>
    </div>, document.body
  );
}

const EXTRAS = [
  { name: "إضافة جبن", price: 6 }, { name: "بطاطس إضافية", price: 9 },
  { name: "صوص خاص", price: 4 }, { name: "ثومية إضافية", price: 4 },
];
function QuickView({ item, demo, close, onAdd }) {
  const [qty, setQty] = useState(1);
  const [option, setOption] = useState(item?.options?.[0] || "");
  const [size, setSize] = useState("عادي");
  const [spicy, setSpicy] = useState("بدون حار");
  const [extras, setExtras] = useState([]);
  const food = isFoodDemo(demo);
  useEffect(() => { setQty(1); setOption(item?.options?.[0] || ""); setSize("عادي"); setSpicy("بدون حار"); setExtras([]); }, [item]);
  useEffect(() => {
    if (!item) return;
    const onKey = (e) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [close, item]);
  if (!item) return null;
  const unitPrice = item.price + (food && size.startsWith("كبير") ? 8 : 0)
    + (food ? EXTRAS.filter((x) => extras.includes(x.name)).reduce((sum, x) => sum + x.price, 0) : 0);
  return createPortal(
    <div className="demo demo-portal demo-drawer-backdrop quick-backdrop" style={{"--d-bg":demo.theme.bg,"--d-surface":demo.theme.surface,"--d-accent":demo.theme.accent,"--d-accent2":demo.theme.accent2,"--d-text":demo.theme.text,"--d-muted":demo.theme.muted}} onMouseDown={close}>
      <div className="quick-view" role="dialog" aria-modal="true" aria-label={`تفاصيل ${item.name}`}
        onMouseDown={(e) => e.stopPropagation()}>
        <button className="demo-icon-btn quick-close" onClick={close} aria-label="إغلاق"><X /></button>
        {item.img && <img referrerPolicy="no-referrer" src={item.img} alt={item.name} width="800" height="600" />}
        <div className="quick-body">
          {item.badge && <span className="demo-badge">{item.badge}</span>}
          <h3>{item.name}</h3>
          <p className="rating-line"><Stars value={item.rating} /> <b>{item.rating}</b> ({item.reviews} تقييم)</p>
          <p>{item.longDesc}</p>
          <div className="tag-row">
            {(item.tags || []).map((t) => <span key={t}>{t === "حار" ? <Flame size={14} /> : t === "خيار خفيف" ? <Leaf size={14} /> : <CheckCircle2 size={14} />}{t}</span>)}
          </div>
          {item.kcal && <p className="kcal-line"><Flame size={15} /> {item.kcal.toLocaleString("ar-SA")} سعرة حرارية</p>}
          {food ? (
            <div className="customize">
              <div className="field-block"><span>الحجم</span>
                <div className="option-row" role="group" aria-label="الحجم">
                  {[["عادي", 0], ["كبير +8", 8]].map(([label]) => (
                    <button key={label} className={size === label ? "on" : ""} onClick={() => setSize(label)} aria-pressed={size === label}>{label}</button>
                  ))}
                </div>
              </div>
              <div className="field-block"><span>درجة الحار</span>
                <div className="option-row" role="group" aria-label="درجة الحار">
                  {["بدون حار", "وسط", "حار 🔥"].map((label) => (
                    <button key={label} className={spicy === label ? "on" : ""} onClick={() => setSpicy(label)} aria-pressed={spicy === label}>{label}</button>
                  ))}
                </div>
              </div>
              <div className="field-block"><span>إضافات</span>
                <div className="option-row" role="group" aria-label="إضافات">
                  {EXTRAS.map((x) => (
                    <button key={x.name} className={extras.includes(x.name) ? "on" : ""} aria-pressed={extras.includes(x.name)}
                      onClick={() => setExtras(extras.includes(x.name) ? extras.filter((e) => e !== x.name) : [...extras, x.name])}>
                      {x.name} +{x.price}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : item.options?.length > 0 && (
            <div className="option-row" role="group" aria-label="الخيارات">
              {item.options.map((o) => (
                <button key={o} className={option === o ? "on" : ""} onClick={() => setOption(o)} aria-pressed={option === o}>{o}</button>
              ))}
            </div>
          )}
          <div className="quick-foot">
            <b>{money(unitPrice)} {item.oldPrice && !food && <s>{money(item.oldPrice)}</s>}</b>
            <span className="demo-qty">
              <button onClick={() => setQty(qty + 1)} aria-label="زيادة"><Plus size={15} /></button>
              <span>{qty}</span>
              <button onClick={() => setQty(Math.max(1, qty - 1))} aria-label="إنقاص"><Minus size={15} /></button>
            </span>
          </div>
          <button className="demo-btn demo-btn-accent demo-btn-block quick-add"
            onClick={() => {
              if (food) {
                const label = [size, spicy, ...extras].join("، ");
                onAdd({ ...item, price: unitPrice }, qty, label);
              } else onAdd(item, qty, option);
              close();
            }}>
            <ShoppingBag size={18} /> أضف {qty} إلى {demo.type === "shop" ? "السلة" : "الطلب"} · {money(unitPrice * qty)}
          </button>
          <p className="demo-note"><Truck size={15} /> توصيل/شحن مجاني فوق {money(demo.freeAbove)} · إرجاع خلال 14 يومًا</p>
        </div>
      </div>
    </div>, document.body
  );
}


// Per-demo identity: each model borrows a world-class archetype, not one template.
const IDENTITY = {
  "mazaq":        { mood:"fine",     line:"موسم جديد · قائمة الشيف", cta:"احجز طاولتك" },
  "burger-house": { mood:"bold",     line:"صوصنا السري · لحم طازج يوميًا", cta:"اطلب برجرك" },
  "lawz-bakery":  { mood:"warm",     line:"يُخبز عند الفجر · دافئ كل صباح", cta:"اطلب حلوياتك" },
  "cafe-rukn":    { mood:"cozy",     line:"ركنك الهادئ · قهوة مختصة", cta:"احجز ركنك" },
  "cafe-layl":    { mood:"night",    line:"قهوة الليل · جلسات حتى الفجر", cta:"احجز جلستك" },
  "dar-anaqa":    { mood:"editorial",line:"تشكيلة الموسم · قطع محدودة", cta:"تسوّقي الآن" },
  "tech-plus":    { mood:"future",   line:"أحدث التقنية · ضمان سنتين", cta:"تسوّق التقنية" },
  "nafahat":      { mood:"mystic",   line:"عطور نادرة · حضور لا يُنسى", cta:"اكتشف عطرك" },
  "souq-alyawm":  { mood:"fresh",    line:"كل يوم جديد · توصيل سريع", cta:"تسوّق اليوم" },
  "mandi-aldar":  { mood:"heritage", line:"مندي على أصوله · ضيافة تليق بك", cta:"اطلب وليمتك" },
  "dar-shawarma": { mood:"bold",     line:"شاورما على السيخ · فروع حولك", cta:"اطلب شاورمتك" },
  "ward-wa-hadaya":{ mood:"romance", line:"ورد اليوم · يُهدى بحب", cta:"أهدِ الآن" },
  "souq-alkhayr": { mood:"swift",    line:"مقاضيك بضغطة · توصيل بنفس اليوم", cta:"اطلب مقاضيك" },
  "salon-lamsa":  { mood:"fine",     line:"كرسيك جاهز · بدون انتظار", cta:"احجز موعدك" },
  "gym-power":    { mood:"bold",     line:"حصتك اليوم · مدربك ينتظرك", cta:"احجز حصتك" },
  "clinic-noor":  { mood:"cozy",     line:"ابتسامة صحية · موعد بضغطة", cta:"احجز موعدك" },
  "aqar-aldar":   { mood:"editorial",line:"بيتك القادم · معاينة بضغطة", cta:"احجز معاينة" },
  "cars-alkhaleej":{ mood:"future",  line:"تجربة قيادة مجانية", cta:"جرّب قيادتها" },
  "jewel-dar":    { mood:"mystic",   line:"بريق يدوم · شهادة أصالة", cta:"تسوّقي البريق" },
  "furniture-bayt":{ mood:"warm",    line:"بيت يشبهك · تركيب مجاني", cta:"تسوّق الأثاث" },
};
const identityOf = (demo) => IDENTITY[demo.slug] || { mood:"fine", line:demo.tag, cta:"اطلب الآن" };

function AnnounceBar({ demo }) {
  const id = identityOf(demo);
  const items = [id.line, `توصيل مجاني فوق ${money(demo.freeAbove)}`, demo.hours, demo.location, "اطلب أونلاين بضغطة"];
  const row = [...items, ...items];
  return (
    <div className="demo-announce" aria-label="عروض المتجر">
      <div className="demo-announce-track">
        {row.map((t, i) => <span key={i}>{t}<i aria-hidden="true">✦</i></span>)}
      </div>
    </div>
  );
}

function SectionCta({ demo }) {
  const id = identityOf(demo);
  const reserve = demo.type === "restaurant" || demo.type === "cafe" || demo.type === "service";
  return (
    <div className="demo-section-cta">
      <span>{id.line}</span>
      <a className="demo-btn demo-btn-accent" href={reserve ? "#demo-reserve" : "#demo-menu"}>
        {reserve ? <CalendarCheck size={17} /> : <ShoppingBag size={17} />} {id.cta}
      </a>
    </div>
  );
}

function OfferCountdown() {
  const [left, setLeft] = useState("");
  useEffect(() => {
    const tick = () => {
      const end = new Date(); end.setHours(23, 59, 59, 999);
      const ms = Math.max(0, end - Date.now());
      const h = Math.floor(ms / 3.6e6), m = Math.floor(ms % 3.6e6 / 6e4), sec = Math.floor(ms % 6e4 / 1e3);
      setLeft(`${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`);
    };
    tick(); const id = setInterval(tick, 1000); return () => clearInterval(id);
  }, []);
  return <span className="offer-count" dir="ltr" aria-label="الوقت المتبقي على عرض اليوم">{left}</span>;
}
const stockLeft = (item) => 3 + (item.name.length * 7 + item.reviews) % 9;

function StoreHeader({ demo, cartCount, onCart }) {
  const reserve = demo.type === "restaurant" || demo.type === "cafe" || demo.type === "service";
  return (
    <div className="store-header">
      <nav className="store-nav" aria-label="تنقل المتجر">
        <Link className="store-back" to="/" aria-label="رجوع إلى منصة تكوين الرئيسية">
          <ArrowRight size={17} /> المنصة الرئيسية
        </Link>
        <span className="store-logo">{demo.name}</span>
        <span className="store-nav-links">
          <a href="#demo-menu">{demo.type === "shop" ? "المنتجات" : demo.type === "service" ? "الخدمات" : "القائمة"}</a>
          <a href="#demo-reviews">التقييمات</a>
          <a href="#demo-about">قصتنا</a>
          <a href="#demo-visit">زرنا</a>
          <Link to="/#gallery">كل النماذج</Link>
          <Link to="/assistant">مساعد تكوين</Link>
        </span>
        <a className="store-nav-cta" href={(demo.type === "restaurant" || demo.type === "cafe" || demo.type === "service") ? "#demo-reserve" : "#demo-menu"}>
          {(demo.type === "restaurant" || demo.type === "cafe" || demo.type === "service") ? "احجز" : identityOf(demo).cta}
        </a>
        <button className="demo-cart-btn" onClick={onCart} aria-label="فتح السلة">
          <ShoppingBag size={19} /> <span>{demo.type === "shop" ? "السلة" : "طلبي"}</span>
          {cartCount > 0 && <em>{cartCount}</em>}
        </button>
      </nav>
    </div>
  );
}

function DemoHero({ demo, cartCount, onCart, onAdd, onQuick }) {
  const all = demo.type === "shop" ? demo.products : demo.menu.flatMap((x) => x.items);
  const best = [...all].sort((a, b) => b.reviews - a.reviews)[0];
  const parallax = {
    onPointerMove(e) {
      if (!finePointer()) return;
      const r = e.currentTarget.getBoundingClientRect();
      e.currentTarget.style.setProperty("--px", ((e.clientX - r.left) / r.width - .5).toFixed(3));
      e.currentTarget.style.setProperty("--py", ((e.clientY - r.top) / r.height - .5).toFixed(3));
    },
    onPointerLeave(e) {
      e.currentTarget.style.setProperty("--px", 0);
      e.currentTarget.style.setProperty("--py", 0);
    },
  };
  return (
    <header className="demo-hero" {...parallax}>
      <img referrerPolicy="no-referrer" className="demo-hero-img" src={demo.image} alt={demo.name} width="1600" height="1000" fetchpriority="high" />
      <div className="demo-hero-shade" />
      <div className="hero-orb orb-a" aria-hidden="true" />
      <div className="hero-orb orb-b" aria-hidden="true" />
      <div className="hero-floats" aria-hidden="true">
        <div className="glass-card float-rating">
          <Stars value={demo.rating} size={16} />
          <b>{demo.rating}</b><span>تقييم العملاء</span>
        </div>
        <div className="glass-card float-delivery">
          <Truck size={20} /><b>توصيل سريع</b><span>مجاني فوق {money(demo.freeAbove)}</span>
        </div>
        {best && <div className="glass-card float-best">
          <Flame size={20} /><b>الأكثر طلبًا</b><span>{best.name}</span>
        </div>}
      </div>
      <div className="demo-hero-copy">
        <span className="demo-eyebrow">{identityOf(demo).line}</span>
        <p className="demo-hero-meta"><MapPin size={15} /> {demo.location} <i aria-hidden="true">·</i> <Clock size={15} /> {demo.hours}</p>
        <h1>{demo.heroTitle}</h1>
        <p>{demo.heroText}</p>
        <p className="rating-line hero-rating">
          <Stars value={demo.rating} size={18} /> <b>{demo.rating}</b>
          <span>من {demo.reviewsCount.toLocaleString("ar-SA")} تقييم</span>
        </p>
        {demo.offer && <p className="offer-pill"><BadgePercent size={17} /> {demo.offer} <span className="offer-today">عرض اليوم ينتهي خلال <OfferCountdown /></span></p>}
        {best && (
          <div className="hero-best">
            {best.img && <img referrerPolicy="no-referrer" src={best.img} alt={best.name} width="84" height="84" loading="lazy" />}
            <div>
              <span><Flame size={15} /> الأكثر طلبًا اليوم</span>
              <b>{best.name}</b>
              <small>{best.reviews.toLocaleString("ar-SA")} طلب · <Stars value={best.rating} size={13} /> {best.rating}</small>
            </div>
            <div className="hero-best-buy">
              <b>{money(best.price)}{best.oldPrice && <s>{money(best.oldPrice)}</s>}</b>
              <button className="demo-add" onClick={() => onAdd(best)}><Plus size={16} /> أضف بضغطة</button>
            </div>
          </div>
        )}
        <div className="demo-hero-actions">
          <a className="demo-btn demo-btn-accent" href="#demo-menu">
            {demo.type === "shop" ? "تسوّق الآن" : demo.type === "food" ? "اطلب الآن" : "تصفح القائمة"}
          </a>
          {(demo.type === "restaurant" || demo.type === "cafe" || demo.type === "service") && (
            <a className="demo-btn demo-btn-ghost" href="#demo-reserve"><CalendarCheck size={17} /> احجز الآن</a>
          )}
          <a className="demo-btn demo-btn-ghost" href="#demo-visit"><MapPin size={17} /> {demo.location}</a>
        </div>
        <ul className="demo-features">
          {demo.features.map((f) => <li key={f}><CheckCircle2 size={16} /> {f}</li>)}
        </ul>
      </div>
    </header>
  );
}

// MotionSites-inspired signature: one memorable motion idea + one hard
// argument per category (style inspired, no copied assets/prompts).
const SIGNATURE = {
  "مطعم": { motion:"stack", eyebrow:"طبقة فوق طبقة", title:"ابنِ وجبتك طبقة فوق طبقة… واطلب بضغطة",
    text:"اختر وخصّص الحجم والحرارة والإضافات، شوف السعر النهائي، وتتبع طلبك من أقرب فرع إليك.",
    steps:["اختر وجبتك","خصّصها على ذوقك","تتبّعها حتى بابك"], cta:"ابدأ طلبك" },
  "كافيه": { motion:"spiral", eyebrow:"دوّامة القهوة", title:"كوبك يدور… وركنك ينتظرك",
    text:"اطلب مسبقًا، اختر حليبك وسكرك، واحجز ركنك ووقتك. توصل تلقى كل شي جاهز، بدون طابور.",
    steps:["اختر مشروبك","اضبطه على ذوقك","احجز ركنك"], cta:"اطلب قهوتك" },
  "مخبز": { motion:"rooms", eyebrow:"جولة المخبز", title:"من الفرن… إلى صندوقك وهو دافئ",
    text:"شوف مخبوزات اليوم، اطلب قبل ما تخلص، واختر موعد الاستلام والتغليف.",
    steps:["شوف فرن اليوم","املأ صندوقك","استلم وهو دافئ"], cta:"اطلب مخبوزاتك" },
  "ملابس": { motion:"look", eyebrow:"اشترِ الطقم كامل", title:"لا تشترِ قطعة… اشترِ الإطلالة",
    text:"شوف القطع متناسقة بأسعارها، اختر مقاسك، وأضف الطقم كامل بضغطة.",
    steps:["شوف الإطلالة","اختر مقاسك","أضف الطقم كامل"], cta:"تسوّق الإطلالة", set:true },
  "بقالة": { motion:"route", eyebrow:"مقاضي على الطريق", title:"مقاضي الأسبوع… بدون ما تطلع من بيتك",
    text:"ابحث وفلتر، اختر البديل عند النفاد، وحدد موعد التوصيل من أقرب فرع. السعر النهائي ظاهر من أول لحظة.",
    steps:["اجمع مقاضيك","اختر البديل والموعد","توصل طازجة لبابك"], cta:"ابدأ مقاضيك", set:true },
  "ورود": { motion:"bloom", eyebrow:"باقة تُنسَّق قدامه", title:"هديتك توصل اليوم… وبطاقتك باسمك",
    text:"اختر الباقة وحجمها، أضف بطاقة الإهداء، وحدد موعد التوصيل. مناسبتك ما تنتظر.",
    steps:["اختر باقتك","أضف بطاقة الإهداء","توصل اليوم"], cta:"أهدِ الآن", set:true },
};
function Signature({ demo, onAdd }) {
  const sig = SIGNATURE[demo.category];
  const [step, setStep] = useState(0);
  const [touched, setTouched] = useState(false);
  useEffect(() => {
    if (!sig || touched || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setStep((v) => (v + 1) % 3), 2800);
    return () => clearInterval(id);
  }, [sig, touched]);
  if (!sig) return null;
  const all = demo.type === "shop" ? demo.products : demo.menu.flatMap((x) => x.items);
  const picks = [...all].sort((a, b) => b.reviews - a.reviews).slice(0, 3);
  const setTotal = picks.reduce((sum, x) => sum + x.price, 0);
  return (
    <section className={`signature sig-${sig.motion}`} aria-label={`تجربة ${demo.category} المميزة`}>
      <div className="sig-visual" aria-hidden="true">
        <span className="sig-ring" /><span className="sig-ring sig-ring2" />
        {picks.map((x, i) => x.img && (
          <img referrerPolicy="no-referrer" key={x.name} src={x.img} alt="" loading="lazy" width="220" height="220"
            className={`sig-card sig-card-${i} ${step === i ? "on" : ""}`} />
        ))}
        <b className="sig-badge">{sig.steps[step]}</b>
      </div>
      <div className="sig-copy">
        <span className="demo-eyebrow"><Sparkles size={15} /> {sig.eyebrow}</span>
        <h2>{sig.title}</h2>
        <p>{sig.text}</p>
        <ol className="sig-steps">
          {sig.steps.map((t, i) => (
            <li key={t}>
              <button aria-pressed={step === i} className={step === i ? "on" : ""}
                onClick={() => { setStep(i); setTouched(true); }}><span>{i + 1}</span>{t}</button>
            </li>
          ))}
        </ol>
        {sig.set ? (
          <button className="demo-btn demo-btn-accent"
            onClick={() => picks.forEach((x) => onAdd(x))}>
            <ShoppingBag size={17} /> أضف المختارات الثلاثة · {money(setTotal)}
          </button>
        ) : (
          <a className="demo-btn demo-btn-accent" href="#demo-menu">{sig.cta} <ArrowLeft size={16} /></a>
        )}
      </div>
    </section>
  );
}

function TrustBar({ demo }) {
  const icons = [Truck, CreditCard, RotateCcw, ShieldCheck];
  return (
    <section className="trust-bar" aria-label="مزايا الشراء والطلب">
      {demo.trust.map((t, i) => {
        const Icon = icons[i % icons.length];
        return <div key={t}><Icon size={22} /><span>{t}</span></div>;
      })}
    </section>
  );
}

function ItemCard({ item, demo, onAdd, onQuick }) {
  const [imgOk, setImgOk] = useState(Boolean(item.img));
  return (
    <article className="demo-dish tilt-card" {...tiltHandlers(7)}>
      <span className="card-shine" aria-hidden="true" />
      {(
        <button className="card-img-btn" onClick={() => onQuick(item)} aria-label={`عرض سريع: ${item.name}`}>
          {imgOk
            ? <img referrerPolicy="no-referrer" src={item.img.replace("w=800", "w=520")} alt={item.name} loading="lazy" decoding="async" width="640" height="420" onError={() => setImgOk(false)} />
            : <span className="img-ph" aria-hidden="true"><b>{item.name.trim()[0]}</b></span>}
          {item.badge && <span className="demo-badge demo-badge-float">{item.badge}</span>}
          {item.oldPrice && <span className="discount-badge">وفّر {Math.round((1 - item.price / item.oldPrice) * 100)}%</span>}
          <span className="stock-badge">بقي {stockLeft(item)} فقط</span>
        </button>
      )}
      <div className="demo-dish-body">
        <div className="demo-dish-top">
          <h3>{item.name}</h3>
          {!item.img && item.badge && <span className="demo-badge">{item.badge}</span>}
        </div>
        <p className="rating-line"><Stars value={item.rating} /> <b>{item.rating}</b> <span>({item.reviews})</span>
          {item.kcal && <span className="kcal-chip"><Flame size={13} /> {item.kcal.toLocaleString("ar-SA")} سعرة</span>}</p>
        <p>{item.desc || item.spec}</p>
        <div className="tag-row">
          {(item.tags || []).slice(0, 2).map((t) => <span key={t}>{t}</span>)}
        </div>
        <div className="demo-dish-foot">
          <b>{money(item.price)} {item.oldPrice && <s>{money(item.oldPrice)}</s>}</b>
          <span className="card-actions">
            <button className="demo-quick" onClick={() => onQuick(item)}>{isFoodDemo(demo) ? "خصّص" : "عرض سريع"}</button>
            <button className="demo-add" onClick={() => onAdd(item)} aria-label={`أضف ${item.name}`}>
              <Plus size={16} /> أضف
            </button>
          </span>
        </div>
      </div>
    </article>
  );
}

function BestSellers({ demo, onAdd, onQuick }) {
  const all = demo.type === "shop" ? demo.products : demo.menu.flatMap((s) => s.items);
  const best = [...all].sort((a, b) => b.reviews - a.reviews).slice(0, 4);
  return (
    <section className="demo-section best-section" aria-label="الأكثر مبيعًا">
      <div className="demo-section-head">
        <span className="demo-eyebrow"><Flame size={15} /> الأكثر طلبًا</span>
        <h2>اختيارات عملائنا الأولى</h2>
        <p>الأصناف الأعلى تقييمًا والأكثر طلبًا من عملائنا.</p>
      </div>
      <div className="best-row">
        {best.map((item) => (
          <ItemCard key={item.name} item={item} demo={demo} onAdd={onAdd} onQuick={onQuick} />
        ))}
      </div>
    </section>
  );
}

function OrderBar({ order, setOrder }) {
  const eta = order.type === "delivery" ? `يصل خلال ${order.branch.delivery}`
    : order.type === "dinein" ? "نجهز طاولتك عند وصولك" : order.branch.pickup;
  return (
    <section className="order-bar" aria-label="نوع الطلب والفرع">
      <div className="order-types" role="group" aria-label="نوع الطلب">
        {ORDER_TYPES.map(({ id, label, icon: Icon }) => (
          <button key={id} className={order.type === id ? "on" : ""} aria-pressed={order.type === id}
            onClick={() => setOrder({ ...order, type: id })}>
            <Icon size={18} /> {label}
          </button>
        ))}
      </div>
      <label className="branch-select">
        <MapPin size={17} />
        <span>أقرب فرع</span>
        <select value={order.branch.name} aria-label="اختيار الفرع"
          onChange={(e) => setOrder({ ...order, branch: BRANCHES.find((b) => b.name === e.target.value) })}>
          {BRANCHES.map((b) => <option key={b.name} value={b.name}>{b.name} — {b.area}</option>)}
        </select>
      </label>
      <p className="order-eta"><Clock size={16} /> {eta} <small>· اختر الأقرب إليك</small></p>
    </section>
  );
}

function FoodMenu({ demo, onAdd, onQuick }) {
  const sections = demo.menu.map((s) => s.section);
  const [active, setActive] = useState("الكل");
  const [query, setQuery] = useState("");
  const [onlyLight, setOnlyLight] = useState(false);
  const items = demo.menu
    .filter((s) => active === "الكل" || s.section === active)
    .flatMap((s) => s.items)
    .filter((i) => !query.trim() || i.name.includes(query.trim()) || (i.desc || "").includes(query.trim()))
    .filter((i) => !onlyLight || (i.tags || []).includes("خيار خفيف"));
  return (
    <section className="demo-section" id="demo-menu">
      <div className="demo-section-head">
        <span className="demo-eyebrow">{demo.type === "service" ? "الخدمات والأسعار" : "القائمة"}</span>
        <h2>{demo.type === "service" ? "خدمات واضحة بأسعارها، احجز بضغطة" : "قائمتنا"}</h2>
        <p>اختر صنفك، خصّصه على ذوقك، واطلب بضغطة واحدة.</p>
      </div>
      <div className="shop-tools">
        <label className="search-box">
          <Search size={18} />
          <input maxLength={120} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ابحث عن طبق أو مشروب..." aria-label="بحث في القائمة" />
        </label>
        <label className="check-pill">
          <input maxLength={120} type="checkbox" checked={onlyLight} onChange={(e) => setOnlyLight(e.target.checked)} />
          <Leaf size={16} /> خيارات خفيفة فقط
        </label>
      </div>
      <div className="demo-tabs menu-tabs-sticky" role="group" aria-label="أقسام القائمة">
        {["الكل", ...sections].map((s, i) => (
          <button key={s} aria-pressed={s === active}
            className={s === active ? "active" : ""}
onClick={() => setActive(s)}>{s}</button>
        ))}
      </div>
      {items.length === 0
        ? <p className="demo-empty">لا نتائج مطابقة، جرّب كلمة أخرى أو ألغِ الفلاتر.</p>
        : active === "الكل" && !query.trim() && !onlyLight
          ? demo.menu.map((sec, i) => (
              <div className="menu-group" key={sec.section} id={`menu-sec-${i}`}>
                <h3 className="menu-group-title">{sec.section}</h3>
                <div className="demo-menu-grid">
                  {sec.items.map((item) => <ItemCard key={item.name} item={item} demo={demo} onAdd={onAdd} onQuick={onQuick} />)}
                </div>
              </div>
            ))
          : <div className="demo-menu-grid">
              {items.map((item) => <ItemCard key={item.name} item={item} demo={demo} onAdd={onAdd} onQuick={onQuick} />)}
            </div>}
    </section>
  );
}

function ShopGrid({ demo, onAdd, onQuick }) {
  const cats = useMemo(() => ["الكل", ...new Set(demo.products.map((p) => p.cat))], [demo]);
  const [cat, setCat] = useState("الكل");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("popular");
  const [offersOnly, setOffersOnly] = useState(false);
  let items = demo.products
    .filter((p) => cat === "الكل" || p.cat === cat)
    .filter((p) => !query.trim() || p.name.includes(query.trim()) || (p.spec || "").includes(query.trim()))
    .filter((p) => !offersOnly || p.oldPrice);
  items = [...items].sort((a, b) =>
    sort === "low" ? a.price - b.price
    : sort === "high" ? b.price - a.price
    : sort === "rating" ? b.rating - a.rating
    : b.reviews - a.reviews);
  return (
    <section className="demo-section" id="demo-menu">
      <div className="demo-section-head">
        <span className="demo-eyebrow">المنتجات</span>
        <h2>تشكيلة {demo.name}</h2>
        <p>ابحث وفلتر ورتّب، وافتح العرض السريع لأي منتج. السلة تعمل فعليًا من أول ضغطة.</p>
      </div>
      <div className="shop-tools">
        <label className="search-box">
          <Search size={18} />
          <input maxLength={120} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ابحث عن منتج..." aria-label="بحث في المنتجات" />
        </label>
        <label className="sort-box">
          <SlidersHorizontal size={17} />
          <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="ترتيب المنتجات">
            <option value="popular">الأكثر مبيعًا</option>
            <option value="rating">الأعلى تقييمًا</option>
            <option value="low">السعر: من الأقل</option>
            <option value="high">السعر: من الأعلى</option>
          </select>
        </label>
        <label className="check-pill">
          <input maxLength={120} type="checkbox" checked={offersOnly} onChange={(e) => setOffersOnly(e.target.checked)} />
          <BadgePercent size={16} /> العروض فقط
        </label>
      </div>
      <div className="demo-tabs" role="group" aria-label="فئات المنتجات">
        {cats.map((c) => (
          <button key={c} aria-pressed={c === cat}
            className={c === cat ? "active" : ""} onClick={() => setCat(c)}>{c}</button>
        ))}
      </div>
      <p className="results-count" aria-live="polite">{items.length} منتج</p>
      {items.length === 0
        ? <p className="demo-empty">لا منتجات مطابقة، جرّب بحثًا آخر أو ألغِ الفلاتر.</p>
        : <div className="demo-shop-grid">
            {items.map((p) => <ItemCard key={p.name} item={p} demo={demo} onAdd={onAdd} onQuick={onQuick} />)}
          </div>}
    </section>
  );
}

function Reservation({ demo }) {
  const [step, setStep] = useState(1);
  const localToday = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  const [form, setForm] = useState({ name: "", phone: "", guests: 2, date: localToday(), time: "20:00", note: "" });
  const set = (k, v) => setForm({ ...form, [k]: v });
  const times = demo.slug === "cafe-layl" ? ["16:00","18:00","20:00","22:00","00:00","01:00","02:00"] : demo.slug === "cafe-rukn" ? ["08:00","10:00","13:00","16:00","19:00","21:00"] : ["13:00","15:00","17:00","19:00","20:00","21:00","22:00"];
  const fullTimes = ["19:00", "22:00"]; // تجريبي: يعرض كيف تظهر الأوقات الممتلئة
  const today = localToday();
  return (
    <section className="demo-section demo-reserve" id="demo-reserve">
      <div className="demo-section-head">
        <span className="demo-eyebrow"><CalendarCheck size={15} /> الحجز</span>
        <h2>احجز {demo.type === "cafe" ? "ركنك" : demo.type === "service" ? "موعدك" : "طاولتك"} في أقل من دقيقة</h2>
        <p>ثلاث خطوات واضحة وتأكيد فوري، كما سيجربه عميلك في الموقع الفعلي.</p>
      </div>
      <ol className="checkout-steps reserve-steps" aria-label="خطوات الحجز">
        {["الموعد", "بياناتك", "التأكيد"].map((s, i) => (
          <li key={s} className={step >= i + 1 ? "on" : ""}><span>{i + 1}</span>{s}</li>
        ))}
      </ol>
      {step === 3 ? (
        <div className="demo-done demo-done-card">
          <CheckCircle2 size={56} />
          <h4>تم تأكيد حجزك يا {form.name || "ضيفنا"}</h4>
          <div className="reserve-ticket">
            <span>الضيوف<b>{form.guests}</b></span>
            <span>التاريخ<b>{form.date || "اليوم"}</b></span>
            <span>الوقت<b dir="ltr">{form.time}</b></span>
          </div>
          <p>{form.note ? `ملاحظتك: ${form.note}. ` : ""}في الموقع الفعلي يصلك تأكيد واتساب وتذكير قبل الموعد، ويصل الحجز لإدارة {demo.name} مباشرة.</p>
          <a className="demo-btn demo-btn-accent" target="_blank" rel="noreferrer"
            href={waLink(`مرحبًا ${demo.name}، أكّدت حجزًا: ${form.guests} ضيوف، ${form.date} الساعة ${form.time}${form.note ? `، ملاحظة: ${form.note}` : ""}.`)}>
            <MessageCircle size={18} /> أكّد حجزك واتساب
          </a>
          <button className="demo-btn demo-btn-ghost" onClick={() => setStep(1)}>حجز آخر</button>
        </div>
      ) : step === 1 ? (
        <div className="demo-form reserve-form">
          <label>التاريخ
            <input type="date" required min={today} value={form.date} onChange={(e) => set("date", e.target.value)} />
          </label>
          <div className="field-block">
            <span>عدد الضيوف</span>
            <div className="option-row" role="group" aria-label="عدد الضيوف">
              {[1, 2, 3, 4, 5, 6, 8, 10].map((n) => (
                <button key={n} type="button" className={form.guests === n ? "on" : ""}
                  onClick={() => set("guests", n)} aria-pressed={form.guests === n}>{n}</button>
              ))}
            </div>
          </div>
          <div className="field-block">
            <span>الوقت المتاح</span>
            <div className="option-row" role="group" aria-label="وقت الحجز">
              {times.map((t) => {
                const full = fullTimes.includes(t);
                return (
                <button key={t} type="button" disabled={full}
                  className={`time-chip ${form.time === t ? "on" : ""} ${full ? "full" : ""}`}
                  onClick={() => set("time", t)} aria-pressed={form.time === t} dir="ltr">
                  {t}<small>{full ? "ممتلئ" : "متاح"}</small>
                </button>); })}
            </div>
          </div>
          <button className="demo-btn demo-btn-accent demo-btn-block" onClick={() => form.date >= today && setStep(2)} disabled={!form.date || form.date < today}>
            متابعة · {form.guests} ضيوف · {form.time}
          </button>
        </div>
      ) : (
        <form className="demo-form reserve-form" onSubmit={(e) => { e.preventDefault(); setStep(3); }}>
          <label>الاسم *<input maxLength={120} required value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="اسمك" autoComplete="name" /></label>
          <label>رقم الجوال (واتساب) *<input maxLength={120} required value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="05xxxxxxxx" pattern="[0-9+ ]{9,15}" title="رقم جوال صحيح" inputMode="tel" autoComplete="tel" /></label>
          <label>ملاحظة (مناسبة، جلسة خارجية...)
            <input maxLength={120} value={form.note} onChange={(e) => set("note", e.target.value)} placeholder="اختياري" />
          </label>
          <p className="reserve-summary">
            {form.guests} ضيوف · {form.date || "اليوم"} · الساعة {form.time} — تأكيد فوري وتذكير قبل الموعد.
          </p>
          <button className="demo-btn demo-btn-accent demo-btn-block" type="submit">تأكيد الحجز</button>
          <button className="demo-btn demo-btn-ghost demo-btn-block" type="button" onClick={() => setStep(1)}>رجوع للموعد</button>
        </form>
      )}
    </section>
  );
}

function Reviews({ demo }) {
  return (
    <section className="demo-section" id="demo-reviews">
      <div className="demo-section-head">
        <span className="demo-eyebrow"><Star size={15} /> آراء الزبائن</span>
        <h2>{demo.rating} من 5 — {demo.reviewsCount.toLocaleString("ar-SA")} تقييم</h2>
        <p>هذا ما يقوله عملاؤنا عن تجربتهم معنا.</p>
      </div>
      <div className="reviews-grid">
        {demo.reviews.map((r) => (
          <blockquote className="review-card" key={r.name}>
            <Stars value={r.stars} />
            <p>“{r.text}”</p>
            <footer><b>{r.name}</b><span>عميل موثّق</span></footer>
          </blockquote>
        ))}
      </div>
    </section>
  );
}

function DemoFaq({ demo }) {
  const [open, setOpen] = useState(0);
  return (
    <section className="demo-section" id="demo-faq">
      <div className="demo-section-head">
        <span className="demo-eyebrow">أسئلة شائعة</span>
        <h2>كل ما تريد معرفته</h2>
      </div>
      <div className="faq-list demo-faq">
        {demo.faqs.map((f, i) => (
          <div className={`faq-item ${open === i ? "open" : ""}`} key={f.q}>
            <button onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}>
              {f.q} <ChevronDown size={20} />
            </button>
            {open === i && <p>{f.a}</p>}
          </div>
        ))}
      </div>
    </section>
  );
}

export default function DemoPage() {
  const { slug } = useParams();
  const demo = demoBySlug(slug);
  const cart = useCart();
  const [cartOpen, setCartOpenRaw] = useState(false);
  const setCartOpen = (v) => { if (v) setToast(""); setCartOpenRaw(v); };
  const [quick, setQuick] = useState(null);
  const [toast, setToast] = useState("");
  const [order, setOrder] = useState({ type: "delivery", branch: BRANCHES[0] });
  const toastTimer = useRef(null);
  const notify = (msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 2600);
  };
  const addAndNotify = (item, qty = 1, option = "") => {
    cart.add(item, qty, option);
    try { navigator.vibrate?.(12); } catch {}
    notify(`أُضيف «${item.name}» إلى ${demo?.type === "shop" ? "السلة" : "طلبك"}`);
  };
  useEffect(() => {
    const els = document.querySelectorAll(".demo-section, .trust-bar");
    if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      els.forEach((el) => el.classList.add("in-view")); return;
    }
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in-view"); io.unobserve(e.target); }
    }), { threshold: 0.08 });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [slug]);
  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = demo ? `${demo.name} | ${demo.tag}` : "نموذج غير موجود | تكوين";
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta && demo) themeMeta.setAttribute("content", demo.theme.bg);
    const setMeta = (sel, val) => { const el = document.querySelector(sel); if (el && val) el.setAttribute("content", val); };
    const canon = document.querySelector('link[rel="canonical"]');
    if (demo) {
      setMeta('meta[name="description"]', `${demo.name} — ${demo.desc}`);
      setMeta('meta[property="og:title"]', `${demo.name} | ${demo.tag}`);
      setMeta('meta[property="og:url"]', `https://takween-website-murex.vercel.app/demo/${demo.slug}`);
      if (canon) canon.setAttribute("href", `https://takween-website-murex.vercel.app/demo/${demo.slug}`);
    }
    return () => { document.title = "تكوين | TAKWEEN — تصميم وتطوير المواقع"; if (canon) canon.setAttribute("href", "https://takween-website-murex.vercel.app/");
      const tm = document.querySelector('meta[name="theme-color"]'); if (tm) tm.setAttribute("content", "#04120e"); };
  }, [slug, demo]);
  if (!demo) {
    return (
      <main className="demo-missing">
        <h1>هذا النموذج غير موجود</h1>
        <p>ربما تغيّر الرابط. تصفح كل النماذج التجريبية من الصفحة الرئيسية.</p>
        <Link className="demo-btn demo-btn-accent" to="/#gallery">عودة للنماذج</Link>
        <a className="demo-btn demo-btn-ghost" target="_blank" rel="noreferrer"
          href={waLink("مرحبًا تكوين، أبغى أطلب موقع لنشاطي.")}>كلمنا واتساب</a>
      </main>
    );
  }
  const t = demo.theme;
  const style = {
    "--d-bg": t.bg, "--d-surface": t.surface, "--d-accent": t.accent,
    "--d-accent2": t.accent2, "--d-text": t.text, "--d-muted": t.muted,
  };
  const isReserve = demo.type === "restaurant" || demo.type === "cafe" || demo.type === "service";
  return (
    <div className={`demo demo--${demo.slug} mood-${identityOf(demo).mood}${cart.count > 0 ? " has-cart" : ""}`} style={style}>
      <AnnounceBar demo={demo} />
      <StoreHeader demo={demo} cartCount={cart.count} onCart={() => setCartOpen(true)} />
      <DemoHero demo={demo} cartCount={cart.count} onCart={() => setCartOpen(true)} onAdd={addAndNotify} onQuick={setQuick} />
      <TrustBar demo={demo} />
      {isFoodDemo(demo) && <OrderBar order={order} setOrder={setOrder} />}
      {demo.slug === "dar-anaqa"
        ? <FashionShowcase demo={demo} cartTotal={cart.total} onAdd={addAndNotify} />
        : <Signature demo={demo} onAdd={addAndNotify} />}
      <BestSellers demo={demo} onAdd={addAndNotify} onQuick={setQuick} />
      {demo.type === "shop"
        ? <ShopGrid demo={demo} onAdd={addAndNotify} onQuick={setQuick} />
        : <FoodMenu demo={demo} onAdd={addAndNotify} onQuick={setQuick} />}
      <div className={`demo-pair${isReserve ? "" : " demo-pair-single"}`}>
        {isReserve && <Reservation demo={demo} />}
        <Reviews demo={demo} />
      </div>
      <div className="demo-pair">
      <section className="demo-section demo-about" id="demo-about">
        <div>
          <span className="demo-eyebrow">قصتنا</span>
          <h2>حكاية {demo.name}</h2>
          <p>{demo.desc} نصنع تجربتك بعناية من أول زيارة حتى يصلك طلبك، ونحافظ على الجودة التي عرفتنا بها.</p>
          <ul className="demo-features demo-features-dark">
            <li><ShieldCheck size={17} /> جودة ثابتة في كل طلب</li>
            <li><Truck size={17} /> توصيل سريع من أقرب فرع</li>
            <li><Sparkles size={17} /> خدمة تليق بذوقك</li>
          </ul>
        </div>
        <img referrerPolicy="no-referrer" src={demo.image} alt={demo.name} loading="lazy" width="900" height="700" />
      </section>
      <DemoFaq demo={demo} />
      </div>
      <section className="demo-section demo-visit" id="demo-visit">
        <div className="demo-visit-card">
          <h2>زرنا أو اطلب أونلاين</h2>
          <p><MapPin size={18} /> {demo.location}</p>
          <p><Clock size={18} /> {demo.hours}</p>
          <div className="visit-actions">
            <a className="demo-btn demo-btn-ghost" target="_blank" rel="noreferrer"
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(demo.location)}`}>
              <MapPin size={17} /> افتح الموقع في الخرائط
            </a>
            <a className="demo-btn demo-btn-ghost" target="_blank" rel="noreferrer"
              href={waLink(`مرحبًا ${demo.name}، أبغى أطلب من عندكم.`)}>
              <MessageCircle size={17} /> اطلب عبر واتساب
            </a>
          </div>
        </div>
      </section>
      <footer className="demo-footer-full">
        <div className="demo-footer-grid">
          <div>
            <b className="demo-logo">{demo.name}</b>
            <p>{demo.desc}</p>
            <p className="rating-line"><Stars value={demo.rating} /> {demo.rating} ({demo.reviewsCount.toLocaleString("ar-SA")} تقييم)</p>
          </div>
          <nav aria-label="روابط المتجر">
            <b>تصفح</b>
            <a href="#demo-menu">{demo.type === "shop" ? "المنتجات" : demo.type === "service" ? "الخدمات" : "القائمة"}</a>
            <a href="#demo-reviews">التقييمات</a>
            <a href="#demo-faq">الأسئلة الشائعة</a>
            <a href="#demo-visit">الموقع والساعات</a>
          </nav>
          <div>
            <b>الدفع والتوصيل</b>
            <span>الدفع عند الاستلام · مدى · Apple Pay</span>
            <span>شحن/توصيل مجاني فوق {money(demo.freeAbove)}</span>
            <span>{demo.type === "shop" ? "إرجاع واستبدال خلال 14 يومًا" : "طلبك يُحضَّر طازجًا عند تأكيده"}</span>
          </div>
          <div>
            <b>تواصل</b>
            <span>{demo.location}</span>
            <span>{demo.hours}</span>
            <a className="footer-wa" target="_blank" rel="noreferrer"
              href={waLink(`مرحبًا ${demo.name}، أبغى أطلب من عندكم.`)}>
              <MessageCircle size={16} /> تواصل واتساب
            </a>
          </div>
        </div>
        <div className="demo-footer-bottom">
          <span>© {new Date().getFullYear()} {demo.name} · جميع الحقوق محفوظة</span>
          <span><Link to="/">المنصة الرئيسية</Link> · <Link to="/assistant">اسأل مساعد تكوين</Link> · <Link to="/">صُنع بواسطة تكوين TAKWEEN</Link></span>
        </div>
      </footer>
      {cart.count > 0 && !cartOpen && (
        <button className="floating-cart" onClick={() => setCartOpen(true)} aria-label="فتح السلة وإتمام الطلب">
          <span><ShoppingBag size={19} /> {cart.count} {cart.count === 1 ? "صنف" : "أصناف"}</span>
          <span className="floating-cart-progress" aria-hidden="true">
            <i style={{ width: `${Math.min(100, cart.total / demo.freeAbove * 100)}%` }} />
          </span>
          <b>{cart.total >= demo.freeAbove ? "توصيل مجاني ✓" : `باقي ${money(demo.freeAbove - cart.total)} للمجاني`}</b>
          <strong>إتمام · {money(cart.total)}</strong>
        </button>
      )}
      <nav className="app-bottom-nav" aria-label="تنقل التطبيق">
        <a href="#top" className="on" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
          <Home size={21} /><span>الرئيسية</span>
        </a>
        <a href="#demo-menu"><LayoutGrid size={21} /><span>الأقسام</span></a>
        <button onClick={() => setCartOpen(true)} aria-label="فتح السلة">
          <ShoppingBag size={21} /><span>السلة</span>
          {cart.count > 0 && <em>{cart.count}</em>}
        </button>
        <Link to="/"><ArrowRight size={21} /><span>المنصة الرئيسية</span></Link>
      </nav>
      <a className="wa-float" target="_blank" rel="noreferrer"
        aria-label="تواصل مع المتجر عبر واتساب"
        href={waLink(`مرحبًا ${demo.name}، أبغى أطلب من عندكم.`)}>
        <MessageCircle size={27} />
      </a>
      {toast && (
        <div className="toast" role="status" aria-live="polite">
          <span>{toast}</span>
          <button onClick={() => { setToast(""); setCartOpen(true); }}>عرض السلة</button>
        </div>
      )}
      <QuickView item={quick} demo={demo} close={() => setQuick(null)} onAdd={addAndNotify} />
      <CartDrawer open={cartOpen} close={() => setCartOpen(false)} cart={cart} demo={demo} order={order}
        kind={demo.type === "shop" ? "shop" : "food"} />
    </div>
  );
}
