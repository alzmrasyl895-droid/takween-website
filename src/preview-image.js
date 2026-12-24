// صورة معاينة شخصية واقعية تُرسم محليًا بالكانفس بصور فوتوغرافية حقيقية
// من أصول نماذج تكوين نفسها (كل صورة باسم صنفها وفئتها) — بدون خادم أو مفتاح أو تكلفة.
// الصور تُحمّل بـ crossOrigin حتى يبقى التنزيل PNG ممكنًا، وأي صورة تفشل
// (CORS/شبكة) تُستبدل بالتالية أو بتدرّج أنيق، فلا تنكسر الصورة أبدًا.

const TAGS = {
  "مطعم": "طعم يوصلك وين ما كنت",
  "كافيه": "قهوتك جاهزة قبل وصولك",
  "مخبز": "من الفرن إلى بابك وهو دافئ",
  "ملابس": "إطلالتك كاملة بضغطة",
  "بقالة": "مقاضيك على الطريق",
  "ورود": "هديتك توصل اليوم",
};
const PALETTES = [
  { bg: "#06231a", deep: "#04120e", accent: "#c8f169", accent2: "#57b06a", card: "#0e2f23", text: "#f4f1e6", sub: "#b9d8c2" },
  { bg: "#1a1206", deep: "#0d0903", accent: "#e8c877", accent2: "#b98a3c", card: "#2a1e0e", text: "#faf3e3", sub: "#d8c9a8" },
  { bg: "#160a24", deep: "#0b0516", accent: "#c9a7f5", accent2: "#8b5cf6", card: "#241238", text: "#f3efff", sub: "#c4b5e3" },
  { bg: "#0a1a2a", deep: "#050f1a", accent: "#7dd3fc", accent2: "#38bdf8", card: "#10283e", text: "#eef7ff", sub: "#a8c8e0" },
];

const cache = new Map();
function loadImg(src) {
  if (!src) return Promise.resolve(null);
  if (cache.has(src)) return cache.get(src);
  const p = new Promise((resolve) => {
    const im = new Image();
    im.crossOrigin = "anonymous";
    const to = setTimeout(() => resolve(null), 7000);
    im.onload = () => { clearTimeout(to); resolve(im.naturalWidth ? im : null); };
    im.onerror = () => { clearTimeout(to); resolve(null); };
    im.src = src;
  });
  cache.set(src, p);
  return p;
}

// صور حقيقية محلية من أصول نماذج تكوين (نفس صور الأصناف بأسمائها)،
// محفوظة داخل الموقع نفسه: سريعة، بدون CORS، وتعمل حتى لو تعطلت مصادر خارجية.
const ASSETS = {
  "مطعم": { heroes: ["/images/preview/restaurant/hero0.jpg", "/images/preview/restaurant/hero1.jpg"],
    items: [["سلطة الشمندر",0],["سلمون مشوي",1],["ريزوتو الفطر",2],["برجر النار",3],["مندي لحم (نفر)",4],["بطاطس بالجبن",5]].map(([name,i])=>({name,img:`/images/preview/restaurant/item${i}.jpg`})) },
  "كافيه": { heroes: ["/oat-hero.jpg", "/images/preview/cafe/hero0.jpg", "/images/preview/cafe/hero1.jpg"],
    items: [["إسبريسو",0],["فلات وايت",1],["آيس لاتيه",2],["ماتشا لاتيه",3],["V60 تقطير",4],["قهوة عربية بالهيل",5]].map(([name,i])=>({name,img:`/images/preview/cafe/item${i}.jpg`})) },
  "مخبز": { heroes: ["/images/preview/bakery/hero0.jpg"],
    items: [["كرواسون بالزبدة",0],["خبز ريفي بالحبوب",1],["تشيز كيك سان سباستيان",2],["بان كيك بالعسل",3],["معمول بالتمر",4],["بريوش بالشوكولاتة",5]].map(([name,i])=>({name,img:`/images/preview/bakery/item${i}.jpg`})) },
  "ملابس": { heroes: ["/images/preview/fashion/hero0.jpg"],
    items: [["عباية انسيابية",0],["حقيبة جلد طبيعي",1],["حذاء رياضي أبيض",2],["تيشيرت قطن عضوي",3],["قميص كتان صيفي",4],["ساعة كلاسيكية",5]].map(([name,i])=>({name,img:`/images/preview/fashion/item${i}.jpg`})) },
  "بقالة": { heroes: ["/images/preview/grocery/hero0.jpg"],
    items: [["سلة خضار مشكلة",0],["تفاح أحمر (كيلو)",1],["حليب طازج 2 لتر",2],["بيض بلدي (طبق 30)",3],["قهوة عربية مطحونة",4],["مقاضي أسبوعية للعائلة",5]].map(([name,i])=>({name,img:`/images/preview/grocery/item${i}.jpg`})) },
  "ورود": { heroes: ["/images/preview/flowers/hero0.jpg"],
    items: [["باقة توليب ملونة",0],["تنسيق ورد مع شوكولاتة",1],["صندوق هدية المناسبات",2],["باقة ورد وردي",3],["باقة ورد أحمر كلاسيكية",4],["باقة أبيض وأخضر",5]].map(([name,i])=>({name,img:`/images/preview/flowers/item${i}.jpg`})) },
};
function candidates(cat) { return ASSETS[cat] || ASSETS["مطعم"]; }

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
// رسم صورة تملأ الإطار (cover) مع قصّ من المنتصف
function cover(ctx, im, x, y, w, h) {
  const s = Math.max(w / im.naturalWidth, h / im.naturalHeight);
  const dw = im.naturalWidth * s, dh = im.naturalHeight * s;
  ctx.drawImage(im, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

export function drawPreview(canvas, info = {}, variant = 0) {
  const token = (canvas._pvToken = (canvas._pvToken || 0) + 1);
  const cat = TAGS[info.cat] ? info.cat : "مطعم";
  const { heroes, items } = candidates(cat);
  const v = Math.abs(variant);
  const heroSrc = heroes.length ? heroes[v % heroes.length] : null;
  // ترتيب الأصناف يتبدل مع «غيّر الشكل» ونأخذ أول ٤ صور تنجح فعليًا
  const rotated = items.length ? items.slice(v % items.length).concat(items.slice(0, v % items.length)) : [];

  const paint = (heroIm, itemIms) => {
    if (canvas._pvToken !== token) return; // تغيّر الشكل/المعلومات أثناء التحميل
    const W = 720, H = 1080, dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = W * dpr; canvas.height = H * dpr;
    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);
    const pal = PALETTES[v % PALETTES.length];
    const name = info.bizName || `${cat}ك الجديد`;
    const needs = info.needs || (info.need ? info.need.split(" + ") : []);
    const cta = needs.includes("حجز") ? "احجز الآن" : needs.includes("متجر وسلة شراء") ? "تسوّق الآن" : "اطلب الآن";
    const cta2 = needs.includes("منيو/قائمة") || needs.includes("حجز") ? "شوف المنيو" : "تصفح المنتجات";
    const font = (w, s) => `${w} ${s}px Cairo, Alexandria, system-ui, sans-serif`;

    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, pal.bg); g.addColorStop(1, pal.deep);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (const [x, y, r, a] of [[W * .85, 90, 320, .20], [60, H * .75, 280, .14]]) {
      const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, pal.accent + Math.round(a * 255).toString(16).padStart(2, "0"));
      rg.addColorStop(1, "transparent");
      ctx.fillStyle = rg; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    ctx.direction = "rtl"; ctx.textAlign = "center";

    // شعار تكوين أعلى
    ctx.fillStyle = pal.accent;
    [0, 1, 2].forEach((i) => { ctx.save(); ctx.translate(W / 2 - 26 + i * 26, 54); ctx.transform(1, -.32, 0, 1, 0, 0); rr(ctx, -6, i === 1 ? -24 : -16, 12, i === 1 ? 48 : 32, 6); ctx.fill(); ctx.restore(); });
    ctx.fillStyle = pal.sub; ctx.font = font(700, 21);
    ctx.fillText("معاينة تقريبية من تكوين", W / 2, 112);

    // إطار جوال
    const px = 86, py = 142, pw = W - 172, ph = 792;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,.55)"; ctx.shadowBlur = 46; ctx.shadowOffsetY = 22;
    rr(ctx, px, py, pw, ph, 52); ctx.fillStyle = pal.card; ctx.fill();
    ctx.restore();
    rr(ctx, px, py, pw, ph, 52); ctx.strokeStyle = pal.accent + "66"; ctx.lineWidth = 2; ctx.stroke();
    ctx.save(); rr(ctx, px, py, pw, ph, 52); ctx.clip();

    // الصورة الرئيسية الحقيقية + تدرّج داكن للنص
    const hh = 316;
    if (heroIm) cover(ctx, heroIm, px, py, pw, hh);
    else { const hg = ctx.createLinearGradient(px, py, px + pw, py + hh); hg.addColorStop(0, pal.accent2); hg.addColorStop(1, pal.deep); ctx.fillStyle = hg; ctx.fillRect(px, py, pw, hh); }
    const shade = ctx.createLinearGradient(0, py + hh * .32, 0, py + hh);
    shade.addColorStop(0, "rgba(0,0,0,0)"); shade.addColorStop(1, "rgba(0,0,0,.82)");
    ctx.fillStyle = shade; ctx.fillRect(px, py, pw, hh);
    const topShade = ctx.createLinearGradient(0, py, 0, py + 90);
    topShade.addColorStop(0, "rgba(0,0,0,.45)"); topShade.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = topShade; ctx.fillRect(px, py, pw, 90);
    // شارة الفئة
    ctx.font = font(800, 22);
    const bw = ctx.measureText(cat).width + 44;
    rr(ctx, px + pw - bw - 22, py + 22, bw, 42, 21); ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.fill();
    ctx.strokeStyle = pal.accent + "aa"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = pal.accent; ctx.fillText(cat, px + pw - bw / 2 - 22, py + 51);

    ctx.fillStyle = "#fff"; ctx.font = font(900, name.length > 16 ? 42 : 54);
    ctx.shadowColor = "rgba(0,0,0,.6)"; ctx.shadowBlur = 14;
    ctx.fillText(name, W / 2, py + hh - 86);
    ctx.font = font(700, 26); ctx.fillStyle = "rgba(255,255,255,.92)";
    ctx.fillText(TAGS[cat], W / 2, py + hh - 46);
    ctx.shadowBlur = 0;
    const meta = [info.city && `${info.city}${info.district ? " · حي " + info.district : ""}`,
      info.branches && (info.branches === "1" ? "فرع واحد" : `${info.branches} فروع`)].filter(Boolean).join("   ");
    if (meta) { ctx.font = font(800, 23); ctx.fillStyle = pal.accent; ctx.fillText(meta, W / 2, py + hh - 14); }

    // بطاقات أصناف بصور حقيقية وأسمائها ٢×٢
    const cw = (pw - 72) / 2, ch = 178, iy = py + hh + 20;
    const shown = itemIms.slice(0, 4);
    for (let i = 0; i < 4; i++) {
      const x = px + 24 + (i % 2) * (cw + 24), y = iy + Math.floor(i / 2) * (ch + 16);
      rr(ctx, x, y, cw, ch, 26); ctx.fillStyle = "rgba(255,255,255,.06)"; ctx.fill();
      ctx.strokeStyle = pal.accent + "33"; ctx.lineWidth = 1.5; ctx.stroke();
      const entry = shown[i];
      ctx.save(); rr(ctx, x, y, cw, 112, 26); ctx.clip();
      if (entry?.im) cover(ctx, entry.im, x, y, cw, 112);
      else { const ig = ctx.createLinearGradient(x, y, x + cw, y + 128); ig.addColorStop(0, pal.accent2); ig.addColorStop(1, pal.deep); ctx.fillStyle = ig; ctx.fillRect(x, y, cw, 112); }
      ctx.restore();
      ctx.fillStyle = pal.text; ctx.font = font(800, 24);
      const label = entry?.name || "صنف مميز";
      ctx.fillText(label.length > 18 ? label.slice(0, 17) + "…" : label, x + cw / 2, y + 142);
      ctx.fillStyle = pal.accent; ctx.font = font(900, 21); ctx.fillText("أضف +", x + cw / 2, y + 168);
    }

    // أزرار الحاجة
    const by = iy + 2 * (ch + 16) + 2;
    rr(ctx, px + 24, by, pw - 48, 56, 28); ctx.fillStyle = pal.accent; ctx.fill();
    ctx.fillStyle = "#0a1f14"; ctx.font = font(900, 29); ctx.fillText(cta, W / 2, by + 38);
    ctx.restore();

    // حجة الفروع + ختام
    ctx.fillStyle = pal.text; ctx.font = font(900, 34);
    ctx.fillText("كل فرع مربوط، وكل طلب محسوب", W / 2, py + ph + 62);
    ctx.fillStyle = pal.sub; ctx.font = font(700, 22);
    ctx.fillText(info.plan ? `باقة «${info.plan}» · صُنع بواسطة تكوين TAKWEEN` : "صُنع بواسطة تكوين TAKWEEN", W / 2, py + ph + 100);
  };

  paint(null, []); // رسم فوري أنيق، ثم الصور الحقيقية فور وصولها
  (async () => {
    const heroIm = await loadImg(heroSrc) || await loadImg(heroes.find((h) => h !== heroSrc));
    const loaded = [];
    // حمّل المرشحين بالتوازي وخذ أول ٤ ناجحة بترتيبها
    const results = await Promise.all(rotated.slice(0, 10).map(async (it) => ({ name: it.name, im: await loadImg(it.img) })));
    for (const r of results) { if (r.im && loaded.length < 4) loaded.push(r); }
    paint(heroIm, loaded);
  })();
  return canvas;
}
