import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft, CalendarCheck, CheckCircle2, Clock, MapPin, Minus, Plus,
  ShieldCheck, ShoppingBag, Sparkles, Trash2, Truck, X,
} from "lucide-react";
import { demoBySlug } from "./data.js";

const money = (n) => `${n} ر.س`;

function useCart() {
  const [cart, setCart] = useState({}); // key -> {item, qty}
  const add = (item) =>
    setCart((c) => ({ ...c, [item.name]: { item, qty: (c[item.name]?.qty || 0) + 1 } }));
  const setQty = (name, qty) =>
    setCart((c) => {
      const next = { ...c };
      if (qty <= 0) delete next[name];
      else next[name] = { ...next[name], qty };
      return next;
    });
  const lines = Object.values(cart);
  const count = lines.reduce((s, l) => s + l.qty, 0);
  const total = lines.reduce((s, l) => s + l.qty * l.item.price, 0);
  return { lines, count, total, add, setQty, clear: () => setCart({}) };
}

function CartDrawer({ open, close, cart, demo, kind }) {
  const [done, setDone] = useState(false);
  useEffect(() => { if (open) setDone(false); }, [open ]);
  if (!open) return null;
  return (
    <div className="demo-drawer-backdrop" onMouseDown={close}>
      <aside className="demo-drawer" onMouseDown={(e) => e.stopPropagation()} aria-label="السلة">
        <div className="demo-drawer-head">
          <h3><ShoppingBag size={20} /> {kind === "shop" ? "سلة التسوق" : "طلبك"}</h3>
          <button className="demo-icon-btn" onClick={close} aria-label="إغلاق"><X /></button>
        </div>
        {done ? (
          <div className="demo-done">
            <CheckCircle2 size={52} />
            <h4>تم استلام {kind === "shop" ? "طلب الشراء" : "طلبك"} التجريبي</h4>
            <p>هذا تأكيد داخل النموذج التجريبي فقط، دون دفع حقيقي. في موقعك الفعلي يصل الطلب إلى لوحة تحكمك أو واتساب مباشرة.</p>
            <button className="demo-btn demo-btn-accent" onClick={close}>متابعة التصفح</button>
          </div>
        ) : cart.lines.length === 0 ? (
          <p className="demo-empty">السلة فارغة بعد. أضف شيئًا يعجبك من {kind === "shop" ? "المنتجات" : "القائمة"}.</p>
        ) : (
          <>
            <ul className="demo-cart-lines">
              {cart.lines.map(({ item, qty }) => (
                <li key={item.name}>
                  <div className="demo-cart-info"><b>{item.name}</b><span>{money(item.price)}</span></div>
                  <div className="demo-qty">
                    <button onClick={() => cart.setQty(item.name, qty + 1)} aria-label="زيادة"><Plus size={15} /></button>
                    <span>{qty}</span>
                    <button onClick={() => cart.setQty(item.name, qty - 1)} aria-label="إنقاص"><Minus size={15} /></button>
                  </div>
                  <b className="demo-cart-sum">{money(item.price * qty)}</b>
                  <button className="demo-trash" onClick={() => cart.setQty(item.name, 0)} aria-label="حذف"><Trash2 size={16} /></button>
                </li>
              ))}
            </ul>
            <div className="demo-cart-total"><span>المجموع</span><b>{money(cart.total)}</b></div>
            <p className="demo-note">الأسعار تجريبية لعرض شكل الموقع، والدفع غير مفعّل في النموذج.</p>
            <button className="demo-btn demo-btn-accent demo-btn-block"
              onClick={() => { setDone(true); cart.clear(); }}>
              تأكيد {kind === "shop" ? "الشراء" : "الطلب"} التجريبي
            </button>
          </>
        )}
      </aside>
    </div>
  );
}

function DemoTopBar({ demo }) {
  return (
    <div className="demo-topbar">
      <span><Sparkles size={16} /> هذا نموذج تجريبي من <b>تكوين TAKWEEN</b> — الأسعار والطلبات للعرض فقط</span>
      <span className="demo-topbar-actions">
        <Link to="/#gallery" className="demo-topbar-link">كل النماذج</Link>
        <Link to={`/?request=${encodeURIComponent(demo.category + " — مثل " + demo.name)}`} className="demo-topbar-cta">
          أريد موقعًا مشابهًا <ArrowLeft size={15} />
        </Link>
      </span>
    </div>
  );
}

function DemoHero({ demo, cartCount, onCart }) {
  return (
    <header className="demo-hero">
      <img className="demo-hero-img" src={demo.image} alt={demo.name} />
      <div className="demo-hero-shade" />
      <nav className="demo-nav">
        <span className="demo-logo">{demo.name}</span>
        <span className="demo-nav-links">
          <a href="#demo-menu">{demo.type === "shop" ? "المنتجات" : "القائمة"}</a>
          <a href="#demo-about">عنّا</a>
          <a href="#demo-visit">زرنا</a>
        </span>
        <button className="demo-cart-btn" onClick={onCart} aria-label="فتح السلة">
          <ShoppingBag size={19} /> <span>{demo.type === "shop" ? "السلة" : "طلبي"}</span>
          {cartCount > 0 && <em>{cartCount}</em>}
        </button>
      </nav>
      <div className="demo-hero-copy">
        <span className="demo-eyebrow">{demo.tag} · نموذج تجريبي</span>
        <h1>{demo.heroTitle}</h1>
        <p>{demo.heroText}</p>
        <div className="demo-hero-actions">
          <a className="demo-btn demo-btn-accent" href="#demo-menu">{demo.type === "shop" ? "تسوّق الآن" : "تصفح القائمة"}</a>
          <a className="demo-btn demo-btn-ghost" href="#demo-visit"><MapPin size={17} /> {demo.location}</a>
        </div>
        <ul className="demo-features">
          {demo.features.map((f) => <li key={f}><CheckCircle2 size={16} /> {f}</li>)}
        </ul>
      </div>
    </header>
  );
}

function FoodMenu({ demo, cart }) {
  const sections = demo.menu.map((s) => s.section);
  const [active, setActive] = useState(sections[0]);
  const current = demo.menu.find((s) => s.section === active) || demo.menu[0];
  return (
    <section className="demo-section" id="demo-menu">
      <div className="demo-section-head">
        <span className="demo-eyebrow">القائمة</span>
        <h2>اختر ما يشتهيه مزاجك</h2>
        <p>أسعار تجريبية لعرض تجربة الطلب كما سيراها عميلك.</p>
      </div>
      <div className="demo-tabs" role="tablist">
        {sections.map((s) => (
          <button key={s} role="tab" aria-selected={s === active}
            className={s === active ? "active" : ""} onClick={() => setActive(s)}>{s}</button>
        ))}
      </div>
      <div className="demo-menu-grid">
        {current.items.map((item) => (
          <article className="demo-dish" key={item.name}>
            {item.img && <img src={item.img} alt={item.name} loading="lazy" />}
            <div className="demo-dish-body">
              <div className="demo-dish-top">
                <h3>{item.name}</h3>
                {item.badge && <span className="demo-badge">{item.badge}</span>}
              </div>
              <p>{item.desc}</p>
              <div className="demo-dish-foot">
                <b>{money(item.price)}</b>
                <button className="demo-add" onClick={() => cart.add(item)}><Plus size={16} /> أضف للطلب</button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function ShopGrid({ demo, cart }) {
  const cats = useMemo(() => ["الكل", ...new Set(demo.products.map((p) => p.cat))], [demo]);
  const [cat, setCat] = useState("الكل");
  const items = cat === "الكل" ? demo.products : demo.products.filter((p) => p.cat === cat);
  return (
    <section className="demo-section" id="demo-menu">
      <div className="demo-section-head">
        <span className="demo-eyebrow">المنتجات</span>
        <h2>تشكيلة {demo.name}</h2>
        <p>أسعار تجريبية، والسلة تعمل فعليًا داخل هذا النموذج.</p>
      </div>
      <div className="demo-tabs" role="tablist">
        {cats.map((c) => (
          <button key={c} role="tab" aria-selected={c === cat}
            className={c === cat ? "active" : ""} onClick={() => setCat(c)}>{c}</button>
        ))}
      </div>
      <div className="demo-shop-grid">
        {items.map((p) => (
          <article className="demo-product" key={p.name}>
            <div className="demo-product-img">
              <img src={p.img} alt={p.name} loading="lazy" />
              {p.badge && <span className="demo-badge demo-badge-float">{p.badge}</span>}
            </div>
            <div className="demo-product-body">
              <span className="demo-product-cat">{p.cat}</span>
              <h3>{p.name}</h3>
              {p.spec && <p>{p.spec}</p>}
              <div className="demo-dish-foot">
                <b>{money(p.price)} {p.oldPrice && <s>{money(p.oldPrice)}</s>}</b>
                <button className="demo-add" onClick={() => cart.add(p)}><Plus size={16} /> أضف للسلة</button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function Reservation({ demo }) {
  const [sent, setSent] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", guests: "2", date: "", time: "20:00" });
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  return (
    <section className="demo-section demo-reserve" id="demo-reserve">
      <div className="demo-section-head">
        <span className="demo-eyebrow"><CalendarCheck size={15} /> الحجز</span>
        <h2>احجز {demo.type === "cafe" ? "ركنك" : "طاولتك"}</h2>
        <p>نموذج حجز تفاعلي كما سيظهر لعملائك، مع تأكيد فوري داخل الصفحة.</p>
      </div>
      {sent ? (
        <div className="demo-done demo-done-card">
          <CheckCircle2 size={52} />
          <h4>تم استلام حجزك التجريبي يا {form.name || "ضيفنا"}</h4>
          <p>{form.guests} ضيوف · {form.date || "اليوم"} · الساعة {form.time}. في الموقع الفعلي يصلك تأكيد ويصل الحجز إلى إدارة {demo.name} مباشرة.</p>
          <button className="demo-btn demo-btn-ghost" onClick={() => setSent(false)}>حجز آخر</button>
        </div>
      ) : (
        <form className="demo-form" onSubmit={(e) => { e.preventDefault(); setSent(true); }}>
          <label>الاسم *<input required value={form.name} onChange={set("name")} placeholder="اسمك" /></label>
          <label>رقم الجوال *<input required value={form.phone} onChange={set("phone")} placeholder="05xxxxxxxx" inputMode="tel" /></label>
          <label>عدد الضيوف
            <select value={form.guests} onChange={set("guests")}>
              {[1,2,3,4,5,6,8,10].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
          <label>التاريخ<input type="date" value={form.date} onChange={set("date")} /></label>
          <label>الوقت<input type="time" value={form.time} onChange={set("time")} /></label>
          <button className="demo-btn demo-btn-accent demo-btn-block" type="submit">تأكيد الحجز التجريبي</button>
        </form>
      )}
    </section>
  );
}

export default function DemoPage() {
  const { slug } = useParams();
  const demo = demoBySlug(slug);
  const cart = useCart();
  const [cartOpen, setCartOpen] = useState(false);
  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = demo ? `${demo.name} — نموذج تجريبي من تكوين` : "نموذج غير موجود | تكوين";
    return () => { document.title = "تكوين | TAKWEEN — تصميم وتطوير المواقع"; };
  }, [slug, demo]);
  if (!demo) {
    return (
      <main className="demo-missing">
        <h1>هذا النموذج غير موجود</h1>
        <p>ربما تغيّر الرابط. تصفح كل النماذج التجريبية من الصفحة الرئيسية.</p>
        <Link className="demo-btn demo-btn-accent" to="/#gallery">عودة للنماذج</Link>
      </main>
    );
  }
  const t = demo.theme;
  const style = {
    "--d-bg": t.bg, "--d-surface": t.surface, "--d-accent": t.accent,
    "--d-accent2": t.accent2, "--d-text": t.text, "--d-muted": t.muted,
  };
  return (
    <div className="demo" style={style}>
      <DemoTopBar demo={demo} />
      <DemoHero demo={demo} cartCount={cart.count} onCart={() => setCartOpen(true)} />
      {demo.type === "shop"
        ? <ShopGrid demo={demo} cart={cart} />
        : <FoodMenu demo={demo} cart={cart} />}
      {(demo.type === "restaurant" || demo.type === "cafe") && <Reservation demo={demo} />}
      <section className="demo-section demo-about" id="demo-about">
        <div>
          <span className="demo-eyebrow">عن {demo.name}</span>
          <h2>تجربة مصممة لتُشبه علامتك</h2>
          <p>{demo.desc} هذا القسم في موقعك الفعلي يحكي قصتك ويعرض صورك الحقيقية وآراء عملائك، بصوت وهوية خاصين بنشاطك.</p>
          <ul className="demo-features demo-features-dark">
            <li><ShieldCheck size={17} /> طلبات وحجوزات تصل إلى لوحة تحكمك</li>
            <li><Truck size={17} /> ربط واتساب وتوصيل حسب نشاطك</li>
            <li><Sparkles size={17} /> تصميم متجاوب مع الجوال والكمبيوتر</li>
          </ul>
        </div>
        <img src={demo.image} alt={demo.name} loading="lazy" />
      </section>
      <section className="demo-section demo-visit" id="demo-visit">
        <div className="demo-visit-card">
          <h2>زرنا أو اطلب أونلاين</h2>
          <p><MapPin size={18} /> {demo.location}</p>
          <p><Clock size={18} /> {demo.hours}</p>
          <Link className="demo-btn demo-btn-accent"
            to={`/?request=${encodeURIComponent(demo.category + " — مثل " + demo.name)}`}>
            أريد موقعًا مثل هذا من تكوين <ArrowLeft size={16} />
          </Link>
        </div>
      </section>
      <footer className="demo-footer">
        <span>© {new Date().getFullYear()} {demo.name} — نموذج تجريبي</span>
        <Link to="/">صُنع بواسطة تكوين TAKWEEN</Link>
      </footer>
      {cart.count > 0 && !cartOpen && (
        <button className="demo-floating-cart" onClick={() => setCartOpen(true)}>
          <ShoppingBag size={19} /> {cart.count} · {money(cart.total)}
        </button>
      )}
      <CartDrawer open={cartOpen} close={() => setCartOpen(false)} cart={cart} demo={demo}
        kind={demo.type === "shop" ? "shop" : "food"} />
    </div>
  );
}
