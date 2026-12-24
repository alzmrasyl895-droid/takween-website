// مساعد تكوين الذكي — محرك فهم محلي موسّع، بدون أي API أو تكلفة.
// يفهم العربي واللهجة والأخطاء الإملائية بالتقريب، ويتذكر سياق المحادثة،
// ويجاوب عن كل ما حول موقع تكوين وفكرته وحجة الفروع.
// لا سعر ولا مدة محددة أبدًا: تقريبًا وحسب المشروع، ثم عرض من صاحب تكوين.
import { visibleDemos, waLink } from "./data.js";
import { matchDemos, demoRoute } from "./demo-match.js";
import { seqForText, frag } from "./voice-map.js";

// ---------- تطبيع النص ----------
export const norm = (s) => String(s || "").toLowerCase()
  .replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d))
  .replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d))
  .replace(/(\d)([\u0621-\u064A])/g, "$1 $2").replace(/([\u0621-\u064A])(\d)/g, "$1 $2")
  .replace(/[\u064B-\u0652\u0640]/g, "")
  .replace(/[إأآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي")
  .replace(/ؤ/g, "و").replace(/ئ/g, "ي").replace(/گ/g, "ك").replace(/چ/g, "ج").replace(/پ/g, "ب").replace(/ڤ/g, "ف")
  .replace(/[؟?!.,،؛:()«»"'`~|/\\_-]/g, " ")
  .replace(/(.)\1{2,}/g, "$1$1") // مطعععم → مطععم (تكرار زائد)
  .replace(/\s+/g, " ").trim();

// مرادفات اللهجة والعامية والإنجليزية → كلمة موحدة
const SYN = {
  "ابي": "ابغى", "ابغا": "ابغى", "عايز": "ابغى", "بدي": "ابغى", "ودي": "ابغى", "ابغ": "ابغى",
  "بكم": "كم سعر", "قديش": "كم", "اديش": "كم", "شكثر": "كم", "بقداش": "كم",
  "ثمن": "سعر", "تكلفه": "سعر", "فلوس": "سعر", "ريال": "سعر", "دراهم": "سعر", "price": "سعر", "cost": "سعر",
  "ويب": "موقع", "سايت": "موقع", "website": "موقع", "site": "موقع", "وبسايت": "موقع",
  "ستور": "متجر", "store": "متجر", "shop": "متجر",
  "ابلكيشن": "تطبيق", "app": "تطبيق", "برنامج": "تطبيق",
  "دليفري": "توصيل", "delivery": "توصيل", "يوصل": "توصيل",
  "كارت": "سله", "cart": "سله", "basket": "سله",
  "دومين": "نطاق", "domain": "نطاق",
  "هوستنق": "استضافه", "hosting": "استضافه", "سيرفر": "استضافه",
  "هكر": "اختراق", "هاكر": "اختراق", "امن": "امان", "حمايه": "امان", "security": "امان",
  "قوقل": "جوجل", "google": "جوجل", "سيو": "جوجل", "seo": "جوجل",
  "لوجو": "شعار", "logo": "شعار",
  "منيو": "قائمه", "menu": "قائمه",
  "زبائن": "عملاء", "زباين": "عملاء", "زبون": "عميل", "كستمر": "عميل",
  "اوردر": "طلب", "order": "طلب", "طلبات": "طلب",
  "واتس": "واتساب", "whatsapp": "واتساب",
  "انستا": "انستقرام", "instagram": "انستقرام",
  "تيكتوك": "تيك توك", "tiktok": "تيك توك",
  "موبايل": "جوال", "تلفون": "جوال", "هاتف": "جوال", "ايفون": "جوال", "اندرويد": "جوال", "phone": "جوال",
  "فلوسي": "دفع", "يدفع": "دفع", "payment": "دفع", "pay": "دفع", "بطاقه": "دفع", "فيزا": "دفع",
  "كاش": "استلام", "نقدي": "استلام",
  "شغل": "عمل", "تسوي": "تصمم", "تسويه": "تصميم", "تعمل": "تصمم", "تصنع": "تصمم",
  "ليش": "لماذا", "ليه": "لماذا", "علاش": "لماذا", "why": "لماذا",
  "كيف": "كيف", "شلون": "كيف", "ازاي": "كيف", "how": "كيف",
  "وش": "ما", "ايش": "ما", "شنو": "ما", "شو": "ما", "what": "ما",
  "متى": "مده", "امتى": "مده", "when": "مده",
  "يجهز": "مده", "يخلص": "مده",
  "عرض": "سعر", "خصم": "سعر", "تخفيض": "سعر",
  "فروعي": "فروع", "فرعي": "فرع", "branches": "فروع", "branch": "فرع",
  "حجوزات": "حجز", "booking": "حجز", "reserve": "حجز",
  "تقارير": "تقرير", "احصائيات": "تقرير", "مبيعات": "تقرير",
  "اعلان": "تسويق", "اعلانات": "تسويق", "marketing": "تسويق",
  "انجليزي": "لغه", "english": "لغه", "لغات": "لغه",
  "تعديلات": "تعديل", "تغيير": "تعديل", "تحديث": "تعديل", "تطوير": "تعديل",
  "مشكله": "شكوى", "عطل": "شكوى", "خربان": "شكوى",
  "ابدا": "نبدا", "نبدأ": "نبدا", "start": "نبدا",
  "عقد": "اتفاق", "فاتوره": "اتفاق",
  "اجتماع": "مكالمه", "اتصال": "مكالمه", "اكلم": "مكالمه", "call": "مكالمه",
  "وينكم": "موقعكم", "مكانكم": "موقعكم", "عنوانكم": "موقعكم",
  "دوام": "ساعات", "تفتحون": "ساعات", "تسكرون": "ساعات",
  "مين": "من", "انتو": "انتم", "انتم": "انتم",
  "فكره": "فكره", "الفكره": "فكره", "idea": "فكره",
  "ميزه": "ميزات", "مميزات": "ميزات", "مزايا": "ميزات", "features": "ميزات",
  "فرق": "فرق", "يفرق": "فرق", "مقارنه": "فرق", "احسن": "فرق", "افضل": "فرق",
  "يبيع": "بيع", "مبيعاتي": "بيع", "يربح": "بيع", "ربح": "بيع",
  "ينام": "نايم", "نايمه": "نايم", "ضعيف": "نايم",
  "قوي": "يبيع", "نشيط": "يبيع",
  "ضايع": "يضيع", "ضايعه": "يضيع", "تضيع": "يضيع",
  "انتظار": "ينتظر", "يرد": "رد", "ترد": "رد", "ردود": "رد",
  "سرعه": "سريع", "بطيء": "سريع", "بطيئ": "سريع", "يعلق": "سريع", "ثقيل": "سريع",
  "صور": "صوره", "تصوير": "صوره", "photo": "صوره",
  "محتوى": "نصوص", "كتابه": "نصوص", "وصف": "نصوص",
  "موظفين": "صلاحيات", "موظف": "صلاحيات", "كاشير": "صلاحيات",
  "الغاء": "استرجاع", "استرداد": "استرجاع", "refund": "استرجاع",
  "ضمان": "ثقه", "اثق": "ثقه", "نصب": "ثقه", "احتيال": "ثقه",
  "سابق": "اعمال", "سابقه": "اعمال", "اعمالكم": "اعمال", "شغلكم": "اعمال",
  "خريطه": "موقع", "خرائط": "موقع", "maps": "موقع",
  "كوبون": "عروض", "كوبونات": "عروض", "offers": "عروض",
  "مخزون": "منتجات", "اصناف": "منتجات", "بضاعه": "منتجات",
  "مقاس": "مقاسات", "لون": "الوان", "الوان": "الوان",
  "اضافات": "تخصيص", "خصائص": "تخصيص", "اختيارات": "تخصيص",
  "سعرات": "قائمه", "كالوري": "قائمه",
  "اشعار": "تنبيه", "اشعارات": "تنبيه", "يوصلني": "تنبيه", "يوصلك": "تنبيه",
  "رابط": "نطاق", "لينك": "نطاق", "link": "نطاق",
  "قالب": "تصميم", "ثيم": "تصميم", "شكل": "تصميم", "design": "تصميم",
  "اوكي": "تمام", "ok": "تمام", "ماشي": "تمام", "طيب": "تمام",
  "عاوز": "ابغى", "بغيت": "ابغى", "نبغى": "ابغى", "ابغي": "ابغى", "اشتي": "ابغى", "بدنا": "ابغى",
  "شلونك": "سلام", "ازيك": "سلام", "عامل": "سلام",
  "هنقرستيشن": "تطبيقات توصيل", "هنجرستيشن": "تطبيقات توصيل",
  "مرسول": "تطبيقات توصيل", "تويو": "تطبيقات توصيل", "كيتا": "تطبيقات توصيل",
  "مستعجل": "عاجل", "ضروري": "عاجل", "بسرعه": "عاجل",
  "بوتيك": "ملابس", "محمصه": "كافيه", "سوبرماركت": "بقاله", "ميني": "بقاله",
  "طاولات": "طاوله",
  "بكم": "كم سعر", "اشكد": "كم", "قد ايه": "كم", "بأد ايه": "كم", "حقه كم": "كم سعر",
  "امتا": "مده", "ايمتى": "مده", "بياخد اد ايه": "مده", "هيخلص امتى": "مده",
  "عاوز اعرف": "ابغى اعرف", "بدي اعرف": "ابغى اعرف", "اشتي اعرف": "ابغى اعرف",
  "الملكيه": "ملكيه", "ملكي": "ملكيه", "حقي": "ملكيه", "باسمي": "ملكيه",
  "الموظفين": "صلاحيات", "فريقي": "صلاحيات", "عمالي": "صلاحيات", "العمال": "صلاحيات",
  "اشعارات الطلبات": "تنبيه", "يوصلني اشعار": "تنبيه",
  "المنيو": "قائمه", "المنيوهات": "قائمه", "قائمه الطعام": "قائمه",
  "الدومين": "نطاق", "الاستضافه": "استضافه", "الهوست": "استضافه",
  "اللوقو": "شعار", "الشعار": "شعار",
  "الدفع الالكتروني": "دفع", "دفع اونلاين": "دفع", "تقسيط تابي": "دفع",
  "حجز طاوله": "حجز", "الدفغ": "دفع", "دفغ": "دفع", "السععر": "سعر", "الموقغ": "موقع", "اطور": "تطوير", "احجز طاوله": "حجز",
 "ترابيزه": "طاوله",
  "نبي": "ابغى", "جم": "كم", "هسا": "الحين", "هلا": "سلام", "دلوقتي": "الحين", "كتير": "مره", "وايد": "مره", "واجد": "مره",
  "restaurant": "مطعم", "cafe": "كافيه", "coffee": "قهوه", "bakery": "مخبز", "clothes": "ملابس", "fashion": "ازياء",
  "grocery": "بقاله", "supermarket": "بقاله", "flowers": "ورود", "florist": "ورود", "want": "ابغى", "much": "كم",
  "delivery": "توصيل", "booking": "حجز", "menu": "قائمه", "branches": "فروع",
};
const SYN_N = Object.fromEntries(Object.entries(SYN).map(([k, v]) => [norm(k), norm(v)]));
const expand = (t) => t.split(" ").map((w) => {
  if (SYN_N[w]) return SYN_N[w];
  const bare = w.replace(/^(ال|بال|لل|وبال|فبال)/, "").replace(/^[بولف](?=\S{3,})/, "");
  return SYN_N[bare] || w;
}).join(" ");

// مسافة تحرير للأخطاء الإملائية (مذكّرة: نفس الزوج لا يُحسب مرتين)
const levCache = new Map();
function lev(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 9;
  const key = a + "|" + b;
  const hit = levCache.get(key);
  if (hit !== undefined) return hit;
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  const d = dp[a.length][b.length];
  if (levCache.size > 4000) levCache.clear();
  levCache.set(key, d);
  return d;
}
const stripAl = (w) => (w.startsWith("ال") && w.length > 4 ? w.slice(2) : w);
// صور الكلمة: بدون ال/حرف جر، وبدون ضمير ملزق (مطعمنا، كافيهكم، محلي)
const tokenVariants = (w) => {
  const base = stripAl(w.replace(/^[وبفل](?=[\u0621-\u064A]{3,})/, ""));
  const out = new Set([w, base]);
  const noSuf = base.replace(/(نا|كم|هم|ها|ك|ي)$/, (m) => (base.length - m.length >= 3 ? "" : m));
  if (noSuf !== base) out.add(noSuf);
  return out;
};
const normCache = new Map();
const normKey = (k) => { let v = normCache.get(k); if (v === undefined) { v = norm(k); normCache.set(k, v); } return v; };
// درجة مطابقة كلمة مفتاحية: عبارة=4، كلمة كاملة=3، تقريب إملائي=2
// ctx: { t, variants:Set, flat:[...] } تُبنى مرة وحدة لكل رسالة
const keyMeta = new Map();
function scoreKey(ctx, key) {
  let meta = keyMeta.get(key);
  if (!meta) {
    const k = normKey(key);
    meta = { k, y: stripAl(k),
      bare: k.includes(" ") ? k.split(" ").map((w) => w.replace(/^ال/, "")).join(" ") : null };
    keyMeta.set(key, meta);
  }
  const { k, y } = meta;
  if (meta.bare) return ctx.bareT.includes(meta.bare) ? 4 : 0;
  if (ctx.variants.has(y) || ctx.variants.has(k)) return 3;
  if (y.length < 4) return 0;
  let best = 0;
  for (const x of ctx.flat) {
    if (x.length < 4 || Math.abs(x.length - y.length) > 2) continue;
    if (x.includes(y) || y.includes(x)) { best = Math.max(best, 2.5); continue; }
    if (x[0] !== y[0] && x[x.length - 1] !== y[y.length - 1]) continue;
    const d = lev(x, y);
    if (d === 1) best = Math.max(best, 2);
    else if (d === 2 && (y.length >= 7 || (y.length >= 5 && x[0] === y[0]))) best = Math.max(best, 1.5);
  }
  return best;
}
const scoreKeys = (ctx, keys) => keys.reduce((sum, k) => sum + scoreKey(ctx, k), 0);
const makeCtx = (t, tokens) => {
  const variants = new Set();
  for (const w of tokens) for (const v of tokenVariants(w)) variants.add(v);
  return { t, tokens, variants, flat: [...variants],
    bareT: t.split(" ").map((w) => w.replace(/^ال/, "")).join(" ") };
};

// ---------- الفئات الست ----------
export const CATS = [
  { id: "مطعم", keys: ["مطعم", "اكل", "شاورما", "برجر", "مندي", "وجبات", "ماكولات", "مشويات", "بيتزا", "فطور", "غداء", "عشاء", "مطبخ", "بوفيه", "كبسه", "مضغوط", "سوشي", "باستا", "ساندويتش", "فول", "تميس", "ذبائح", "ولائم", "بروستد", "فلافل", "حمص", "كباب", "مشاوي", "رز", "مندي", "شعبي", "مطاعم", "مطعمي", "بروست", "اكلات شعبيه"],
    demo: "dar-shawarma", plan: "الاحترافية",
    pitch: "عميلك جوعان الآن، ما راح ينتظر ردك على واتساب. بالموقع يشوف القائمة والسعر ويطلب بضغطة، وكل فرع مربوط وكل طلب محسوب: تعرف أي فرع يبيع وأي فرع نايم." },
  { id: "كافيه", keys: ["كافيه", "قهوه", "مقهى", "كوفي", "لاتيه", "اسبريسو", "ماتشا", "شاي", "عصير", "سموذي", "دونات", "كرواسون", "مختصه", "محمصه", "باريستا", "كابتشينو", "موكا", "فرابتشينو", "ايس لاتيه", "كوفي شوب", "مقهاي", "كوفيه", "كافيهات", "قهاوي", "قهوه مختصه"],
    demo: "cafe-rukn", plan: "الاحترافية",
    pitch: "عميلك يطلب قهوته قبل ما يوصل ويحجز ركنه، بدون طابور وبدون انتظار رد. وكل طلب محسوب على فرعه." },
  { id: "مخبز", keys: ["مخبز", "خبز", "كيك", "معجنات", "حلويات", "حلا", "تمر", "معمول", "بقلاوه", "كنافه", "فطائر", "سمبوسه", "تورته", "مناسبات", "تشيز كيك", "كب كيك", "مخبزي", "افران", "فرن", "مخبوزات", "مخابز", "كيكات"],
    demo: "lawz-bakery", plan: "الاحترافية",
    pitch: "عميلك يطلب من الفرن إلى العلبة وهو دافئ، قبل ما يخلص. طلب مسبق للمناسبات وكل طلب محسوب." },
  { id: "ملابس", keys: ["ملابس", "ازياء", "بوتيك", "عبايات", "احذيه", "شنط", "فساتين", "ثياب", "شماغ", "اكسسوارات", "اطفال", "رجالي", "نسائي", "عطور", "مجوهرات", "ساعات", "نظارات", "بوتيكي", "ازيائي", "عبايه", "ثوب", "شماغات", "فساتين سهره"],
    demo: "dar-anaqa", plan: "المتجر",
    pitch: "عميلك يشتري الطقم كامل، مو قطعة وحدة: يختار المقاس واللون ويضيف الإطلالة كاملة بضغطة." },
  { id: "بقالة", keys: ["بقاله", "سوبر", "ماركت", "مقاضي", "تموينات", "خضار", "فواكه", "لحوم", "دواجن", "اسماك", "البان", "اجبان", "مشروبات", "منظفات", "استهلاكيه", "بقالتي", "تمويناتي", "سوبرماركت", "ميني ماركت", "مقاضي البيت", "بقالات", "سوبر ماركت", "مواد غذائيه"],
    demo: "souq-alkhayr", plan: "المتجر",
    pitch: "مقاضي عميلك على الطريق: بديل إذا خلص صنف، موعد توصيل من أقرب فرع، والسعر النهائي واضح من البداية." },
  { id: "ورود", keys: ["ورود", "ورد", "زهور", "هدايا", "بوكيه", "شوكولاته", "تغليف", "زواج", "ميلاد", "وردي", "بوكيهات", "تنسيق ورد", "هديتي", "ورد طبيعي", "باقه ورد", "محل ورد"],
    demo: "ward-wa-hadaya", plan: "المتجر",
    pitch: "باقة تُنسّق قدامه، بطاقة إهداء باسمه، وتوصل اليوم. هدية ما تنتظر رد واتساب." },
];
export const NEEDS = [
  { id: "طلبات أونلاين", keys: ["طلب", "طلبات اونلاين", "اوردر", "اطلب اونلاين"] },
  { id: "توصيل واستلام", keys: ["توصيل", "استلام", "يوصل", "درايف", "توصيل سريع", "استلام من الفرع", "يوصل اليوم"] },
  { id: "حجز", keys: ["حجز", "طاوله", "موعد", "احجز", "حجز طاولات", "احجز طاوله", "حجز موعد"] },
  { id: "منيو/قائمة", keys: ["منيو", "قائمه", "اسعار الاصناف", "عرض الاصناف"] },
  { id: "متجر وسلة شراء", keys: ["متجر", "سله", "بيع اونلاين", "شراء", "منتجات"] },
  { id: "حضور ومعرض أعمال", keys: ["حضور", "معرض", "تعريفي", "صفحه تعريفيه"] },
];
export const PLANS = {
  "الانطلاقة": "صفحة رئيسية غنية، معرض أعمال أو قائمة خدمات، نموذج طلب يصلك مباشرة، ربط واتساب وإنستغرام، وتصميم متجاوب مع الجوال.",
  "الاحترافية": "كل مزايا الانطلاقة، وكل فرع مربوط وكل طلب محسوب، طلبات كل فرع وحالاتها ظاهرة لك، وحجز أو طلب أونلاين.",
  "المتجر": "كل مزايا الاحترافية، منتجات وسلة شراء وفلاتر، إدارة منتجات وأسعار، عروض وكوبونات، وتقارير طلبات ومبيعات.",
};
export const DISTRICTS = { "النرجس":"الرياض","الياسمين":"الرياض","ظهرة لبن":"الرياض","لبن":"الرياض","الملز":"الرياض","الشفا":"الرياض","الروضة":"الرياض","النسيم":"الرياض","العليا":"الرياض","حطين":"الرياض","الملقا":"الرياض","قرطبة":"الرياض","الصفا":"جدة","السلامة":"جدة","الرويس":"جدة","ابحر":"جدة","الحمدانية":"جدة","العزيزية":"الدمام","الشاطئ":"الدمام","العارض":"الرياض","النفل":"الرياض","المروج":"الرياض","التعاون":"الرياض","الازدهار":"الرياض","غرناطة":"الرياض","الرمال":"الرياض","طويق":"الرياض","نمار":"الرياض","المحمدية":"جدة","البساتين":"جدة","النعيم":"جدة","الزهراء":"جدة","الفيحاء":"جدة" };
export const CITIES = ["الرياض", "جدة", "مكة", "المدينة", "الدمام", "الخبر", "الظهران", "الطائف", "تبوك", "ابها", "خميس مشيط", "جازان", "نجران", "حائل", "القصيم", "بريدة", "عنيزة", "الاحساء", "الهفوف", "ينبع", "الجبيل", "حفر الباطن", "صنعاء", "عدن", "تعز", "الحديدة", "اب", "المكلا", "دبي", "ابوظبي", "الشارقة", "الدوحة", "الكويت", "المنامة", "مسقط", "القاهرة", "عمان", "العلا", "الخرج", "المجمعة", "الدوادمي", "بيشة", "محايل", "صبيا", "شرورة", "رفحاء", "عرعر", "سكاكا", "القريات", "الوجه", "ضباء", "املج", "الليث", "القنفذة", "النماص", "المخواة", "شقراء", "الزلفي", "الرس", "البكيرية", "الافلاج", "وادي الدواسر", "القويعية", "حوطة بني تميم", "رابغ", "خيبر", "تيماء"];
const NUMWORDS = { "واحد": 1, "وحده": 1, "واحدة": 1, "اثنين": 2, "اثنان": 2, "تنين": 2, "فرعين": 2, "محلين": 2, "ثلاثه": 3, "ثلاث": 3, "تلاته": 3, "اربعه": 4, "اربع": 4, "خمسه": 5, "خمس": 5, "سته": 6, "ست": 6, "سبعه": 7, "سبع": 7, "ثمانيه": 8, "ثمان": 8, "تسعه": 9, "تسع": 9, "عشره": 10, "عشر": 10, "عشرين": 20, "one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "six": 6, "seven": 7, "eight": 8, "nine": 9, "ten": 10 };

const CITIES_N = CITIES.map((c) => norm(c));
const DISTRICTS_N = Object.entries(DISTRICTS).map(([d, c]) => [d, norm(d), c]);
// كلمات فئة ضعيفة: وحدها بسؤال عام ما تسجّل نشاط الزبون (باقات/هدايا/أطفال...)
const WEAK_CAT = new Set(["هدايا", "شوكولاته", "تغليف", "زواج", "ميلاد", "اطفال", "رجالي", "نسائي", "عطور", "مجوهرات",
  "ساعات", "نظارات", "اكسسوارات", "تمر", "مناسبات", "فطور", "غداء", "عشاء", "رز", "شعبي", "شاي", "عصير", "دونات",
  "كرواسون", "خضار", "فواكه", "مشروبات", "حلويات", "حلا", "فرن", "سوبر", "ماركت"].map(norm));

export function brain(raw, ctx = {}) {
  const t0 = norm(raw);
  const t = expand(t0);
  const tokens = t.split(" ").filter(Boolean);
  const next = { step: "cat", ...ctx, counts: { ...(ctx.counts || {}) }, topics: [...(ctx.topics || [])], questions: [...(ctx.questions || [])], matchText: ((ctx.matchText || "") + " " + String(raw || "")).slice(-700) };
  const pick = (key, arr) => { const i = next.counts[key] || 0; next.counts[key] = i + 1; return arr[i % arr.length]; };
  const topic = (x) => { if (!next.topics.includes(x)) next.topics.push(x); };
  const catObj = () => CATS.find((c) => c.id === next.cat);

  // ---- استخراج معلومات من أي رسالة (ذاكرة + تصحيح + نفي) ----
  const prev = { cat: ctx.cat, branches: ctx.branches, city: ctx.city, need: ctx.need };
  const mctx = makeCtx(t, tokens);
  const qMark = /[؟?]/.test(String(raw || ""));
  const questionish = qMark || tokens.some((w) => ["كم", "ما", "كيف", "هل", "فيه", "عندكم", "لماذا", "متى"].includes(w));
  const possessive = /(^| )(عندي|نشاطي|محلي|مطعمي|كافيهي|مخبزي|بقالتي|محل|صاحب|صاحبه)( |$)/.test(" " + t + " ")
    || tokens.some((w) => /(ي|نا)$/.test(w) && CATS.some((c) => c.keys.some((k) => normKey(k) === w.replace(/(ي|نا)$/, ""))));
  // النفي: «مو مطعم، كافيه» / «ما أبغى حجز» — الكلمة المنفية ما تنحسب
  const NEG = new Set(["ما", "مو", "مب", "مش", "بدون", "لا", "ليس", "ماني", "موب"]);
  const negated = new Set();
  tokens.forEach((w, i) => {
    if (!NEG.has(w)) return;
    for (let j = i + 1; j <= Math.min(i + 3, tokens.length - 1); j++) {
      if (["ابغي", "ابي", "عندي", "هو", "هي"].includes(tokens[j])) continue;
      for (const v of tokenVariants(tokens[j])) negated.add(v);
      break;
    }
  });
  const isNegatedKey = (k) => { const n = normKey(k); return negated.has(n) || negated.has(stripAl(n)); };
  // اسم الفئة الصريح يغلب أي تقريب إملائي؛ والضعيفة وحدها بسؤال ما تسجّل نشاطًا
  let bestCat = null, bestCatScore = 0;
  for (const c of CATS) {
    let sc = 0, strong = false;
    for (const k of c.keys) {
      if (isNegatedKey(k)) continue;
      const ks = scoreKey(mctx, k);
      if (!ks) continue;
      sc += ks;
      if (!WEAK_CAT.has(normKey(k))) strong = true;
      if (mctx.variants.has(normKey(k))) sc += 6;
    }
    if (tokens.some((w) => [normKey(c.id), normKey(c.id) + "ي", "ال" + normKey(c.id)].includes(w)) && !isNegatedKey(c.id)) { sc += 6; strong = true; }
    if (!strong && questionish && !possessive && ctx.step !== "cat") sc = 0;
    if (sc > bestCatScore) { bestCatScore = sc; bestCat = c; }
  }
  const catMentioned = bestCatScore >= 2.5 ? bestCat : null;
  if (catMentioned) next.cat = catMentioned.id;
  // الفروع: أرقام عربية/إنجليزية، كلمات أعداد، ملزقة (بفرعين)، نفي، كثرة
  const branchCtx = /فرع|فروع|محلين|محلات|branches/.test(t) || ctx.step === "branches";
  if (/ما عندي فروع|بدون فروع|فرع واحد بس|محل واحد بس|نشاط واحد/.test(t)) next.branches = "1";
  else if (branchCtx) {
    const dm = t.match(/(\d+)\s*(?:فرع|فروع|محل|محلات)?/);
    if (dm && (ctx.step === "branches" || /فرع|فروع|محل/.test(t))) next.branches = String(Math.max(1, Math.min(999, parseInt(dm[1], 10) || 1)));
    else {
      for (const w of tokens) {
        const bare = w.replace(/^(ب|و|في|عندي)/, "").replace(/(نن|ن)$/, (m) => (w.length > 5 ? "" : m));
        if (NUMWORDS[w] || NUMWORDS[bare]) { next.branches = String(NUMWORDS[w] || NUMWORDS[bare]); break; }
        if (/فرعين/.test(w)) { next.branches = "2"; break; }
        if (/محلين/.test(w)) { next.branches = "2"; break; }
      }
    }
    if (/فروع كثي|اكثر من|عده فروع|عدة فروع/.test(t) && !/\d/.test(t)) next.branches = "3+";
  }
  // المدينة/الحي: لا نلتقط مدينة بسؤال عن موقع تكوين؛ ومع نشاط مذكور تُقبل مباشرة
  const cityCtx = ctx.step === "city" || /(^| )(في|من|ب|مدينتي|نشاطي|محلي|ساكن|مقيم|موقعي|فرعي|فروعي|حي)( |$)/.test(" " + t + " ")
    || tokens.some((w) => CITIES_N.some((n) => w === "ب" + n || w === "في" + n))
    || (!!catMentioned && !questionish);
  let cityFound = null, districtFound = null;
  for (const [d, nd, c] of DISTRICTS_N) if (t.includes(nd)) { districtFound = d; cityFound = c; break; }
  if (!cityFound) {
    const ci = CITIES_N.findIndex((n) => n.includes(" ") ? t.includes(n) : tokens.some((w) => w === n || w === "ب" + n || w === "في" + n));
    cityFound = ci >= 0 ? CITIES[ci] : null;
  }
  const cityChange = /(غير|عدل|بدل|صارت|اصبحت).{0,14}(مدينه|المدينه)/.test(t) || /المدينه (صارت|هي)/.test(t);
  if (cityFound && (cityCtx || cityChange)) { next.city = cityFound; if (districtFound) next.district = districtFound; }
  const حيM = String(raw).match(/حي\s+([^\s،.؟?]+(?:\s+[^\s،.؟?]+)?)/);
  if (حيM && !next.district) next.district = حيM[1].replace(/\s+(في|بالرياض|بجدة).*$/, "").trim();
  // الاسم
  const nameM = String(raw).match(/(?:اسمي|معاك|معك)\s+([^\s،.؟?]+)/) || String(raw).match(/(?:أنا|انا)\s+([^\s،.؟?]+)\s+(?:صاحب|صاحبة|عندي)/);
  if (nameM && nameM[1].length > 1 && nameM[1].length < 20 && !/^(صاحب|عندي|من|في)$/.test(nameM[1])) next.name = nameM[1];
  // اسم النشاط إن ذكره: «اسمه كذا» / «نشاطي اسمه كذا»
  const bizM = String(raw).match(/(?:نشاطي اسمه|محلي اسمه|اسمه|اسمها)\s+([^\s،.؟?]+(?:\s+[^\s،.؟?]+)?)/);
  if (bizM && bizM[1].length > 1 && bizM[1].length < 30 && !/^(وش|كم|كيف|فيه)$/.test(bizM[1])) next.bizName = bizM[1].trim();
  // الحاجات: متعددة من جملة واحدة، والمنفية تُستبعد وتُحذف من المحفوظة
  const needHit = (n) => n.keys.some((k) => !isNegatedKey(k) && scoreKey(mctx, k) >= 3);
  const needsFound = NEEDS.filter(needHit).map((n) => n.id);
  const needsNegated = NEEDS.filter((n) => n.keys.some((k) => isNegatedKey(k) && scoreKey(mctx, k) >= 3)).map((n) => n.id);
  const needCtx = ctx.step === "need" || /ابغي|احتاج|اهم|اولويه|اولويتي/.test(t)
    || (!!catMentioned && !questionish) || (needsFound.length >= 2 && !qMark);
  if (needsNegated.length && next.needs?.length) {
    next.needs = next.needs.filter((x) => !needsNegated.includes(x));
    next.need = next.needs.join(" + ") || undefined;
  }
  if (needsFound.length && needCtx) {
    const base = ctx.step === "need" || /عدل|غير/.test(t) ? [] : (next.needs || []);
    const merged = [...new Set([...base, ...needsFound])].filter((x) => !needsNegated.includes(x));
    next.needs = merged; next.need = merged.join(" + ");
  }
  // الحضور الحالي + الاستعجال + الاعتراض
  if (/عندي موقع|موقعي موجود|عندي متجر الكتروني/.test(t)) next.hasSite = true;
  if (/انستقرام/.test(t) && /عندي|حسابي|صفحتي/.test(t) && !negated.has("انستقرام")) next.hasInsta = true;
  if (/تطبيقات توصيل|هنقر|مرسول|على جاهز|في جاهز/.test(t)) next.hasDeliveryApps = true;
  if (/عاجل|ضروري|هالاسبوع|هذا الاسبوع|باسرع/.test(t)) next.urgent = true;
  if (/غالي|مكلف/.test(t)) next.objection = "السعر";
  else if (/واتساب يكفي/.test(t)) next.objection = "واتساب يكفي";
  else if (/افكر|بفكر|اشاور|استخير/.test(t)) next.objection = "يفكّر";
  else if (/عندي موقع/.test(t)) next.objection = "عنده موقع";
  if (next.cat !== ctx.cat || next.branches !== ctx.branches || next.need !== ctx.need || next.city !== ctx.city) next.counts.resume = 0;
  // تصحيحات صريحة تُذكر بالرد
  const corrections = [];
  if (prev.cat && next.cat && prev.cat !== next.cat) corrections.push(`النشاط صار ${next.cat}`);
  if (prev.branches && next.branches && prev.branches !== next.branches) corrections.push(`الفروع صارت ${next.branches}`);
  if (prev.city && next.city && prev.city !== next.city) corrections.push(`المدينة صارت ${next.city}`);
  const correctionLead = corrections.length ? `تمام، عدّلتها: ${corrections.join("، ")} 👑\n\n` : "";
  const branchFragN = (b) => { const n = parseInt(b, 10); return b === "3+" || !n || n > 20 ? "many" : String(n); };
  const needList = () => (next.needs?.length ? next.needs : next.need ? next.need.split(" + ") : []);
  // سبب اختيار النموذج منطوقًا كاملًا بمقاطع (كلمات الزبون نفسها لا تُنطق ملخبطة)
  const reasonSeq = (m) => {
    const seq = [frag.choose(m.top.slug)];
    const why = m.top.why || [];
    if (why.some((w) => w.includes("مثل نشاطك"))) seq.push(frag.because(CATS.findIndex((c) => c.id === m.top.category)));
    if (why.some((w) => w.includes("مثل ما طلبت"))) seq.push(frag.hitwords);
    for (const n of needList()) if (why.some((w) => w.includes(n))) seq.push(frag.fits(NEEDS.findIndex((x) => x.id === n)));
    if (why.some((w) => w.includes("فروع مربوطة"))) seq.push(frag.branchesBuilt);
    if (seq.length === 1) seq.push(frag.style(m.top.slug));
    return seq;
  };

  const summaryText = () => [
    `السلام عليكم، أنا ${next.name ? next.name + "، " : ""}عميل من موقع تكوين وخلّصت المحادثة مع المساعد الذكي 👑`,
    next.cat && `• نوع النشاط: ${next.cat}`,
    next.branches && `• عدد الفروع: ${next.branches}`,
    next.city && `• المدينة: ${next.city}`,
    next.need && `• أهم شي أحتاجه: ${next.need}`,
    next.district && `• الحي: ${next.district}`,
    next.bizName && `• اسم النشاط: ${next.bizName}`,
    (next.hasSite || next.hasInsta || next.hasDeliveryApps) && `• عنده حاليًا: ${[next.hasSite && "موقع", next.hasInsta && "إنستغرام", next.hasDeliveryApps && "تطبيقات توصيل"].filter(Boolean).join("، ")}`,
    next.urgent && "• مستعجل على التنفيذ",
    next.objection && `• ملاحظته: ${next.objection}`,
    next.plan && `• الباقة المقترحة لي: ${next.plan}`,
    next.matchedDemo && `• أقرب نموذج لطلبي: ${next.matchedDemo} — أبغى مثله`,
    next.topics.length && `• سألت المساعد عن: ${next.topics.join("، ")}`,
    next.questions.length && `• أسئلة ما جاوبها المساعد: ${next.questions.join(" | ")}`,
    "أبغى عرض سعر تقريبي ومدة تقريبية حسب مشروعي.",
  ].filter(Boolean).join("\n");
  const finalAction = () => ({ label: "أرسل الملخص لتكوين واتساب", href: waLink(summaryText()), final: true });
  const done = () => next.step === "done";
  const withFinal = (a = []) => (done() ? [...a, finalAction()] : a);
  const correctionSeq = () => {
    if (!corrections.length) return [];
    const seq = [frag.corrected];
    if (prev.cat && next.cat && prev.cat !== next.cat) seq.push(frag.corrCat(CATS.findIndex((c) => c.id === next.cat)));
    if (prev.branches && next.branches && prev.branches !== next.branches) seq.push(frag.corrBranches(branchFragN(next.branches)));
    if (prev.city && next.city && prev.city !== next.city) seq.push(frag.corrCity(CITIES.indexOf(next.city)));
    return seq;
  };
  const R = (text, extra = {}) => {
    let voiceSeq = extra.voiceSeq;
    if (!voiceSeq) {
      const rest = correctionLead && text.startsWith(correctionLead) ? text.slice(correctionLead.length) : text;
      const base = seqForText(rest);
      voiceSeq = base ? [...(rest !== text ? correctionSeq() : []), ...base] : null;
    }
    return { text, voice: extra.voice, ...extra, voiceSeq, ctx: { ...next, ...(extra.ctx || {}) } };
  };
  const demoAction = () => next.matchedSlug ? [{ label: `جرّب «${next.matchedDemo}»`, to: demoRoute(next.matchedSlug) }] : catObj() ? [{ label: `جرّب نموذج ${next.cat}`, to: demoRoute(catObj().demo) }] : [{ label: "تصفح النماذج", to: "/#gallery" }];

  // ---- خطوات التأهيل ----
  const askBranches = () => {
    const ci = CATS.findIndex((c) => c.id === next.cat);
    const v = pick("branches", [
      { text: `تمام${next.name ? " " + next.name : ""}، ${next.cat} 👑 كم فرع عندك؟`, voiceSeq: [frag.askb1(ci)] },
      { text: `اختيار موفق. ${next.cat} وكل فرع مربوط وكل طلب محسوب. كم فرع عندك الحين؟`, voiceSeq: [frag.askb2(ci)] },
      { text: `حلو. عشان أضبط لك الاقتراح: كم فرع لنشاطك؟` },
    ]);
    return R(v.text, { voiceSeq: v.voiceSeq, chips: ["فرع واحد", "فرعين", "3 فروع أو أكثر"], quick: { type: "branches", options: ["فرع واحد", "فرعين", "3 فروع", "أكثر من 3"] }, voice: "ask-branches", ctx: { step: "branches" } });
  };
  const askNeed = () => R(pick("need", [
    "وش أهم شي تحتاجه بالموقع؟",
    "تمام. وش أولويتك: طلبات، حجز، متجر وسلة، ولا حضور يعرض شغلك؟",
    "وصلت. وش الشي اللي لو ضبطناه بيفرق معك أكثر؟",
  ]), { chips: NEEDS.map((n) => n.id), quick: { type: "need", multi: true, options: NEEDS.map((n) => n.id) }, voice: "ask-need", ctx: { step: "need" } });
  const askCity = () => R(pick("city", [
    "آخر سؤال: وش مدينتك؟",
    "قربنا نخلص 👑 نشاطك بأي مدينة؟",
    "تمام، وين موقع نشاطك؟ اكتب المدينة أو اختر:",
  ]), { chips: ["الرياض", "جدة", "الدمام", "مدينة ثانية", "تخطي المدينة"], quick: { type: "city", options: ["الرياض", "جدة", "الدمام", "مكة", "المدينة", "صنعاء", "تخطي"] }, voice: "ask-city", ctx: { step: "city" } });
  const askCat = (lead, voice = "ask-cat") => R(lead, { voice, chips: CATS.map((c) => c.id), quick: { type: "cat", options: CATS.map((c) => c.id) }, ctx: { step: done() ? "done" : "cat" } });
  const recommend = () => {
    const c = catObj() || CATS[0];
    next.plan = (next.needs || []).includes("متجر وسلة شراء") ? "المتجر"
      : (next.needs || []).length === 1 && next.needs[0] === "حضور ومعرض أعمال" && (!next.branches || next.branches === "1") ? "الانطلاقة" : c.plan;
    next.step = "done";
    const understood = `فهمت عليك${next.name ? " " + next.name : ""}: ${next.bizName ? `«${next.bizName}» ` : ""}${c.id}${next.city ? ` في ${next.city}${next.district ? "، حي " + next.district : ""}` : ""}${next.branches ? `، ${next.branches === "1" ? "فرع واحد" : next.branches + " فروع"}` : ""}، وتبغى ${next.need || "موقعًا يبيع عنك"}${next.urgent ? " وبسرعة" : ""}.`;
    const m = matchDemos(next);
    next.matchedDemo = m.top.name; next.matchedSlug = m.top.slug;
    const needs = needList();
    const voiceSeq = [
      ...correctionSeq(), frag.understood, frag.act(CATS.indexOf(c)),
      ...(next.city ? [CITIES.includes(next.city) ? frag.city(CITIES.indexOf(next.city)) : frag.cityGeneric] : []),
      ...(next.district && DISTRICTS[next.district] ? [frag.district(Object.keys(DISTRICTS).indexOf(next.district))] : []),
      ...(next.branches ? [frag.branches(branchFragN(next.branches))] : []),
      ...(needs.length ? needs.map((n, i) => (i === 0 ? frag.need : frag.needMore)(NEEDS.findIndex((x) => x.id === n))) : [frag.needGeneric]),
      ...(next.urgent ? [frag.urgent] : []),
      "f-label-model", ...reasonSeq(m),
      frag.plan(Object.keys(PLANS).indexOf(next.plan)),
      "f-slogan",
      ...(seqForText("جرّب النموذج تحت وشوف صورة معاينة باسمك ومدينتك وفروعك 👇 واضغط «أبغى مثله» وبيوصل ملخصك لصاحب تكوين واتساب.") || []),
    ];
    return R(`${correctionLead}${understood} ${m.top.reason} الأنسب لك تقريبًا باقة «${next.plan}»، وكل فرع مربوط وكل طلب محسوب. جرّب النموذج تحت وشوف صورة معاينة باسمك ومدينتك وفروعك 👇 واضغط «أبغى مثله» وبيوصل ملخصك لصاحب تكوين واتساب.`,
      { voiceSeq, actions: [finalAction()], chips: ["غيّر شكل الصورة", "كم السعر تقريبًا؟", "كيف الدفع؟", "عدّل معلومة"],
        voice: "recommend", card: { kind: "match-preview", cat: c.id, plan: next.plan, match: m, waHref: waLink(summaryText()) }, stage: "celebrate" });
  };
  // إكمال الخطوة التالية حسب ما نعرفه
  const advance = () => {
    if (!next.cat) return askCat(pick("askcat", [
      "وش نوع نشاطك؟ مطعم، كافيه، مخبز، ملابس، بقالة، ولا ورود؟",
      "عشان أدلّك صح: وش نشاطك؟",
      "قل لي نشاطك وأرشّح لك النموذج والباقة المناسبة تقريبًا.",
    ]));
    if (!next.branches) return askBranches();
    if (!next.need) return askNeed();
    if (!next.city && !next.citySkipped) return askCity();
    return recommend();
  };

  // رد وسط أنيق: جملتان من الإجابة + سؤال تأهيل واحد عند الحاجة = ثلاث غالبًا
  const medium = (txt, max = 2) => {
    const parts = String(txt).split(/(?<=[.؟!])\s+|\n+/).map((x) => x.trim()).filter(Boolean);
    return parts.slice(0, max).join(" ");
  };
  // تقصير واعٍ بالصوت: إن نقص تسجيل جملة، نرجع لأقصر صيغة مسجلة بدل فقد الصوت
  const voiceSafe = (txt, max) => {
    for (let n = max; n >= 1; n--) { const m = medium(txt, n); if (seqForText(m)) return m; }
    return medium(txt, 1);
  };
  const resume = () => {
    if (done()) return "";
    if ((next.counts.resume || 0) >= 2) return "";
    next.counts.resume = (next.counts.resume || 0) + 1;
    if (!next.cat) return "\n\nوش نوع نشاطك؟";
    if (!next.branches) return `\n\nوبالمناسبة، كم فرع عندك${next.cat ? " بـ" + next.cat : ""}؟`;
    if (!next.need) return "\n\nوش أهم شي تحتاجه بالموقع؟";
    if (!next.city && !next.citySkipped) return "\n\nوش مدينتك؟";
    return "";
  };
  const resumeChips = () => done() ? ["أرسل الملخص", "كم السعر تقريبًا؟"]
    : !next.cat ? CATS.map((c) => c.id)
    : !next.branches ? ["فرع واحد", "فرعين", "3 فروع أو أكثر"]
    : !next.need ? NEEDS.map((n) => n.id)
    : ["الرياض", "جدة", "مدينة ثانية"];

  // ---- قاعدة المعرفة: كل ما حول تكوين وفكرته ----
  // كل نية: مفاتيح، ردود متعددة الصيغ، أزرار متابعة ذكية
  const KB = [
    { id: "idea", label: "فكرة تكوين", keys: ["فكره تكوين", "وش فكره", "فكره", "ما تكوين", "عن تكوين", "وش تسوون", "ما تسوون", "خدماتكم", "خدمات", "تقدمون", "شغلكم", "عملكم", "تصميم مواقع", "وظائف", "توظيف", "صفحه وظائف"],
      replies: () => [pick("idea", [
        "فكرة تكوين بسيطة وتضرب 👑 مو بس موقع شكله حلو، موقع يبيع عنك: عميلك يتصفح ويطلب بضغطة بدون ما ينتظر ردك، وكل فرع مربوط وكل طلب محسوب، تعرف أي فرع يبيع وأي فرع نايم. تخصصنا ست فئات: مطعم، كافيه، مخبز، ملابس، بقالة، ورود، وكل فئة لها نموذج حي تجرّبه بنفسك كعميل.",
        "تكوين يصمم مواقع ومتاجر لست فئات: مطعم، كافيه، مخبز، ملابس، بقالة، ورود. الفرق مو الشكل بس: طلب عميلك ما يضيع بين رسائل واتساب، وكل فرع له حسابه. جرّب نموذج نشاطك واحكم بنفسك.",
        "نبني لك موقعًا كمتجر حقيقي: قائمة أو منتجات بالصور والأسعار، سلة وطلب وحجز وتتبع، وفروع مربوطة وكل طلب محسوب على فرعه. هذا قلب الفكرة.",
      ])], chips: ["جرّب نموذج نشاطي", "كم السعر تقريبًا؟", "وش يميزكم؟"] },
    { id: "branches-idea", label: "حجة الفروع", keys: ["كل فرع مربوط", "فرع نايم", "فرع يبيع", "حساب الفروع", "طلب محسوب", "لماذا فروع", "فايده الفروع", "فائده الفروع"],
      replies: () => [pick("bidea", [
        "هذي حجتنا اللي تضرب 👑 طلبات واتساب تختلط: ما تدري أي فرع جاه الطلب، ولا كم طلب راح لكل فرع، ولا أي فرع نايم يحتاج دفع. بموقع تكوين كل فرع مربوط وكل طلب محسوب عليه، فتشوف بعينك: هذا الفرع يبيع، وهذا نايم. قرارك يصير برقم، مو بإحساس.",
        "لأن صاحب الفروع يخسر وهو ما يدري: طلبات تضيع بالرسائل، وفرع ضعيف مختفي ورا فرع قوي. عندنا كل طلب ينحسب على فرعه، فتعرف وين تكبّر ووين تصلّح.",
        "مو بس الطلب يوصل واتساب. الطلب يوصل محسوبًا على فرعه، بوقته وحالته. كذا تعرف أي فرع يبيع وأي فرع نايم، وتدير شغلك بعيون مفتوحة.",
      ])], chips: ["عندي فروع", "جرّب نموذج نشاطي", "كم السعر تقريبًا؟"] },
    { id: "why-site", label: "لماذا موقع؟", keys: ["لماذا موقع", "فايده الموقع", "فائده الموقع", "احسن من واتساب", "فرق واتساب", "واتساب يكفي", "طلبات واتساب"],
      replies: () => [pick("whysite", [
        "واتساب يستقبل الطلب، بس عميلك ينتظر ردك، ويسأل عن السعر، ويتردد، ويمكن يروح لمنافسك. بالموقع يشوف السعر ويطلب بضغطة حتى وأنت نايم، وطلب كل فرع محسوب عندك. واتساب يبقى للتواصل، والموقع للبيع.",
        "الفرق: بالواتساب أنت تبيع يدويًا كل مرة، وبالموقع الموقع يبيع عنك كل مرة. وكل طلب محسوب على فرعه بدل ما يضيع بين المحادثات.",
      ])], chips: ["وش نشاطي؟ أبدأ", "جرّب نموذج نشاطي"] },
    { id: "price", label: "السعر", keys: ["سعر", "كم", "غالي", "مكلف", "رخيص", "دفعات", "اقساط", "تقسيط", "اسعاركم", "وش الاسعار", "كم يكلف", "يكلف", "اسعار", "بكم الموقع", "كم تكلفه", "سنوي", "صيانه سنويه", "تجديد سنوي", "خصم", "عرض خاص"],
      replies: () => [pick("price", [
        "السعر تقريبًا حسب نشاطك وعدد فروعك وحجم موقعك، ما نعطي رقمًا محددًا يضلّلك. عندنا 3 باقات: الانطلاقة، الاحترافية، والمتجر. كمّل معي أسئلة بسيطة وملخصك يوصل لصاحب تكوين ويرجع لك بعرض سعر واضح بدون التزام.",
        "تقريبًا يختلف من مشروع لمشروع: فرع واحد غير فروع كثيرة، ومتجر غير صفحة تعريفية. جاوبني عن نشاطك وفروعك وأجهّز ملخصك لعرض سعر يناسبك.",
        "ما فيه سعر واحد للكل، والغالي فعلًا هو عميل يروح لمنافسك كل يوم. الأنسب تقريبًا نحدده من نشاطك وحاجتك، والسعر النهائي يوصلك بعرض واضح.",
      ])], chips: ["وش الباقات؟", "أبغى أبدأ"] },
    { id: "duration", label: "المدة", keys: ["مده", "كم يوم", "كم اسبوع", "مستعجل", "بسرعه", "تنفيذ", "كم ياخذ", "كم تاخذ", "ياخذ وقت", "متى يجهز", "متى يخلص", "وقت التنفيذ", "كم الوقت"],
      replies: () => [pick("duration", [
        "المدة تقريبًا حسب حجم موقعك وعدد فروعك ومنتجاتك، ما نعدك برقم محدد قبل ما نشوف مشروعك. ملخصك يوصل لصاحب تكوين ويرجع لك بالمدة والسعر تقريبًا معًا.",
        "تقريبًا تختلف: موقع تعريفي غير متجر بمنتجات كثيرة وفروع. كمّل الأسئلة وبيوصلك تقدير يناسب مشروعك فعلًا.",
        "ما نرمي مدة عشوائية. بعد ملخصك يجيك تقدير تقريبي واضح للمدة والسعر حسب حجم شغلك.",
      ])], chips: ["أبغى أبدأ", "كم السعر تقريبًا؟"] },
    { id: "plans", label: "الباقات", keys: ["باقه", "باقات", "انطلاقه", "احترافيه", "انواع الباقات", "خطط"],
      replies: () => [pick("plans", [
        "ثلاث باقات: الانطلاقة للحضور وعرض الشغل، الاحترافية للفروع والطلبات والحجز، والمتجر للبيع والسلة والمنتجات. الأنسب لك تقريبًا يعتمد على نشاطك وفروعك.",
      ])], chips: ["أي باقة تناسبني؟", "كم السعر تقريبًا؟"] },
    { id: "demos", label: "النماذج", keys: ["نموذج", "نماذج", "مثال", "امثله", "اجرب", "تجربه", "عينه", "ديمو", "demo", "مجاني", "تجربه مجانيه", "اشوف شغلكم"],
      replies: () => [pick("demos", [
        `عندنا ${visibleDemos.length} نماذج حية في 6 فئات: مطعم، كافيه، مخبز، ملابس، بقالة، ورود. كل نموذج متجر كامل بصفحته الخاصة: تصفح، سلة، أقرب فرع، توصيل أو استلام، وتتبع طلب. جرّبه كأنك عميل حقيقي.`,
        "النماذج حية وتشتغل كمتاجر حقيقية، مو صور ولا فيديو. ادخل واطلب وجرّب السلة والتتبع بنفسك، هذا أقوى دليل على شغلنا.",
        `${visibleDemos.length} نماذج، ست فئات، وكل نموذج بهوية متجره نفسه. وش نشاطك وأفتح لك نموذجه؟`,
      ])], chips: CATS.map((c) => c.id), actions: [{ label: "تصفح كل النماذج", to: "/#gallery" }] },
    { id: "payment", label: "الدفع", keys: ["دفع", "ادفع", "يدفعون", "اسدد", "سداد", "طرق الدفع", "كيف ادفع", "مدى", "ابل باي", "apple pay", "تحويل", "بوابه دفع", "سجل تجاري", "حساب بنكي", "ايصال", "استلام", "دفع عند الاستلام", "تابي", "تمارا", "كاش", "ضريبيه", "عمله", "عملات", "محفظه", "اس تي سي"],
      replies: () => [pick("pay", [
        "الدفع ينضبط على مرحلتين: بالبداية تحويل بنكي أو STC Pay ويرسل عميلك الإيصال واتساب وتأكد بنفسك، وهذا مجاني. وإذا تبغى دفعًا تلقائيًا بالبطاقة ومدى وApple Pay، نربط بوابة دفع، وهي غالبًا تحتاج سجلًا تجاريًا وحسابًا بنكيًا باسم النشاط، والفلوس توصلك لحسابك مع إشعار بكل طلب. ما تحط بطاقتك بالموقع أبدًا.",
        "عميلك يقدر يدفع عند الاستلام، أو تحويل وإيصال واتساب بالبداية بدون رسوم. والدفع التلقائي بالبطاقة يجي مع بوابة دفع بعد السجل التجاري، ويوصلك تأكيد كل عملية وطلبها.",
        "طرق الدفع حسب جاهزيتك: تحويل يدوي مجاني الحين، وبوابة دفع تلقائية لاحقًا بسجل تجاري. التفاصيل تنضبط معك عند الطلب وتوصل مع ملخصك.",
      ])], chips: ["وش السجل التجاري؟", "كم السعر تقريبًا؟"] },
    { id: "cr", label: "السجل التجاري", keys: ["سجل تجاري", "ترخيص", "رخصه", "وزاره التجاره", "مركز الاعمال"],
      replies: () => [pick("cr", [
        "السجل التجاري ورقة رسمية من وزارة التجارة تثبت إن نشاطك مسجل، وتحتاجه غالبًا لبوابة الدفع والحساب البنكي باسم النشاط. يطلع إلكترونيًا عبر المركز السعودي للأعمال بدخول نفاذ، ورسومه الرسمية تقريبية حسب نوعه. موقعك نفسه يقدر يبدأ بدونه، والدفع اليدوي يشتغل من أول يوم.",
        "هو تسجيل نشاطك رسميًا، ويفيدك بالدفع التلقائي والثقة. إصداره إلكتروني بنفاذ، ومو شرط لبدء موقعك.",
      ])], chips: ["كيف الدفع؟", "أبغى أبدأ"] },
    { id: "domain", label: "الدومين والاستضافة", keys: ["نطاق", "استضافه", "رابط خاص", "اسم موقعي", "تجديد", "ايميل", "بريد رسمي", "عندي نطاق", "نقل النطاق", "بريد الكتروني"],
      replies: () => [pick("domain", [
        "موقعك يبدأ برابط جاهز بدون تكلفة إضافية، وإذا تبغى نطاقًا خاصًا باسم نشاطك نركّبه لك، وسعره تقريبًا رسوم سنوية بسيطة تنحسب بعرضك من البداية، بدون مفاجآت. الاستضافة والتشغيل مضبوطة عندنا.",
        "النطاق الخاص اختياري: تبدأ بالرابط الجاهز، ومتى ما جهزت نربط اسمك الخاص. كل التكاليف مكتوبة بعرض السعر قبل ما تبدأ.",
      ])], chips: ["كم السعر تقريبًا؟", "أبغى أبدأ"] },
    { id: "app", label: "التطبيق", keys: ["تطبيق", "بلاي ستور", "متجر التطبيقات", "ايفون تطبيق", "تنزيل", "تثبيت", "apk"],
      replies: () => [pick("app", [
        "موقعك يشتغل كتطبيق على جوال عميلك: يثبّته على شاشته الرئيسية بأيقونة نشاطك ويفتحه بملء الشاشة، بدون متاجر وبدون رسوم. والنشر على متجر Play نفسه يحتاج حساب مطوّر برسوم مرة وحدة من Google، فالبداية الأذكى: موقع يثبّت كتطبيق، ومتى ما كبر شغلك ننشره بالمتجر.",
        "عميلك ما يحتاج ينزّل من متجر: موقعك ينثبّت على شاشته كتطبيق ويشتغل بسرعة. ومتجر Play خطوة لاحقة إذا حبيت، برسوم حساب مطوّر مرة وحدة.",
      ])], chips: ["يشتغل على الجوال؟", "كم السعر تقريبًا؟"] },
    { id: "security", label: "الأمان", keys: ["امان", "اختراق", "تشفير", "مشفر", "بيانات العملاء", "خصوصيه", "سرقه", "حمايه الموقع", "نسخ احتياطي", "باك اب", "backup", "تسريب"],
      replies: () => [pick("security", [
        "أمان موقعك مضبوط: الاتصال مشفر، وبيانات طلبات عملائك محفوظة وما يقدر أي زائر يقرأها، ونموذج الطلب محمي من الروبوتات والإغراق، والتسجيل العام مقفل. محتوى الموقع الظاهر للزوار ما ينشفّر لأنه لازم ينشاف، والتشفير يحمي الاتصال والبيانات المخزنة، وهذا الصح بكل المواقع.",
        "بيانات عملائك ما تنكشف للزوار، والاتصال مشفر، والطلبات محمية من السبام. هذي أساسيات ما نساوم عليها.",
      ])], chips: ["كيف الدفع؟", "أبغى أبدأ"] },
    { id: "edits", label: "التعديلات والدعم", keys: ["تعديل", "اعدل", "بنفسي", "اغير", "اضيف منتجات", "دعم", "صيانه", "بعد التسليم", "مساعده بعد", "تعديل الاسعار", "تدريب", "تعلموني", "كيف استخدم", "شرح الاستخدام", "اقفل الطلبات", "وقف الطلبات", "اقفل", "اخفي", "اخفيه", "زحمه", "اخفي صنف", "صنف خلص", "تنبيه مخزون", "قرب يخلص"],
      replies: () => [pick("edits", [
        "ما تنترك لحالك بعد التسليم: نتفق من البداية وش تقدر تعدّله بنفسك، مثل الأسعار والمنتجات، ووش نعدّله لك، وكل شي واضح قبل ما نبدأ. وتطوير موقعك لاحقًا، فروع جديدة أو مزايا، ينحسب تقريبًا حسب حجمه.",
        "التعديلات جزء من الاتفاق من أول يوم، بدون مفاجآت. أسعار ومنتجات وصور تنضبط، والدعم يمشي معك.",
      ])], chips: ["كم السعر تقريبًا؟", "أبغى أبدأ"] },
    { id: "booking", label: "الحجز", keys: ["حجز", "طاوله", "موعد", "احجز", "ضيوف", "عدد الاشخاص", "طلب مسبق", "قاعه", "حجز قاعه"],
      replies: () => [pick("booking", [
        "الحجز داخل موقعك: عميلك يختار اليوم والوقت وعدد الضيوف ويأكد بضغطة، بدون ما ينتظر ردك، وطلب الحجز محسوب على فرعه. جرّبه بنموذج المطعم أو الكافيه.",
        "نعم، حجز طاولة أو موعد بخطوات قصيرة وتأكيد فوري للعميل، وكل حجز مربوط بفرعه.",
      ])], chips: ["جرّب نموذج نشاطي", "عندي فروع"] },
    { id: "cart", label: "السلة والمتجر", keys: ["سله", "متجر", "منتجات", "مقاسات", "الوان", "تخصيص", "كوبون", "عروض", "بحث منتجات", "فلاتر", "جمله", "بيع بالجمله", "حد ادنى", "اقل طلب", "بطاقات هدايا", "ولاء", "نقاط العملاء", "سله متروكه", "اشتراكات", "طلب سابق", "حساب العميل", "اعاده الطلب", "كميات كبيره", "طلبات الشركات"],
      replies: () => [pick("cart", [
        "متجرك كامل: منتجات بالصور والأسعار، بحث وفلاتر، مقاسات وألوان وتخصيص حسب نشاطك، سلة واضحة ورسوم توصيل من البداية، وعروض وكوبونات. وكل طلب محسوب على فرعه. جرّب نموذج الملابس أو البقالة.",
        "السلة مصممة ما تخسر عميلك: سعر نهائي واضح، خطوات قصيرة، وطلب كضيف بدون تسجيل معقد.",
      ])], chips: ["جرّب نموذج نشاطي", "كيف الدفع؟"] },
    { id: "delivery", label: "التوصيل والاستلام", keys: ["توصيل", "استلام", "اقرب فرع", "تتبع", "وين طلبي", "حاله الطلب", "سياره", "درايف", "رسوم توصيل", "مناطق التوصيل", "احياء التوصيل", "مندوب", "شركه توصيل"],
      replies: () => [pick("delivery", [
        "عميلك يختار: توصيل، استلام من الفرع، استلام بالسيارة، أو أكل بالمطعم، والموقع يقترح أقرب فرع ويبين الوقت المتوقع ورسوم التوصيل من البداية. وبعد الطلب يتتبع حالته: استلمناه، يتحضر، بالطريق. وكل طلب محسوب على فرعه.",
        "التوصيل والاستلام والتتبع كلها داخل موقعك، والعميل يعرف وين وصل طلبه بدون ما يراسلك.",
      ])], chips: ["جرّب نموذج نشاطي", "عندي فروع"] },
    { id: "menu", label: "القائمة والصور والمحتوى", keys: ["قائمه", "صوره", "نصوص", "وصف المنتجات", "اسعار المنتجات", "عندي صور", "ما عندي صور", "باركود", "qr", "كيو ار"],
      replies: () => [pick("menu", [
        "قائمتك أو منتجاتك تنعرض بالصور والأسعار، وكل صورة تطابق اسم صنفها، لأن الصورة الغلط تقتل الثقة. إذا عندك صورك نستخدمها، وإذا ما عندك نرتب لك صورًا مناسبة ونكتب وصفًا يبيع. ترسل لنا قائمتك وأسعارك ونضبطها.",
        "المحتوى نرتبه معك: أسماء حقيقية، صور مطابقة، وأسعار واضحة. أنت تعطينا الأساس وحنا نطلّعه بشكل يليق بعلامتك.",
      ])], chips: ["أبغى أبدأ", "كم المدة تقريبًا؟"] },
    { id: "design", label: "التصميم والهوية", keys: ["تصميم", "شعار", "هويه", "الوان", "فخم", "شكل الموقع", "قالب جاهز", "مميز"],
      replies: () => [pick("design", [
        "تصميمك مو قالبًا مكررًا: هوية نشاطك نفسه، ألوانه وخطه وشخصيته، بمستوى العلامات المشهورة، وخفيف وسريع على الجوال. كل نموذج من نماذجنا بهوية مختلفة، شوفها واحكم.",
        "نصمم على هوية علامتك، فخم ومرتب وصغير يناسب الجوال، لأن عميلك يطلب منه. الشكل يخدم البيع، مو يعطّله.",
      ])], chips: ["جرّب نموذج نشاطي", "وش يميزكم؟"] },
    { id: "seo", label: "قوقل والتسويق", keys: ["جوجل", "تسويق", "يظهر في البحث", "اول نتيجه", "عملاء جدد", "انتشار", "مشاهدات"],
      replies: () => [pick("seo", [
        "نجهّز موقعك للظهور بجوجل من الأساس: عناوين ووصف وخريطة موقع وتسجيل بمحركات البحث، وربط واتساب وإنستغرام وتيك توك. بصراحة: المركز الأول ما ينوعد به أحد، بس نبني لك الأساس الصح واسمك يبدأ يظهر تدريجيًا، وحساباتك تجلب العميل والموقع يبيع له.",
        "موقعك مهيأ للبحث ومرتبط بحساباتك، فالعميل يلقاك ويطلب بضغطة. ما نبيعك وعد مركز أول، نبني لك حضورًا حقيقيًا.",
      ])], chips: ["عندي إنستغرام", "أبغى أبدأ"] },
    { id: "social", label: "إنستغرام وتيك توك", keys: ["انستقرام", "تيك توك", "سناب", "سوشيال", "حساباتي"],
      replies: () => [pick("social", [
        "حساباتك تجلب العميل، والموقع يبيع له. إنستغرام وتيك توك يعرضان، بس الطلب بالرسائل يضيع وينتظر ردك. نربط حساباتك بموقعك: العميل يشوف عندك، ويطلب من موقعك بضغطة، وكل طلب محسوب على فرعه.",
        "ما نلغي حساباتك، نكملها: رابط موقعك بالبايو، والعميل يطلب مباشرة بدل ما ينتظر رد الرسائل.",
      ])], chips: ["جرّب نموذج نشاطي", "كم السعر تقريبًا؟"] },
    { id: "reports", label: "التقارير ومتابعة الطلبات", keys: ["تقرير", "صلاحيات", "متابعه الطلبات", "حالات الطلبات", "كم طلب", "احصاء", "نقاط بيع", "نقاط البيع", "محاسبه", "برنامج محاسبه", "ربط محاسبي", "كاشير"],
      replies: () => [pick("reports", [
        "تشوف طلباتك مرتبة: كل طلب بفرعه وحالته ووقته، وتعرف كم طلب جاك من الموقع لكل فرع. هذا معنى كل فرع مربوط وكل طلب محسوب: ما عاد تخمن أي فرع يبيع وأي فرع نايم.",
        "طلبات كل فرع واضحة عندك بحالاتها، فتتابع شغلك برقم حقيقي مو بانطباع.",
      ])], chips: ["عندي فروع", "أبغى أبدأ"] },
    { id: "language", label: "اللغات", keys: ["لغه", "عربي وانجليزي", "ترجمه", "اجانب"],
      replies: () => [pick("lang", [
        "موقعك بالعربي أساسًا وبأسلوب عملائك، وإذا عملائك يحتاجون لغة ثانية نضيفها حسب مشروعك وتنحسب تقريبًا ضمن عرضك.",
        "العربي هو الأساس، وأي لغة إضافية تنضبط حسب عملائك وحجم موقعك.",
      ])], chips: ["أبغى أبدأ"] },
    { id: "speed", label: "السرعة والجوال", keys: ["سريع", "جوال", "خفيف", "سرعه الموقع", "يفتح بسرعه"],
      replies: () => [pick("speed", [
        "موقعك مصمم للجوال أولًا وخفيف: بطاقات صغيرة مرتبة بالعرض، صور سريعة، وطلب بضغطة، لأن عميلك المستعجل ما ينتظر صفحة ثقيلة. افتح أي نموذج من جوالك وجرّب بنفسك.",
        "السرعة جزء من البيع عندنا: موقع خفيف على الجوال، وكل شي بمقياس متجر حقيقي، مو عناصر ضخمة تزحم الشاشة.",
      ])], chips: ["جرّب نموذج نشاطي"] },
    { id: "trust", label: "الثقة والأعمال", keys: ["ثقه", "اعمال", "ضمان", "عملاء سابقين", "تجربه سابقه", "تقييمات", "اراء العملاء", "تقييم العملاء"],
      replies: () => [pick("trust", [
        `لا تصدق كلامنا، جرّب بنفسك: ${visibleDemos.length} نماذج حية تشتغل كمتاجر حقيقية، تصفح واطلب وتتبع. هذا شغلنا قدامك، وبعدها احكم.`,
        "أقوى دليل قدامك: النماذج الحية. شغلنا معروض وتقدر تجربه من جوالك كعميل، بدون ما نطلبك تثق بالكلام.",
      ])], chips: ["جرّب نموذج نشاطي", "أبغى أبدأ"] },
    { id: "start", label: "كيف نبدأ؟", keys: ["نبدا", "كيف ابدا", "خطوات", "اطلب موقع", "ابغى موقع", "اشترك", "سجل طلبي", "وش تحتاجون مني", "ما تحتاجون مني", "تحتاجون مني", "المطلوب مني", "سوي لي موقع", "صمم لي موقع", "ابي موقع", "انشئ موقع", "اعمل لي موقع", "كيف انشا موقعي", "انشا موقعي", "انشاء موقع", "كيف اسوي موقعي", "كيف اعمل موقعي", "من وين ابدا", "خطوات انشاء موقع", "انشئ موقعي", "ابغى انشئ موقع", "عاوز اعمل موقع", "بدي اعمل موقع", "اشتي اسوي موقع", "كيف ابني موقعي", "بناء موقع", "ابغى متجر", "سوي لي متجر", "صمم لي متجر", "ابي متجر", "الخطوه الجايه", "وش الخطوه", "نبدا الحين", "جاهز نبدا", "ابدا الحين"],
      replies: () => [pick("start", [
        "البداية بسيطة: تجاوبني هنا عن نشاطك وفروعك وحاجتك ومدينتك، وملخصك يوصل لصاحب تكوين واتساب بضغطة، ويرجع لك بعرض سعر ومدة تقريبية. بعد الاتفاق ترسل قائمتك أو منتجاتك وصورك إن وجدت، ونبني ونراجع معك قبل الإطلاق.",
      ])], chips: CATS.map((c) => c.id) },
    { id: "agreement", label: "الاتفاق والدفعات", keys: ["اتفاق", "استرجاع", "الغاء الطلب", "دفعه اولى", "عربون", "متى ادفع", "الغي", "الغاء", "مده العقد", "تجديد العقد"],
      replies: () => [pick("agree", [
        "كل شي واضح قبل ما نبدأ: العرض والسعر التقريبي والمدة والتعديلات وطريقة الدفع مكتوبة باتفاقك مع صاحب تكوين، بدون مفاجآت. تفاصيل الدفعات والاسترجاع تنضبط معه مباشرة وتوصل أسئلتك مع ملخصك.",
        "ما تبدأ إلا وكل شي مكتوب وواضح. سؤالك هذا بيوصله مع ملخصك عشان يجاوبك بنفسه.",
      ])], chips: ["أبغى أبدأ", "أكلم صاحب تكوين"] },
    { id: "human", label: "التواصل مع صاحب تكوين", keys: ["واتساب", "مكالمه", "اكلم صاحب", "بشري", "موظف", "انسان حقيقي", "رقمكم", "تواصل معكم", "رقم التواصل", "كيف اتواصل", "كلمني", "اتصل فيكم", "اكلمكم", "كلموني", "ارسل التفاصيل", "التفاصيل"],
      replies: () => [pick("human", [
        "صاحب تكوين نفسه بيرد عليك واتساب، وملخص محادثتنا بيوصله معك عشان ما تعيد الكلام. كمّل معي الأسئلة البسيطة وأجهّزه لك كاملًا، أو إذا خلصنا اضغط الزر الأخضر.",
        "أكيد، التواصل واتساب مباشرة مع صاحب تكوين. خلّني أجهّز ملخصك أول عشان توصله الصورة كاملة.",
      ])], chips: ["أبغى أبدأ", "أرسل الملخص"] },
    { id: "about", label: "من نحن؟", keys: ["من انتم", "من انت", "مين انتم", "موقعكم", "ساعات", "وين انتم", "تكلم عربي", "وش انت", "انت مين", "انت روبوت", "انت من", "ما انت"],
      replies: () => [pick("about", [
        "أنا مساعد تكوين الذكي، أرد عليك فورًا وأجهّز ملخصك لصاحب تكوين. تكوين استوديو يصمم مواقع ومتاجر لست فئات: مطعم، كافيه، مخبز، ملابس، بقالة، ورود، بحجة وحدة: كل فرع مربوط، وكل طلب محسوب.",
        "تكوين يصمم مواقع تبيع عنك، وأنا هنا أدلّك على النموذج والباقة وأوصل ملخصك لصاحبه واتساب.",
      ])], chips: ["وش فكرة تكوين؟", "جرّب نموذج نشاطي"] },
    { id: "diff", label: "وش يميزكم؟", keys: ["ميزات", "يميزكم", "فرق", "لماذا انتم", "ليش انتم", "غيركم", "منافسين"],
      replies: () => [pick("diff", [
        "اللي يميزنا مو الشكل بس، مع إنه فخم ومرتب: موقعك متجر حقيقي يطلب منه عميلك بضغطة، وكل فرع مربوط وكل طلب محسوب فتعرف أي فرع يبيع وأي فرع نايم، ونماذجنا حية تجربها قبل ما تقرر. غيرنا يبيعك صفحة، وحنا نبيعك طلبات محسوبة.",
        "ثلاث أشياء: نموذج حي تجربه بنفسك، موقع خفيف كمتجر حقيقي على الجوال، وفروع مربوطة وطلبات محسوبة. هذي حجتنا.",
      ])], chips: ["جرّب نموذج نشاطي", "كم السعر تقريبًا؟"] },
    { id: "objection-have", label: "عندي موقع", keys: ["عندي موقع", "موقعي موجود", "عندي متجر", "موقعي جاهز", "تطوير موقعي", "اطور موقعي", "تطوير موقع"],
      replies: () => [pick("havesite", [
        "ممتاز. سؤال واحد: موقعك يعرفك أي فرع باع وأي فرع نايم؟ وطلب عميلك يخلص بضغطة ولا ينتظر رد؟ جرّب نموذج نشاطك وقارن بنفسك، وإذا موقعك يحتاج تطوير نطوّره.",
        "حلو، قارن بنفسك: طلبات كل فرع عندك محسوبة وواضحة؟ هذا قلب شغلنا، وجرّب النموذج واحكم.",
      ])], chips: ["جرّب نموذج نشاطي", "أبغى أطوّر موقعي"] },
    { id: "objection-noneed", label: "ما أحتاج", keys: ["ما احتاج", "زبائني يجوني", "عملائي يجوني", "ما ابغى موقع", "مو محتاج", "ما احتاج موقع"],
      replies: () => [pick("noneed", [
        "زبائنك يجونك الحين، بس كم واحد راح لمنافسك لأنه طلب منه بضغطة؟ الموقع يمسك العميل المستعجل اللي ما ينتظر رد، ويحسب لك طلب كل فرع.",
        "اللي يجونك تعرفهم، واللي راحوا ما شفتهم. الموقع يفتح لك باب العميل اللي يطلب من جواله الحين.",
      ])], chips: ["جرّب نموذج نشاطي"] },
    { id: "objection-think", label: "يفكّر ويشاور", keys: ["افكر", "بفكر", "اشاور", "استخير", "ارد لك", "بعدين اقرر", "خليني افكر"],
      replies: () => [pick("think", [
        "خذ راحتك، القرار قرارك 👑 بس لا تقرر على كلامي: جرّب نموذج نشاطك بنفسك كعميل، وشوف الطلب يخلص بضغطة وكل فرع مربوط وكل طلب محسوب. وبعدها ملخصك جاهز هنا متى ما حبيت ترسله، بدون أي التزام.",
        "حقك تشاور وتفكر. خلّي عندك دليل قبل القرار: نموذج حي تجربه، وملخص جاهز بعرض تقريبي. القرار بعدها أسهل عليك وعلى شريكك.",
      ])], chips: ["جرّب نموذج نشاطي", "وش نشاطي؟ أبدأ"] },
    { id: "objection-time", label: "ما عنده وقت", keys: ["ما عندي وقت", "مشغول", "مو فاضي", "ما عندي مجال", "وقتي ضيق"],
      replies: () => [pick("notime", [
        "وهذا بالضبط سبب الموقع 👑 عميلك يطلب بضغطة بدون ما ينتظر ردك، وطلب كل فرع محسوب عندك، فشغلك يمشي وأنت مشغول. ومنك الحين بس تجاوبني أسئلة بسيطة وأجهّز ملخصك.",
        "مشغول؟ الموقع يشتغل عنك: طلب وحجز وتتبع بدون رسائل رايحة جاية. كمّل معي دقيقة وأجهّز لك الملخص.",
      ])], chips: ["وش نشاطي؟ أبدأ", "جرّب نموذج نشاطي"] },
    { id: "objection-price", label: "السعر غالي", keys: ["غالي مره", "غالي جدا", "سعركم غالي", "مكلف مره", "ما اقدر على السعر"],
      replies: () => [pick("expensive", [
        "أفهمك، وما نبي نبيعك شي فوق حاجتك. السعر تقريبًا حسب نشاطك وفروعك وحجم موقعك، وفيه باقة بداية خفيفة للحضور وعرض الشغل. الغالي فعلًا عميل يروح لمنافسك لأنه طلب منه بضغطة. كمّل معي وأجهّز ملخصك لعرض يناسبك، وقرر بعد ما تشوفه، بدون التزام.",
        "خلّنا نضبطها على قدك: باقة أخف تقريبًا حسب مشروعك، وتكبر متى ما كبر شغلك. ملخصك يوصل لصاحب تكوين ويرجع لك بعرض واضح، والقرار لك.",
      ])], chips: ["وش الباقات؟", "وش نشاطي؟ أبدأ"] },
    { id: "other-cat", label: "نشاط خارج الستة", keys: ["صالون", "حلاقه", "عياده", "اسنان", "نادي رياضي", "جيم", "عقارات", "سيارات", "اثاث", "الكترونيات", "جوالات", "صيدليه", "ورشه", "مغسله", "فندق", "سفر", "تعليم", "مدرسه", "مكتب", "محاماه", "مشغل", "سبا", "تنظيف", "مقاولات", "تاجير", "مستوصف", "روضه", "حضانه"],
      replies: () => [pick("othercat", [
        "بصراحة تخصصنا الحالي ست فئات نتقنها: مطعم، كافيه، مخبز، ملابس، بقالة، ورود. نشاطك سجّلته وبيوصل لصاحب تكوين مع ملخصك، وهو يقولك وش يقدر يسوي لك. وجرّب أي نموذج تشوف مستوى الشغل.",
        "تركيزنا على الست فئات عشان نطلعها بمستوى عالمي. اكتب نشاطك وبيوصله صاحب تكوين مع الملخص.",
      ])], chips: ["جرّب نموذج نشاطي", "أكلم صاحب تكوين"] },
    { id: "ownership", label: "ملكية الموقع", keys: ["ملكيه", "ملكيه الموقع", "الموقع باسمي", "الموقع حقي", "من يملك", "نقل الموقع", "اخذ موقعي", "حقوق الموقع"],
      replies: () => [pick("ownership", [
        "موقعك ملكك باسم نشاطك، ونضبط من البداية وش بيدك وش عندنا عشان ما تنحبس عند أحد. كل شي واضح باتفاقك قبل ما نبدأ.",
        "الموقع لك، مو مرهون عندنا. نكتب الملكية والتسليم بوضوح من أول يوم، وتبقى أنت صاحب القرار.",
      ])], chips: ["كيف الدفع؟", "أبغى أبدأ"] },
    { id: "staff", label: "الموظفين والصلاحيات", keys: ["صلاحيات", "موظفين", "فريق العمل", "كل موظف", "صلاحيه الفرع", "مدير الفرع", "كاشير الفرع"],
      replies: () => [pick("staff", [
        "كل فرع له حسابه وطلباته، فموظف الفرع يشوف طلبات فرعه بس، وأنت تشوف الكل. كذا الشغل مرتب وكل طلب محسوب على فرعه.",
        "الصلاحيات تنضبط حسب دور كل واحد: الفرع لطلباته، وأنت للصورة كاملة. ما تختلط الطلبات ولا تضيع المسؤولية.",
      ])], chips: ["عندي فروع", "تقارير الطلبات؟"] },
    { id: "notify", label: "تنبيهات الطلبات", keys: ["تنبيه", "اشعار طلب", "يوصلني الطلب", "اعرف بالطلب", "تنبيهات واتساب"],
      replies: () => [pick("notify", [
        "أي طلب جديد يوصلك تنبيهه على طول، وطلب كل فرع محسوب عليه. ما يحتاج تراقب الرسائل طول اليوم.",
        "الطلب يوصلك بتنبيه واضح بفرعه وحالته، وتتابعه من مكانه. شغلك يمشي حتى وأنت مشغول.",
      ])], chips: ["عندي فروع", "أبغى أبدأ"] },
    { id: "hours", label: "ساعات العمل والطلب", keys: ["ساعات العمل", "يطلب بالليل", "طلبات الليل", "بالليل", "يطلب العميل", "طول اليوم", "الموقع يقفل", "يشتغل اربع وعشرين", "متاح دائما", "رمضان", "دوام رمضان"],
      replies: () => [pick("hours", [
        "موقعك يستقبل الطلب والحجز طول اليوم، حتى وأنت نايم. أنت تحدد أوقات التوصيل والاستلام لكل فرع.",
        "الطلب ما ينام: عميلك يطلب بأي وقت، ووقت التنفيذ ينضبط على دوام فرعك. وكل طلب محسوب بوقته وفرعه.",
      ])], chips: ["جرّب نموذج نشاطي", "أبغى أبدأ"] },
    { id: "complaint", label: "مشكلة أو شكوى", keys: ["شكوى", "ما يشتغل", "فيه خطا", "زعلان", "سيء", "مو راضي"],
      replies: () => [pick("complaint", [
        "حقك عليّ، وملاحظتك توصل لصاحب تكوين مع ملخصك عشان يعالجها بنفسه. اكتب لي وش صار بالضبط، أو اضغط زر واتساب إذا خلصنا ملخصك.",
        "آسف إن تجربتك ما كانت مضبوطة. قل لي المشكلة، وبتوصل مع ملخصك مباشرة لصاحب تكوين.",
      ])], chips: ["أكلم صاحب تكوين", "أرسل الملخص"] },
  ];

  // تقييم النوايا
  const NEG_INTENT = { booking: "حجز", delivery: "توصيل", cart: "متجر", app: "تطبيق" };
  const scored = KB.map((k) => ({ k, s: scoreKeys(mctx, k.keys) })).filter((x) => x.s >= 2.5)
    .filter((x) => !(NEG_INTENT[x.k.id] && negated.has(NEG_INTENT[x.k.id])))
    .sort((a, b) => b.s - a.s);
  const isQuestion = /ما|لماذا|كيف|كم|هل|متى|وين|؟|\?/.test(t0) || scored.length > 0;
  // نيات اجتماعية صريحة: كلمات قصيرة مثل «شكر» لا يلتقطها التقريب الإملائي
  const hasPhrase = (...ps) => ps.some((x) => (" " + t + " ").includes(" " + expand(norm(x)) + " "));
  const hasWord = (...ws) => ws.some((w) => tokens.includes(expand(norm(w))));
  const greeting = hasWord("سلام", "هلا", "مرحبا", "اهلا", "اهلين", "مرحبتين", "صباحو", "مساءو", "هاي", "hello", "hi")
    || hasPhrase("السلام عليكم", "هلا والله", "يا هلا", "حياك الله", "صباح الخير", "مساء الخير", "صباح النور", "مساء النور");
  const thanks = hasWord("شكر", "شكرا", "شكرن", "مشكور", "مشكوره", "تسلم", "تسلمي", "ممنون", "thanks", "thx")
    || hasPhrase("يعطيك العافيه", "يعطيك الف عافيه", "الله يعطيك العافيه", "جزاك الله خير", "جزاك الله", "بارك الله فيك", "thank you", "حلو مره", "شكرا لك", "شكرا جزيلا");
  const bye = hasWord("باي") || hasPhrase("مع السلامه", "الى اللقاء", "اشوفك بعدين", "في امان الله", "تصبح على خير", "نشوفك على خير", "سلامات");
  const apology = hasWord("اسف", "اسفه", "عذرا", "سامحني", "معليش", "اعتذر")
    || hasPhrase("حقك علي", "اعتذر منك", "اسف جدا", "معذره");
  const agree = hasWord("تمام", "حاضر", "ابشر", "موافق", "موافقه", "زين", "yes", "ايوه", "ايه", "نعم", "اكيد", "حلو", "ممتاز", "رائع", "جميل", "كمل", "وبعدين")
    || hasPhrase("تمام التمام", "اتفقنا", "على خير", "ثم وش", "وش بعدين");
  const undecided = hasWord("مدري", "محتار", "محتاره", "يمكن")
    || hasPhrase("ما ادري", "مو عارف", "مش عارف", "وش اختار", "ساعدني اختار");
  const decline = (tokens.length <= 5 && hasWord("لا")) || hasPhrase("لا شكرا", "مو مهتم", "ما ابغى الحين");
  const later = hasWord("بعدين", "لاحقا")
    || hasPhrase("مو الحين", "ليس الان", "خلاص وقف", "وقف الحين", "ما ابغى الحين", "ارجع لك بعدين", "اكمل بعدين", "بعدين اكمل");
  const sendIntent = done() && !later && !decline && !undecided && (scoreKeys(mctx, ["ارسل", "ارسله", "ابعه", "ابعث"]) >= 2.5 || ((agree || hasWord("جاهز", "خلاص")) && scored.length === 0));

  // ---- تدفق المحادثة ----
  if (/ابدا من جديد|من الصفر|امسح المحادثه|محادثه جديده/.test(t0)) {
    const fresh = { step: "cat", counts: next.counts, topics: [], questions: [] };
    return { text: "تمام، بدينا من جديد 👑 وش نوع نشاطك؟", voice: "restart",
      voiceSeq: seqForText("تمام، بدينا من جديد 👑 وش نوع نشاطك؟"), chips: CATS.map((c) => c.id),
      quick: { type: "cat", options: CATS.map((c) => c.id) }, stage: "choosing", ctx: fresh };
  }
  const editM = t.match(/(?:عدل|غير|بدل) (?:معلومه|النشاط|نشاطي|الفروع|عدد الفروع|الحاجه|المدينه|مدينتي)/);
  if (editM && !cityFound && !catMentioned) {
    const what = editM[0];
    if (/نشاط/.test(what)) { next.cat = ""; return askCat("تمام، وش نشاطك الصحيح؟"); }
    if (/فروع/.test(what)) { next.branches = ""; next.step = "branches"; return askBranches(); }
    if (/حاجه/.test(what)) { next.need = ""; next.needs = []; next.step = "need"; return askNeed(); }
    if (/مدينه/.test(what)) { next.city = ""; next.citySkipped = false; next.step = "city"; return askCity(); }
    return R("وش المعلومة اللي أعدّلها؟", { voice: "edit-which", chips: ["عدّل النشاط", "عدّل الفروع", "عدّل الحاجة", "عدّل المدينة"], stage: "choosing" });
  }
  if (/وريني|شكل موقعي|اقرب نموذج|صوره.*(موقعي|طلبي|تشبه)|معاينه|غير شكل|شكل ثاني/.test(t0)) {
    const c = catObj();
    if (!c) return askCat("أبشر 👑 قل لي نشاطك أول وأطلّع لك أقرب نموذج لطلبك وصورة معاينة تشبهه.");
    const m = matchDemos(next);
    next.matchedDemo = m.top.name; next.matchedSlug = m.top.slug;
    return R(`${m.top.reason}\n\nوهذي صورة معاينة حقيقية تشبه طلبك${next.bizName ? ` «${next.bizName}»` : ""} 👇 ${next.city ? `في ${next.city}` : ""}${next.branches ? ` · ${next.branches} فروع` : ""} — وكل فرع مربوط، وكل طلب محسوب.`,
      { card: { kind: "match-preview", cat: c.id, plan: next.plan, match: m, waHref: waLink(summaryText()), variant: /غير|ثاني/.test(t0) ? ((ctx.previewVariant || 0) + 1) : (ctx.previewVariant || 0) },
        voice: "preview", voiceSeq: [...reasonSeq(m), frag.preview,
          ...(next.city && CITIES.includes(next.city) ? [frag.city(CITIES.indexOf(next.city))] : next.city ? [frag.cityGeneric] : []),
          ...(next.branches ? [frag.branches(branchFragN(next.branches))] : []), frag.slogan],
        actions: done() ? [finalAction()] : [],
        chips: ["غيّر شكل الصورة", "أرسل الملخص", "عدّل معلومة"], stage: "present",
        ctx: { previewVariant: /غير|ثاني/.test(t0) ? ((ctx.previewVariant || 0) + 1) : (ctx.previewVariant || 0) } });
  }
  if (sendIntent) return R(pick("send", [
    "أبشر 👑 اضغط الزر الأخضر وبيوصل ملخص محادثتنا كاملًا لصاحب تكوين واتساب.",
    "تمام. خطوة وحدة بس: الزر الأخضر تحت يرسل ملخصك جاهزًا، ما تحتاج تكتب شي.",
    "جاهز. ملخصك مكتوب، اضغط الإرسال وبيوصله على طول.",
  ]), { voice: "send", actions: [finalAction()] });

  if (bye && tokens.length <= 5) return R(pick("bye", [
    "مع السلامة 👑 متى ما جهزت، ملخصك هنا وزر الإرسال جاهز، أو ارجع واسألني أي شي.",
    "في أمان الله. نماذجنا حية متى ما حبيت تجربها.",
  ]), { voice: "bye", actions: withFinal() });
  if (ctx.step === "need" && needsFound.length && !/[؟?]/.test(String(raw))) return advance();
  if (ctx.step === "branches" && next.branches && next.branches !== ctx.branches && tokens.length <= 4 && !/[؟?]/.test(String(raw))) return advance();
  if (apology && !scored.length) return R(pick("apology", [
    "ولا يهمك أبدًا 👑 ما صار إلا الخير. قل لي وش تبغى نكمل فيه، وأنا معك.",
    "ما يحتاج تعتذر، حياك بأي وقت. وش الخطوة اللي تبغى نكملها؟",
  ]) + resume(), { voice: "apology", actions: withFinal(), chips: resumeChips() });
  if (later && !scored.length) return R(pick("later", [
    "تمام، خذ راحتك 👑 ملخصك محفوظ هنا، ومتى ما جهزت ارجع وكمّل من نفس النقطة أو أرسله لصاحب تكوين واتساب.",
    "على راحتك. محادثتك محفوظة بجوالك، ومتى ما حبيت نكمل أنا موجود.",
  ]), { voice: "later", actions: withFinal(), chips: done() ? ["أرسل الملخص", "كم السعر تقريبًا؟"] : resumeChips() });
  if (decline && !scored.length) return R(pick("later", [
    "تمام، خذ راحتك 👑 ملخصك محفوظ هنا، ومتى ما جهزت ارجع وكمّل من نفس النقطة أو أرسله لصاحب تكوين واتساب.",
    "على راحتك. محادثتك محفوظة بجوالك، ومتى ما حبيت نكمل أنا موجود.",
  ]), { voice: "later", actions: withFinal(), chips: done() ? ["أرسل الملخص", "كم السعر تقريبًا؟"] : resumeChips() });
  if (undecided && !scored.length && !catMentioned) {
    if (next.cat) return advanceWith("تمام، اتفقنا 👑", "agree");
    return R("النماذج حية وتشتغل كمتاجر حقيقية، مو صور ولا فيديو." + resume(),
      { voice: "undecided", chips: CATS.map((c) => c.id), quick: { type: "cat", options: CATS.map((c) => c.id) } });
  }
  if (!tokens.length) return askCat("نورت تكوين. قل لي نشاطك وأدلّك على النموذج والباقة المناسبة تقريبًا.", "greeting");
  if (agree && !thanks && !done() && !scored.length && !catMentioned) return advanceWith("تمام، اتفقنا 👑", "agree");

  // إجابة عن سؤال أو سؤالين معًا، ثم استئناف التأهيل بذكاء
  if (scored.length && !(ctx.step === "cat" && catMentioned && scored[0].s < 4 && !isQuestion)) {
    const strong = scored.filter((x, i) => i === 0 || x.s >= Math.max(4, scored[0].s * 0.55));
    const top = strong.slice(0, 3);
    top.forEach((x) => topic(x.k.label));
    next.lastTopic = top[0].k.id;
    const shortOf = (txt) => { const parts = txt.split(/(?<=[.؟!])\s+|\n+/).filter(Boolean); let out = parts[0] || ""; if (out.length < 25 && parts[1] && seqForText(out + " " + parts[1])) out += " " + parts[1]; return out; };
    const completing = !done() && next.cat && next.branches && next.need && (next.city || next.citySkipped);
    // معلومة كاملة برسالة وحدة بدون سؤال صريح: توصية مباشرة، بدون محاضرة قبلها
    if (completing && !qMark && !["price", "duration", "payment", "plans", "human", "start", "agreement"].includes(top[0].k.id)) return recommend();
    const repeatTopic = ctx.lastTopic === top[0].k.id;
    let text = (thanks ? "العفو 👑\n\n" : "") + correctionLead + (top.length > 1
      ? top.map((x) => shortOf(x.k.replies()[0])).join(" ")
      : voiceSafe(top[0].k.replies()[0], completing || repeatTopic ? 1 : 2));
    if (catMentioned && !ctx.cat && top.length === 1 && !completing) {
      const withPitch = text + ` وبما إن نشاطك ${next.cat}: ${medium(catMentioned.pitch, 1)}`;
      if (seqForText(withPitch.replace(correctionLead, ""))) text = withPitch;
    }
    const chips = top[0].k.chips || resumeChips();
    // زر واتساب بعد الاكتمال: يظهر بالنيات الحاسمة، وبغيرها كل ثالث رد (بدون إزعاج)
    next.counts.doneKb = (next.counts.doneKb || 0) + (done() ? 1 : 0);
    const showFinal = !done() || ["price", "start", "human", "agreement", "duration"].includes(top[0].k.id) || next.counts.doneKb % 3 === 1;
    const baseActions = top[0].k.actions || (["demos", "booking", "cart", "delivery", "design", "speed", "trust", "diff", "objection-have", "objection-noneed", "social"].includes(top[0].k.id) ? demoAction() : []);
    const actions = showFinal ? withFinal(baseActions) : baseActions;
    if (completing) {
      const rec = recommend();
      const kbSeq = seqForText(correctionLead && text.startsWith(correctionLead) ? text.slice(correctionLead.length) : text);
      const recText = correctionLead && rec.text.startsWith(correctionLead) ? rec.text.slice(correctionLead.length) : rec.text;
      const recSeq = correctionLead && rec.voiceSeq ? rec.voiceSeq.slice(correctionSeq().length) : rec.voiceSeq;
      return { ...rec, voice: top[0].k.id, text: text + "\n\n" + recText,
        voiceSeq: kbSeq && recSeq ? [...(correctionLead ? correctionSeq() : []), ...kbSeq, ...recSeq] : null };
    }
    const extraCard = top.some((x) => x.k.id === "plans") ? { kind: "plans" }
      : top.some((x) => x.k.id === "start") ? { kind: "steps" } : undefined;
    if ((top[0].k.id === "start" || top[0].k.id === "plans") && !done()) { const a = advanceWith(medium(text, 1), top[0].k.id); return { ...a, card: extraCard }; }
    return R(text + (top.length > 1 ? "" : resume()), { voice: top[0].k.id, actions, card: extraCard, chips: done() ? [...new Set([...chips, "أرسل الملخص"])].slice(0, 4) : chips });
  }
  function advanceWith(lead, voiceId) {
    const a = advance();
    const leadSeq = seqForText(correctionLead && lead.startsWith(correctionLead) ? lead.slice(correctionLead.length) : lead);
    return { ...a, voice: voiceId, text: lead + "\n\n" + a.text,
      voiceSeq: leadSeq && a.voiceSeq ? [...(correctionLead && lead.startsWith(correctionLead) ? correctionSeq() : []), ...leadSeq, ...a.voiceSeq] : null };
  }

  if (bye) return R(pick("bye", [
    "مع السلامة 👑 متى ما جهزت، ملخصك هنا وزر الإرسال جاهز، أو ارجع واسألني أي شي.",
    "في أمان الله. نماذجنا حية متى ما حبيت تجربها.",
  ]), { voice: "bye", actions: withFinal() });
  if (greeting && !catMentioned) {
    const g = pick("hello", [
      `هلا فيك بتكوين${next.name ? " " + next.name : ""} 👑 نصمم مواقع تبيع عنك، وكل فرع مربوط وكل طلب محسوب. وش نوع نشاطك؟`,
      "يا هلا 👑 أنا مساعد تكوين، أجاوبك عن الموقع والفكرة والباقات وأجهّز ملخصك. وش نشاطك؟",
      "نورت تكوين. قل لي نشاطك وأدلّك على النموذج والباقة المناسبة تقريبًا.",
    ]);
    const r = askCat(g, "greeting");
    if (next.name) r.voiceSeq = seqForText(g.replace(" " + next.name, ""));
    return r;
  }
  if (thanks) return R(pick("thanks", [
    "العفو 👑 إذا جاهز، كمّل معي أو أرسل ملخصك بالزر الأخضر وبيوصل لصاحب تكوين كاملًا.",
    "الله يسلمك. أي سؤال ثاني عن الموقع أو الفكرة أنا حاضر.",
    "الله يسلمك 👑 سعيد إني قدرت أساعدك. إذا تبغى نكمل، أنا معك خطوة بخطوة.",
  ]) + resume(), { voice: "thanks", actions: withFinal(), chips: resumeChips() });
  // إجابات التأهيل الصريحة
  if (ctx.step === "city" || (!next.city && next.cat && next.branches && next.need && cityFound)) {
    if (/مدينه ثانيه|تخطي|ما ابغى اقول/.test(t)) { next.citySkipped = true; next.city = ""; }
    else if (!next.city) next.city = cityFound || String(raw).trim().slice(0, 40);
    return recommend();
  }
  const infoChanged = (catMentioned && catMentioned.id !== ctx.cat) || next.branches !== ctx.branches || next.need !== ctx.need || next.city !== ctx.city;
  if ((catMentioned || next.branches || next.need || next.city) && (infoChanged || !done())) {
    if (next.cat && next.branches && next.need && (next.city || next.citySkipped)) return recommend();
    const a = advance();
    return correctionLead ? { ...a, text: correctionLead + a.text,
      voiceSeq: a.voiceSeq ? [...correctionSeq(), ...a.voiceSeq] : null } : a;
  }
  if (ctx.step !== "cat" && !done()) return advance();

  // سؤال ما عرفناه: صدق + تسجيله للملخص + خيارات ذكية
  if (String(raw).trim().length > 2) next.questions = [...new Set([...next.questions, String(raw).trim().slice(0, 120)])].slice(-5);
  return R(medium(pick("fallback", [
    "سؤالك سجّلته وبيوصل لصاحب تكوين مع ملخصك عشان يجاوبك بنفسه، ما أبغى أفتي عليك.\n\nأقدر أجاوبك عن:\n• فكرة تكوين والنماذج والباقات.\n• السعر والمدة تقريبًا والدفع والدومين.\n• التطبيق والأمان والفروع والحجز والسلة.\n\nوش أقرب شي لسؤالك؟",
    "هذي ما عندي جوابها المضبوط، وسجّلتها لصاحب تكوين مع ملخصك. جرّب تسألني عن الفكرة، النماذج، الباقات، الدفع، أو الفروع، أو قل لي نشاطك ونكمل.",
    "ما أبغى أعطيك معلومة غلط، فسؤالك بيوصله مع الملخص. وش نوع نشاطك عشان أجهّز لك الاقتراح والملخص؟",
  ]), 2) + (done() ? "" : resume()), { voice: "fallback", actions: withFinal(), chips: ["وش فكرة تكوين؟", "كم السعر تقريبًا؟", "جرّب نموذج نشاطي", ...(!next.cat ? CATS.slice(0, 3).map((c) => c.id) : [])].slice(0, 6) });
}
