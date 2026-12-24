// مطابقة ذكية: يشوف وش طلب الزبون ويطلّع له النموذج الأقرب من النماذج العشرة.
// نقاط قرب لكل نموذج: الفئة (حارس قوي) + كلمات الأسلوب/الصنف + الحاجة + الفروع،
// مع سبب قصير واضح، ونفي محترم («ما أبغى حجز» ما يرفع نموذج الحجز).
import { visibleDemos } from "./data.js";

export const demoRoute = (slug) => (slug === "cafe-rukn" ? "/oat-ember" : `/demo/${slug}`);

// ملف كل نموذج: كلمات تدل عليه، حاجات يناسبها، وأسلوبه
const PROFILES = {
  "mazaq": { words: ["فاخر", "راقي", "عشاء", "مناسبات", "هادي", "هادئ", "رومانسي", "طاوله", "حجز", "موسمي", "شيف", "ذوق", "فاين", "fine dining", "سوشي", "باستا", "ايطالي", "فرنسي", "عالمي", "ستيك", "بحري", "مأكولات بحريه"],
    needs: { "حجز": 14, "طلبات أونلاين": 6, "منيو/قائمة": 8, "حضور ومعرض أعمال": 8 }, style: "عشاء راقٍ وحجز طاولة" },
  "dar-shawarma": { words: ["شاورما", "مشاوي", "مشويات", "كباب", "صاج", "ثوميه", "ساندويتش", "وجبات سريعه", "فروع", "سلسله", "استلام", "سياره", "درايف", "تتبع", "شاورمه", "بروستد", "فلافل", "حمص"],
    needs: { "طلبات أونلاين": 12, "توصيل واستلام": 14, "منيو/قائمة": 8 }, branches: 12, style: "شاورما ومشاوي بفروع وتتبع طلب" },
  "burger-house": { words: ["برجر", "برغر", "سماش", "بطاطس", "دجاج مقرمش", "بروستد", "وجبات سريعه", "فاست فود", "شبابي", "صاخب", "ميلك شيك", "برقر", "تشيز برجر", "هوت دوج"],
    needs: { "طلبات أونلاين": 12, "توصيل واستلام": 10, "منيو/قائمة": 8 }, style: "برجر سريع بهوية شبابية" },
  "mandi-aldar": { words: ["مندي", "مظبي", "حنيذ", "كبسه", "مضغوط", "رز", "لحم", "ولائم", "مناسبات", "عائلي", "جلسات", "يمني", "شعبي", "ذبائح", "بوفيه", "مقلوبه", "جريش", "قرصان"],
    needs: { "طلبات أونلاين": 10, "توصيل واستلام": 8, "حجز": 8, "منيو/قائمة": 6 }, style: "مندي وولائم وجلسات عائلية" },
  "cafe-rukn": { words: ["مختصه", "مختص", "قهوه مختصه", "محاصيل", "محمصه", "باريستا", "تقطير", "v60", "اسبريسو", "لاتيه", "ماتشا", "سينمائي", "فاخر", "راقي", "هادي", "هادئ", "ركن", "كورتادو", "فلات وايت", "كولد برو"],
    needs: { "طلبات أونلاين": 12, "حجز": 6, "منيو/قائمة": 8, "حضور ومعرض أعمال": 8 }, branches: 6, style: "كافيه مختص بمحاصيل وطلب سريع" },
  "cafe-layl": { words: ["ليلي", "ليل", "سهر", "هادي", "هادئ", "جلسات", "خارجيه", "شاي", "قهوه عربيه", "حلا", "موسيقى", "دراسه", "شغل", "لابتوب", "كرك", "شاهي"],
    needs: { "حجز": 10, "طلبات أونلاين": 8, "منيو/قائمة": 8, "حضور ومعرض أعمال": 6 }, style: "مقهى ليلي هادئ وجلسات" },
  "lawz-bakery": { words: ["مخبز", "خبز", "كرواسون", "كيك", "حلويات", "حلا", "معمول", "معجنات", "فطائر", "مناسبات", "طلب مسبق", "صباحي", "فطور", "تشيز كيك", "دونات", "سينابون", "تمر"],
    needs: { "طلبات أونلاين": 12, "توصيل واستلام": 8, "منيو/قائمة": 8, "متجر وسلة شراء": 6 }, style: "مخبوزات وحلويات وطلب مسبق" },
  "dar-anaqa": { words: ["ملابس", "ازياء", "عبايات", "عبايه", "بوتيك", "فساتين", "ثياب", "شماغ", "احذيه", "شنط", "اكسسوارات", "مقاسات", "الوان", "رجالي", "نسائي", "اطفال", "عطور", "براند", "فستان", "ثوب"],
    needs: { "متجر وسلة شراء": 16, "توصيل واستلام": 8, "حضور ومعرض أعمال": 6 }, style: "متجر أزياء بمقاسات وألوان وسلة" },
  "souq-alkhayr": { words: ["بقاله", "سوبرماركت", "مقاضي", "تموينات", "خضار", "فواكه", "لحوم", "البان", "مشروبات", "منظفات", "استهلاكيه", "توصيل سريع", "سوبر ماركت", "ميني ماركت"],
    needs: { "متجر وسلة شراء": 14, "توصيل واستلام": 16, "طلبات أونلاين": 10 }, branches: 8, style: "سوبرماركت بتوصيل سريع" },
  "ward-wa-hadaya": { words: ["ورد", "ورود", "زهور", "هدايا", "هديه", "باقات", "بوكيه", "تغليف", "شوكولاته", "زواج", "ميلاد", "مناسبه", "بطاقه اهداء", "تنسيق", "جوري"],
    needs: { "متجر وسلة شراء": 14, "توصيل واستلام": 14, "طلبات أونلاين": 8 }, style: "باقات ورد وهدايا وتوصيل اليوم" },
};

const normLite = (s) => String(s || "").toLowerCase()
  .replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d))
  .replace(/[إأآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي")
  .replace(/ؤ/g, "و").replace(/ئ/g, "ي")
  .replace(/[ً-ٰٟـ]/g, "")
  .replace(/[؟?!.,،؛:()«»"'`|/\\_-]/g, " ")
  .replace(/(.)\1{2,}/g, "$1$1")
  .replace(/\s+/g, " ").trim();

// كلمات الملفات مطبّعة مرة وحدة عند التحميل (مو كل مطابقة)
for (const p of Object.values(PROFILES)) p.wordsN = p.words.map(normLite);

// مطابقة بحدود كلمة: «رز» ما يلقط داخل كلمة ثانية، والبادئات والضمائر مقبولة
const tokenForms = (w) => {
  const out = new Set([w]);
  const bare = w.replace(/^(ال|بال|لل|وبال)/, "").replace(/^[وبفل](?=\S{3,})/, "");
  out.add(bare);
  out.add(bare.replace(/(نا|كم|هم|ها|ي)$/, (m) => (bare.length - m.length >= 3 ? "" : m)));
  return out;
};

// info: { cat, needs[], need, branches, city, matchText } — matchText كل كلام الزبون
export function matchDemos(info = {}) {
  const rawText = normLite(info.matchText || "");
  // حذف المنفي: «ما أبغى حجز» / «بدون توصيل» لا يرفعان نموذجًا
  const tokens = rawText.split(" ").filter(Boolean);
  const NEG = new Set(["ما", "مو", "مب", "مش", "بدون", "لا", "ليس"]);
  const negated = new Set();
  tokens.forEach((w, i) => {
    if (!NEG.has(w)) return;
    for (let j = i + 1; j <= Math.min(i + 3, tokens.length - 1); j++) {
      if (["ابغي", "ابي", "عندي"].includes(tokens[j])) continue;
      negated.add(tokens[j]); break;
    }
  });
  const forms = new Set();
  for (const w of tokens) if (!negated.has(w)) for (const f of tokenForms(w)) forms.add(f);
  const text = " " + tokens.filter((w) => !negated.has(w)).join(" ") + " ";
  const needs = (info.needs?.length ? info.needs : (info.need ? info.need.split(" + ") : []))
    .filter((n) => ![...negated].some((x) => normLite(n).includes(x)));
  const branchN = parseInt(info.branches, 10) || (info.branches === "3+" ? 3 : 0);
  const scored = visibleDemos.map((d) => {
    const p = PROFILES[d.slug] || { words: [], wordsN: [], needs: {} };
    let score = 0; const why = [];
    // الفئة حارس: نموذج من فئة ثانية ما يغلب نموذج نشاط الزبون بكلمات عابرة
    if (info.cat && d.category === info.cat) { score += 40; why.push(`لأنه ${d.category} مثل نشاطك`); }
    else if (info.cat) score -= 30;
    const hitIdx = [];
    p.wordsN.forEach((w, i) => {
      if (w.includes(" ") ? text.includes(" " + w + " ") || text.includes(w) : forms.has(w)) hitIdx.push(i);
    });
    // إزالة الكلمة المحتواة في عبارة أطول أصابت (قهوه داخل قهوه مختصه)
    const hitWords = hitIdx.map((i) => p.words[i])
      .filter((w, i, a) => !a.some((o, j) => j !== i && normLite(o).length > normLite(w).length && normLite(o).includes(normLite(w).replace(/ه$/, ""))));
    if (hitWords.length) { score += Math.min(36, hitWords.length * 12); why.push(`وفيه ${hitWords.slice(0, 2).join(" و")} مثل ما طلبت`); }
    let needScore = 0;
    for (const n of needs) needScore += p.needs[n] || 0;
    if (needScore) { score += needScore; why.push(`ويناسب ${needs.slice(0, 2).join(" و")}`); }
    if (branchN >= 2 && p.branches) { score += p.branches; why.push("ومبني على فروع مربوطة"); }
    return { slug: d.slug, name: d.name, category: d.category, tag: d.tag, desc: d.desc,
      image: d.slug === "cafe-rukn" ? "/oat-hero.jpg" : d.image, to: demoRoute(d.slug),
      score, style: p.style, why: why.slice(0, 3) };
  }).sort((a, b) => b.score - a.score || a.slug.localeCompare(b.slug));
  const top = scored[0], alt = scored[1];
  const reason = top.why.length
    ? `اخترت لك «${top.name}» ${top.why.join("، ")}.`
    : `اخترت لك «${top.name}» لأنه الأقرب لطلبك: ${top.style}.`;
  return { top: { ...top, reason }, alt: alt && alt.score >= top.score - 18 ? alt : null, scored };
}
