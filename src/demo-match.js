// مطابقة ذكية: يشوف وش طلب الزبون ويطلّع له النموذج الأقرب من النماذج العشرة.
// نقاط قرب لكل نموذج: الفئة + كلمات الأسلوب/الصنف + الحاجة + الفروع، مع سبب واضح.
import { visibleDemos } from "./data.js";

export const demoRoute = (slug) => (slug === "cafe-rukn" ? "/oat-ember" : `/demo/${slug}`);

// ملف كل نموذج: كلمات تدل عليه، حاجات يناسبها، وأسلوبه
const PROFILES = {
  "mazaq": { words: ["فاخر", "راقي", "عشاء", "مناسبات", "هادي", "هادئ", "رومانسي", "طاوله", "حجز", "موسمي", "شيف", "ذوق", "فاين", "fine dining", "سوشي", "باستا", "ايطالي", "فرنسي", "عالمي"],
    needs: { "حجز": 14, "طلبات أونلاين": 6, "منيو/قائمة": 8, "حضور ومعرض أعمال": 8 }, style: "عشاء راقٍ وحجز طاولة" },
  "dar-shawarma": { words: ["شاورما", "مشاوي", "مشويات", "كباب", "صاج", "ثوميه", "ساندويتش", "وجبات سريعه", "فروع", "سلسله", "استلام", "سياره", "درايف", "تتبع"],
    needs: { "طلبات أونلاين": 12, "توصيل واستلام": 14, "منيو/قائمة": 8 }, branches: 12, style: "شاورما ومشاوي بفروع وتتبع طلب" },
  "burger-house": { words: ["برجر", "برغر", "سماش", "بطاطس", "دجاج مقرمش", "بروستد", "وجبات سريعه", "فاست فود", "شبابي", "صاخب", "ميلك شيك"],
    needs: { "طلبات أونلاين": 12, "توصيل واستلام": 10, "منيو/قائمة": 8 }, style: "برجر سريع بهوية شبابية" },
  "mandi-aldar": { words: ["مندي", "مظبي", "حنيذ", "كبسه", "مضغوط", "رز", "لحم", "ولائم", "مناسبات", "عائلي", "جلسات", "يمني", "شعبي", "ذبائح", "بوفيه"],
    needs: { "طلبات أونلاين": 10, "توصيل واستلام": 8, "حجز": 8, "منيو/قائمة": 6 }, style: "مندي وولائم وجلسات عائلية" },
  "cafe-rukn": { words: ["مختصه", "مختص", "قهوه مختصه", "محاصيل", "محمصه", "باريستا", "تقطير", "v60", "اسبريسو", "لاتيه", "ماتشا", "سينمائي", "فاخر", "راقي", "هادي", "هادئ", "ركن"],
    needs: { "طلبات أونلاين": 12, "حجز": 6, "منيو/قائمة": 8, "حضور ومعرض أعمال": 8 }, branches: 6, style: "كافيه مختص بمحاصيل وطلب سريع" },
  "cafe-layl": { words: ["ليلي", "ليل", "سهر", "هادي", "هادئ", "جلسات", "خارجيه", "شاي", "قهوه عربيه", "حلا", "موسيقى", "دراسه", "شغل", "لابتوب"],
    needs: { "حجز": 10, "طلبات أونلاين": 8, "منيو/قائمة": 8, "حضور ومعرض أعمال": 6 }, style: "مقهى ليلي هادئ وجلسات" },
  "lawz-bakery": { words: ["مخبز", "خبز", "كرواسون", "كيك", "حلويات", "حلا", "معمول", "معجنات", "فطائر", "مناسبات", "طلب مسبق", "صباحي", "فطور"],
    needs: { "طلبات أونلاين": 12, "توصيل واستلام": 8, "منيو/قائمة": 8, "متجر وسلة شراء": 6 }, style: "مخبوزات وحلويات وطلب مسبق" },
  "dar-anaqa": { words: ["ملابس", "ازياء", "عبايات", "عبايه", "بوتيك", "فساتين", "ثياب", "شماغ", "احذيه", "شنط", "اكسسوارات", "مقاسات", "الوان", "رجالي", "نسائي", "اطفال", "عطور"],
    needs: { "متجر وسلة شراء": 16, "توصيل واستلام": 8, "حضور ومعرض أعمال": 6 }, style: "متجر أزياء بمقاسات وألوان وسلة" },
  "souq-alkhayr": { words: ["بقاله", "سوبرماركت", "مقاضي", "تموينات", "خضار", "فواكه", "لحوم", "البان", "مشروبات", "منظفات", "استهلاكيه", "توصيل سريع"],
    needs: { "متجر وسلة شراء": 14, "توصيل واستلام": 16, "طلبات أونلاين": 10 }, branches: 8, style: "سوبرماركت بتوصيل سريع" },
  "ward-wa-hadaya": { words: ["ورد", "ورود", "زهور", "هدايا", "هديه", "باقات", "بوكيه", "تغليف", "شوكولاته", "زواج", "ميلاد", "مناسبه", "بطاقه اهداء"],
    needs: { "متجر وسلة شراء": 14, "توصيل واستلام": 14, "طلبات أونلاين": 8 }, style: "باقات ورد وهدايا وتوصيل اليوم" },
};

const normLite = (s) => String(s || "").toLowerCase()
  .replace(/[إأآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي")
  .replace(/[ً-ٰٟـ]/g, "").replace(/\s+/g, " ");

// info: { cat, needs[], need, branches, city, matchText } — matchText كل كلام الزبون
export function matchDemos(info = {}) {
  const text = normLite(info.matchText || "");
  const needs = info.needs?.length ? info.needs : (info.need ? info.need.split(" + ") : []);
  const branchN = parseInt(info.branches, 10) || (info.branches === "3+" ? 3 : 0);
  const scored = visibleDemos.map((d) => {
    const p = PROFILES[d.slug] || { words: [], needs: {} };
    let score = 0; const why = [];
    if (info.cat && d.category === info.cat) { score += 40; why.push(`لأنه ${d.category} مثل نشاطك`); }
    const hitWords = p.words.filter((w) => text.includes(normLite(w)))
      .filter((w, i, a) => !a.some((o, j) => j !== i && normLite(o).length > normLite(w).length && normLite(o).includes(normLite(w).replace(/ه$/, ""))));
    if (hitWords.length) { score += Math.min(36, hitWords.length * 12); why.push(`وفيه ${hitWords.slice(0, 2).join(" و")} مثل ما طلبت`); }
    let needScore = 0;
    for (const n of needs) needScore += p.needs[n] || 0;
    if (needScore) { score += needScore; why.push(`ويناسب ${needs.slice(0, 2).join(" و")}`); }
    if (branchN >= 2 && p.branches) { score += p.branches; why.push("ومبني على فروع مربوطة"); }
    return { slug: d.slug, name: d.name, category: d.category, tag: d.tag, desc: d.desc,
      image: d.slug === "cafe-rukn" ? "/oat-hero.jpg" : d.image, to: demoRoute(d.slug),
      score, style: p.style, why };
  }).sort((a, b) => b.score - a.score);
  const top = scored[0], alt = scored[1];
  const reason = top.why.length
    ? `اخترت لك «${top.name}» ${top.why.join("، ")}.`
    : `اخترت لك «${top.name}» لأنه الأقرب لطلبك: ${top.style}.`;
  return { top: { ...top, reason }, alt: alt && alt.score >= top.score - 18 ? alt : null, scored };
}
