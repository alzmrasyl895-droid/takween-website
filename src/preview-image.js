// صورة معاينة شخصية تُرسم محليًا بالكانفس — بدون خادم أو مفتاح أو تكلفة.
const THEMES = {
  "مطعم": { items: ["شاورما على الفحم", "برجر لحم بلدي", "مندي دجاج", "مشويات مشكلة"], tag: "طعم يوصلك وين ما كنت", glyph: "🍽" },
  "كافيه": { items: ["لاتيه مختص", "ماتشا باردة", "كرواسون زبدة", "تشيز كيك"], tag: "قهوتك جاهزة قبل وصولك", glyph: "☕" },
  "مخبز": { items: ["خبز تنور", "كيك مناسبات", "معمول تمر", "فطائر مشكلة"], tag: "من الفرن إلى بابك وهو دافئ", glyph: "🥐" },
  "ملابس": { items: ["عباية فاخرة", "ثوب رجالي", "طقم نسائي", "إكسسوارات"], tag: "إطلالتك كاملة بضغطة", glyph: "👗" },
  "بقالة": { items: ["مقاضي البيت", "خضار طازجة", "ألبان وأجبان", "مشروبات"], tag: "مقاضيك على الطريق", glyph: "🧺" },
  "ورود": { items: ["باقة ورد طبيعي", "تنسيق هدية", "شوكولاتة فاخرة", "بطاقة إهداء"], tag: "هديتك توصل اليوم", glyph: "💐" },
};
const PALETTES = [
  { bg: "#06231a", deep: "#04120e", accent: "#c8f169", accent2: "#57b06a", card: "#0e2f23", text: "#f4f1e6", sub: "#b9d8c2" },
  { bg: "#1a1206", deep: "#0d0903", accent: "#e8c877", accent2: "#b98a3c", card: "#2a1e0e", text: "#faf3e3", sub: "#d8c9a8" },
  { bg: "#160a24", deep: "#0b0516", accent: "#c9a7f5", accent2: "#8b5cf6", card: "#241238", text: "#f3efff", sub: "#c4b5e3" },
  { bg: "#0a1a2a", deep: "#050f1a", accent: "#7dd3fc", accent2: "#38bdf8", card: "#10283e", text: "#eef7ff", sub: "#a8c8e0" },
];

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

export function drawPreview(canvas, info = {}, variant = 0) {
  const W = 720, H = 1080, dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = W * dpr; canvas.height = H * dpr;
  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);
  const cat = THEMES[info.cat] ? info.cat : "مطعم";
  const theme = THEMES[cat];
  const pal = PALETTES[Math.abs(variant) % PALETTES.length];
  const name = info.bizName || `${cat}ك الجديد`;
  const needs = info.needs || (info.need ? info.need.split(" + ") : []);
  const cta = needs.includes("حجز") ? "احجز الآن" : needs.includes("متجر وسلة شراء") ? "تسوّق الآن" : "اطلب الآن";
  const cta2 = needs.includes("منيو/قائمة") ? "شوف المنيو" : needs.includes("حجز") ? "شوف المنيو" : "تصفح المنتجات";

  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, pal.bg); g.addColorStop(1, pal.deep);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // هالات ضوئية
  for (const [x, y, r, a] of [[W * .85, 90, 320, .20], [60, H * .75, 280, .14]]) {
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, pal.accent + Math.round(a * 255).toString(16).padStart(2, "0"));
    rg.addColorStop(1, "transparent");
    ctx.fillStyle = rg; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.direction = "rtl"; ctx.textAlign = "center";
  const font = (w, s) => `${w} ${s}px Cairo, Alexandria, system-ui, sans-serif`;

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

  // رأس المتجر
  const hg = ctx.createLinearGradient(px, py, px + pw, py + 300);
  hg.addColorStop(0, pal.accent2); hg.addColorStop(1, pal.deep);
  ctx.fillStyle = hg; ctx.fillRect(px, py, pw, 292);
  // رمز مرسوم (دائرة طاقة + حرف الفئة) يظهر بكل جهاز بدون خط إيموجي
  const og = ctx.createRadialGradient(W/2-14, py+74, 6, W/2, py+92, 52);
  og.addColorStop(0, "#ffffff"); og.addColorStop(.35, pal.accent); og.addColorStop(1, pal.accent2);
  ctx.fillStyle = og; ctx.beginPath(); ctx.arc(W/2, py+92, 46, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = "#0a1f14"; ctx.font = font(900, 44); ctx.fillText(cat[0], W/2, py+108);
  ctx.fillStyle = "#fff"; ctx.font = font(900, name.length > 16 ? 40 : 50);
  ctx.fillText(name, W / 2, py + 200);
  ctx.font = font(700, 25); ctx.fillStyle = "rgba(255,255,255,.88)";
  ctx.fillText(theme.tag, W / 2, py + 242);
  const meta = [info.city && `${info.city}${info.district ? " · حي " + info.district : ""}`,
    info.branches && (info.branches === "1" ? "فرع واحد" : `${info.branches} فروع`)].filter(Boolean).join("   ");
  if (meta) { ctx.font = font(800, 23); ctx.fillStyle = pal.accent; ctx.fillText(meta, W / 2, py + 278); }

  // بطاقات الأصناف ٢×٢
  const cw = (pw - 72) / 2, ch = 150;
  theme.items.forEach((item, i) => {
    const x = px + 24 + (i % 2) * (cw + 24), y = py + 322 + Math.floor(i / 2) * (ch + 20);
    rr(ctx, x, y, cw, ch, 26); ctx.fillStyle = "rgba(255,255,255,.06)"; ctx.fill();
    ctx.strokeStyle = pal.accent + "33"; ctx.lineWidth = 1.5; ctx.stroke();
    const ig = ctx.createRadialGradient(x+cw/2-6, y+34, 4, x+cw/2, y+44, 30);
    ig.addColorStop(0, "#ffffff"); ig.addColorStop(.4, pal.accent); ig.addColorStop(1, pal.accent2);
    ctx.fillStyle = ig; ctx.beginPath(); ctx.arc(x+cw/2, y+44, 26, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = "#0a1f14"; ctx.font = font(900, 26); ctx.fillText(item[0], x+cw/2, y+53);
    ctx.fillStyle = pal.text; ctx.font = font(800, 25); ctx.fillText(item, x + cw / 2, y + 112);
    ctx.fillStyle = pal.accent; ctx.font = font(900, 21); ctx.fillText("أضف +", x + cw / 2, y + 140);
  });

  // أزرار الحاجة
  const by = py + 322 + 2 * (ch + 20) + 8;
  rr(ctx, px + 24, by, pw - 48, 68, 34); ctx.fillStyle = pal.accent; ctx.fill();
  ctx.fillStyle = "#0a1f14"; ctx.font = font(900, 30); ctx.fillText(cta, W / 2, by + 45);
  rr(ctx, px + 24, by + 84, pw - 48, 58, 29);
  ctx.strokeStyle = pal.accent; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = pal.accent; ctx.font = font(800, 25); ctx.fillText(cta2, W / 2, by + 122);
  ctx.restore();

  // حجة الفروع + ختام
  ctx.fillStyle = pal.text; ctx.font = font(900, 34);
  ctx.fillText("كل فرع مربوط، وكل طلب محسوب", W / 2, py + ph + 62);
  ctx.fillStyle = pal.sub; ctx.font = font(700, 22);
  ctx.fillText(info.plan ? `باقة «${info.plan}» · صُنع بواسطة تكوين TAKWEEN` : "صُنع بواسطة تكوين TAKWEEN", W / 2, py + ph + 100);
  return canvas;
}
