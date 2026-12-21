import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Bot, MessageCircle, Send, Sparkles, X } from "lucide-react";
import { visibleDemos, waLink } from "./data.js";

// مساعد تكوين الذكي — محرك ردود محلي فوري بمعرفة من بيانات الموقع الحقيقية.
// لا مفاتيح ولا تكلفة. قابل للتوسع: استبدل brain() بنداء API لاحقًا مع بقاء الواجهة.
// يقود الزبون بأسئلة تأهيلية: نوع النشاط ← الفروع ← وش يحتاج ← النموذج والباقة والطلب.

const norm = (s) => String(s || "").toLowerCase()
  .replace(/[\u064B-\u0652\u0640]/g, "")
  .replace(/[إأآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي")
  .replace(/[؟?!.,،؛:()«»"']/g, " ").replace(/\s+/g, " ").trim();

const CATS = [
  { id: "مطعم", keys: ["مطعم", "اكل", "شاورما", "برجر", "مندي", "وجبات", "ماكولات"],
    demo: "dar-shawarma", plan: "الاحترافية",
    pitch: "عميلك جوعان الآن، ما راح ينتظر ردك على واتساب. بالموقع يشوف المنيو والسعر ويطلب بضغطة، وكل فرع مربوط وكل طلب محسوب: تعرف أي فرع يبيع وأي فرع نايم." },
  { id: "كافيه", keys: ["كافيه", "قهوه", "مقهي", "كوفي", "حلويات وقهوه"],
    demo: "cafe-rukn", plan: "الاحترافية",
    pitch: "عميلك يطلب قهوته قبل ما يوصل ويحجز ركنه، بدون طابور وبدون انتظار رد. وكل طلب محسوب على فرعه." },
  { id: "مخبز", keys: ["مخبز", "خبز", "كيك", "معجنات", "حلويات"],
    demo: "lawz-bakery", plan: "الاحترافية",
    pitch: "عميلك يطلب من الفرن إلى العلبة وهو دافئ، قبل ما يخلص. طلب مسبق للمناسبات وكل طلب محسوب." },
  { id: "ملابس", keys: ["ملابس", "ازياء", "بوتيك", "عبايات", "احذيه", "شنط"],
    demo: "dar-anaqa", plan: "المتجر",
    pitch: "عميلك يشتري الطقم كامل، مو قطعة وحدة: يختار المقاس واللون ويضيف الإطلالة كاملة بضغطة." },
  { id: "بقالة", keys: ["بقاله", "سوبر", "ماركت", "مقاضي", "تموينات", "خضار"],
    demo: "souq-alkhayr", plan: "المتجر",
    pitch: "مقاضي عميلك على الطريق: بديل إذا خلص صنف، موعد توصيل من أقرب فرع، والسعر النهائي واضح من البداية." },
  { id: "ورود", keys: ["ورود", "ورد", "زهور", "هدايا", "باقات"],
    demo: "ward-wa-hadaya", plan: "المتجر",
    pitch: "باقة تُنسّق قدامه، بطاقة إهداء باسمه، وتوصل اليوم. هدية ما تنتظر رد واتساب." },
];
const NEEDS = [
  { id: "طلبات أونلاين", keys: ["طلبات", "طلب", "توصيل", "استلام"] },
  { id: "حجز", keys: ["حجز", "طاوله", "موعد"] },
  { id: "متجر وسلة شراء", keys: ["متجر", "سله", "بيع", "شراء", "منتجات"] },
  { id: "حضور ومعرض أعمال", keys: ["حضور", "معرض", "تعريفي", "صفحه"] },
];
const PLANS = {
  "الانطلاقة": "صفحة رئيسية غنية، معرض أعمال أو قائمة خدمات، نموذج طلب يصلك مباشرة، ربط واتساب وإنستغرام، وتصميم متجاوب مع الجوال.",
  "الاحترافية": "كل مزايا الانطلاقة، وكل فرع مربوط وكل طلب محسوب، طلبات كل فرع وحالاتها ظاهرة لك، وحجز أو طلب أونلاين.",
  "المتجر": "كل مزايا الاحترافية، منتجات وسلة شراء وفلاتر، إدارة منتجات وأسعار، عروض وكوبونات، وتقارير طلبات ومبيعات.",
};
const demoName = (slug) => visibleDemos.find((d) => d.slug === slug)?.name || slug;

const has = (t, keys) => keys.some((k) => t.includes(norm(k)));
const findCat = (t) => CATS.find((c) => has(t, c.keys));

// حالة التأهيل: cat → branches → need → city → done
// كل سؤال له أكثر من صيغة رد تتناوب، فلا يكرر المساعد نفس الجملة.
// لا سعر ولا مدة محددة أبدًا: تقريبًا وحسب المشروع، ثم عرض سعر من صاحب تكوين.
function brain(raw, ctx) {
  const t = norm(raw);
  const next = { ...ctx, counts: { ...(ctx.counts || {}) }, topics: [...(ctx.topics || [])] };
  const pick = (key, arr) => { const i = next.counts[key] || 0; next.counts[key] = i + 1; return arr[i % arr.length]; };
  const topic = (x) => { if (!next.topics.includes(x)) next.topics.push(x); };
  const cat = findCat(t);
  if (cat) next.cat = cat.id;
  const num = t.match(/\d+/);
  if (/فرع|فروع/.test(t) && num) next.branches = String(Math.min(999, parseInt(num[0], 10) || 1));
  else if (/فرع واحد|فرع بس|واحد/.test(t) && ctx.step === "branches") next.branches = "1";
  const need = NEEDS.find((n) => has(t, n.keys));
  if (need && ctx.step === "need") next.need = need.id;

  const summaryText = () => [
    "السلام عليكم، أنا عميل من موقع تكوين وخلّصت المحادثة مع المساعد الذكي 👑",
    next.cat && `• نوع النشاط: ${next.cat}`,
    next.branches && `• عدد الفروع: ${next.branches}`,
    next.city && `• المدينة: ${next.city}`,
    next.need && `• أهم شي أحتاجه: ${next.need}`,
    next.plan && `• الباقة المقترحة لي: ${next.plan}`,
    next.topics.length && `• سألت المساعد عن: ${next.topics.join("، ")}`,
    "أبغى عرض سعر تقريبي ومدة تقريبية حسب مشروعي.",
  ].filter(Boolean).join("\n");
  const finalAction = () => ({ label: "أرسل الملخص لتكوين واتساب", href: waLink(summaryText()), final: true });
  const withFinal = (actions = []) => ctx.step === "done" || next.step === "done" ? [...actions, finalAction()] : actions;
  const R = (text, extra = {}) => ({ text, ...extra, ctx: { ...next, ...(extra.ctx || {}) } });

  const askBranches = () => R(pick("branches", [
    `تمام، ${next.cat} 👑 كم فرع عندك؟`,
    `اختيار موفق. ${next.cat} وكل فرع مربوط وكل طلب محسوب. كم فرع عندك الحين؟`,
    `حلو. عشان أضبط لك الاقتراح: كم فرع لنشاطك؟`,
  ]), { chips: ["فرع واحد", "فرعين", "3 فروع أو أكثر"], ctx: { step: "branches" } });
  const askNeed = () => R(pick("need", [
    "وش أهم شي تحتاجه بالموقع؟",
    "تمام. وش أولويتك: طلبات، حجز، متجر وسلة، ولا حضور يعرض شغلك؟",
    "وصلت. وش الشي اللي لو ضبطناه بيفرق معك أكثر؟",
  ]), { chips: NEEDS.map((n) => n.id), ctx: { step: "need" } });
  const askCity = () => R(pick("city", [
    "آخر سؤال: وش مدينتك؟",
    "قربنا نخلص 👑 نشاطك بأي مدينة؟",
    "تمام، وين موقع نشاطك؟ اكتب المدينة أو اختر:",
  ]), { chips: ["الرياض", "جدة", "الدمام", "مدينة ثانية"], ctx: { step: "city" } });
  const recommend = () => {
    const c = CATS.find((x) => x.id === next.cat) || CATS[0];
    next.plan = next.need === "متجر وسلة شراء" ? "المتجر"
      : next.need === "حضور ومعرض أعمال" && (!next.branches || next.branches === "1") ? "الانطلاقة" : c.plan;
    next.step = "done";
    const head = pick("done", [
      "خلصنا 👑 هذا ملخص محادثتنا:",
      "تمام، جهّزت لك الملخص 👑",
      "وصلنا للنهاية، وهذا اللي فهمته منك:",
    ]);
    return R(`${head}\n• النشاط: ${c.id}${next.branches ? ` · الفروع: ${next.branches}` : ""}${next.city ? ` · المدينة: ${next.city}` : ""}\n• تحتاج: ${next.need || "موقعًا يبيع عنك"}\n• الأنسب لك تقريبًا: باقة «${next.plan}» — ${PLANS[next.plan]}\n\n${c.pitch}\n\nالسعر والمدة تقريبًا حسب حجم مشروعك وفروعك، ما نرمي رقمًا عشوائيًا. اضغط الزر الأخضر تحت وبيوصل ملخصك كاملًا لصاحب تكوين واتساب، ويرجع لك بعرض سعر واضح.`,
      { actions: [{ label: `جرّب نموذج ${c.id}`, to: `/demo/${c.demo}` }, finalAction()],
        chips: ["كم السعر تقريبًا؟", "كم المدة تقريبًا؟", "عندي سؤال ثاني"] });
  };

  // تدفق التأهيل أولًا إذا كنا وسطه
  if (ctx.step === "cat" && next.cat) return askBranches();
  if (ctx.step === "branches" && (next.branches || /فرعين/.test(t))) {
    if (/فرعين/.test(t)) next.branches = "2";
    if (/اكثر|٣|3/.test(t)) next.branches = "3+";
    return askNeed();
  }
  if (ctx.step === "need" && next.need) return askCity();
  if (ctx.step === "city") {
    next.city = /مدينه ثانيه|تخطي/.test(t) ? "" : String(raw).trim().slice(0, 40);
    return recommend();
  }
  if (ctx.step === "done" && has(t, ["ارسل", "تمام", "خلاص", "جاهز", "ابدا", "نبدا"]))
    return R(pick("send", [
      "أبشر 👑 اضغط الزر الأخضر وبيوصل ملخص محادثتنا كاملًا لصاحب تكوين واتساب.",
      "تمام. خطوة وحدة بس: الزر الأخضر تحت يرسل ملخصك جاهزًا، ما تحتاج تكتب شي.",
      "جاهز. ملخصك مكتوب، اضغط الإرسال وبيوصله على طول.",
    ]), { actions: [finalAction()] });

  // ردود الاعتراضات — أكثر من صيغة لكل اعتراض
  if (has(t, ["انستقرام", "انستغرام"]) && has(t, ["يكفي", "عندي", "بس", "كافي"])) { topic("إنستغرام يكفي؟");
    return R(pick("insta", [
      "إنستغرام يعرض، والموقع يبيع. عميلك بالإنستغرام يسأل وينتظر ردك، وبالموقع يشوف السعر ويطلب بضغطة حتى وأنت نايم. وكل فرع مربوط، وكل طلب محسوب.",
      "حسابك يجلب العميل، بس وين يطلب؟ إذا انتظر ردك راح لمنافسك. الموقع يمسكه بضغطة وحدة، وطلب كل فرع محسوب عندك.",
      "إنستغرام واجهة، مو متجر. الموقع يكملها: منيو وسعر وطلب وتتبع، بدون ما ترد على كل رسالة.",
    ]), { actions: withFinal([{ label: "جرّب نموذج نشاطك", to: "/#gallery" }]), chips: CATS.map((c) => c.id), ctx: { step: ctx.step === "done" ? "done" : "cat" } }); }
  if (has(t, ["عندي موقع", "موقعي جاهز", "عندي ويب"])) { topic("عندي موقع");
    return R(pick("havesite", [
      "ممتاز. سؤال واحد: موقعك يعرفك أي فرع باع وأي فرع نايم؟ عندنا كل فرع مربوط وكل طلب محسوب. جرّب نموذج نشاطك وقارن بنفسك.",
      "حلو، قارن بنفسك: هل طلبات كل فرع عندك محسوبة وواضحة؟ هذا قلب شغلنا. شوف النموذج واحكم.",
      "وجود موقع بداية طيبة. الفرق عندنا إن الطلب ما يضيع بين الرسائل، وكل فرع له حسابه. جرّب وقارن.",
    ]), { actions: withFinal([{ label: "جرّب النموذج", to: "/#gallery" }]) }); }
  if (has(t, ["ما احتاج", "ماحتاج", "زبائني يجوني", "عملائي يجوني", "ما ابغى موقع"])) { topic("ما أحتاج موقع");
    return R(pick("noneed", [
      "زبائنك يجونك الحين، بس كم واحد راح لمنافسك لأنه طلب منه بضغطة؟ الموقع يمسك العميل اللي ما ينتظر رد.",
      "اللي يجونك تعرفهم، واللي راحوا ما شفتهم. الموقع يفتح لك باب العميل المستعجل اللي يطلب الحين.",
      "ممكن ما تحتاجه اليوم، بس عميلك صار يطلب من جواله. خلّ بابك مفتوح له بضغطة وحدة.",
    ]), { actions: withFinal([{ label: "شوف نموذج نشاطك", to: "/#gallery" }]), chips: CATS.map((c) => c.id), ctx: { step: ctx.step === "done" ? "done" : "cat" } }); }
  if (has(t, ["اعدل بنفسي", "تعديل", "اغير الاسعار", "اضيف منتجات"])) { topic("التعديل بعد التسليم");
    return R(pick("edit", [
      "نضبط لك التعديلات بالطريقة اللي تناسبك، ونتفق عليها قبل ما نبدأ، بدون مفاجآت.",
      "تقدر تعدّل أو نعدّل عنك، حسب ما نتفق عليه من البداية. المهم ما تنترك لحالك بعد التسليم.",
      "التعديلات جزء من الاتفاق من أول يوم: وش تقدر تغيّره بنفسك ووش نسويه لك، كل شي واضح.",
    ]), { actions: withFinal() }); }
  if (has(t, ["دومين", "استضافه", "نطاق", "رابط خاص"])) { topic("الدومين والاستضافة");
    return R(pick("domain", [
      "نوضح لك كل التكاليف تقريبًا من البداية في عرض السعر، ما فيه مبلغ يطلع بعدين.",
      "الدومين والاستضافة تنحسب ضمن عرضك من الأول، بدون مفاجآت بعد الاتفاق.",
      "كل شي مكتوب بعرض السعر قبل ما تبدأ، بما فيه الدومين والاستضافة.",
    ]), { actions: withFinal() }); }
  if (has(t, ["اثق", "شغل سابق", "اعمالكم", "سابقه", "ضمان", "نصب"])) { topic("الثقة والشغل السابق");
    return R(pick("trust", [
      `لا تصدق كلامنا، جرّب بنفسك: عندنا ${visibleDemos.length} نماذج حية، تصفح واطلب كأنك عميل. هذا شغلنا قدامك.`,
      "أقوى دليل قدامك: النماذج الحية. ادخل واطلب وجرّب السلة والتتبع، وبعدها احكم.",
      "ما نطلبك تثق بالكلام. شغلنا معروض حيًا، جرّبه من جوالك كأنك عميل حقيقي.",
    ]), { actions: withFinal([{ label: "تصفح النماذج", to: "/#gallery" }]) }); }
  if (has(t, ["جوال", "موبايل", "تلفون", "ايفون", "اندرويد"])) { topic("يشتغل على الجوال؟");
    return R(pick("mobile", [
      "مصمم للجوال أولًا، لأن عميلك يطلب من جواله. افتح أي نموذج من جوالك وجرّب الطلب بنفسك.",
      "أكيد، الجوال هو الأساس عندنا: بطاقات صغيرة مرتبة وطلب بضغطة. جرّب نموذجًا من جوالك الحين.",
      "يشتغل وينضبط على الجوال قبل الكمبيوتر، لأن أغلب طلبات عملائك منه.",
    ]), { actions: withFinal([{ label: "جرّب نموذج", to: "/#gallery" }]) }); }
  if (has(t, ["نشاطي غير", "مو من السته", "نشاط ثاني", "غير اللي عندكم"])) { topic("نشاط خارج الستة");
    return R(pick("other", [
      "حاليًا تخصصنا: مطعم، كافيه، مخبز، ملابس، بقالة، ورود. اكتب نشاطك هنا وبيوصل مع ملخصك، ونشوف وش نقدر نسوي لك.",
      "تركيزنا على ست فئات عشان نتقنها. قل لي نشاطك، ويوصله صاحب تكوين مع ملخص المحادثة.",
    ]), { actions: withFinal() }); }

  if (has(t, ["سلام", "هلا", "مرحبا", "اهلا", "صباح", "مساء"]))
    return R(pick("hello", [
      "هلا فيك بتكوين 👑 نصمم مواقع تبيع عنك. عشان أدلّك على الأنسب: وش نوع نشاطك؟",
      "يا هلا 👑 أنا مساعد تكوين. قل لي نشاطك وأرشّح لك النموذج والباقة المناسبة تقريبًا.",
      "نورت تكوين. وش نشاطك؟ مطعم، كافيه، مخبز، ملابس، بقالة، ولا ورود؟",
    ]), { chips: CATS.map((c) => c.id), ctx: { step: ctx.step === "done" ? "done" : "cat" } });
  if (has(t, ["غالي", "مكلف", "خصم"])) { topic("السعر");
    return R(pick("expensive", [
      "الغالي هو العميل اللي يروح لمنافسك كل يوم. السعر تقريبًا حسب نشاطك وفروعك وحجم موقعك، ويرجع لك صاحب تكوين بعرض واضح بدون التزام.",
      "ما نقارن برقم عشوائي. قل لي نشاطك وفروعك، وملخصك يوصل ويجيك عرض سعر تقريبي يناسب مشروعك.",
      "قارنها بتكلفة طلبات تضيع بالرسائل. عرض السعر تقريبي حسب مشروعك، وبعدها قرر براحتك.",
    ]), { actions: withFinal(), chips: ctx.step === "done" ? ["أرسل الملخص"] : CATS.map((c) => c.id), ctx: { step: ctx.step === "done" ? "done" : "cat" } }); }
  if (has(t, ["سعر", "كم يكلف", "تكلفه", "بكم", "اسعار", "عرض"])) { topic("السعر");
    return R(pick("price", [
      "السعر تقريبًا حسب نشاطك وعدد فروعك وحجم موقعك، ما نعطي رقمًا محددًا يضلّلك. عندنا 3 باقات: الانطلاقة، الاحترافية، والمتجر. كمّل معي سؤالين وملخصك يوصل لصاحب تكوين ويرجع لك بعرض سعر واضح.",
      "تقريبًا يختلف من مشروع لمشروع: فرع واحد غير فروع كثيرة، ومتجر غير صفحة تعريفية. جاوبني عن نشاطك وفروعك وأجهّز ملخصك لعرض سعر دقيق.",
      "ما فيه سعر واحد للكل. الأنسب تقريبًا نحدده من نشاطك وحاجتك، والسعر النهائي يوصلك بعرض واضح بعد ما يوصل ملخصك.",
    ]), { actions: withFinal(), chips: ctx.step === "done" ? ["أرسل الملخص"] : CATS.map((c) => c.id), ctx: { step: ctx.step === "done" ? "done" : "cat" } }); }
  if (has(t, ["وقت", "مده", "كم يوم", "متى يجهز", "سرعه التنفيذ", "تسليم"])) { topic("المدة");
    return R(pick("duration", [
      "المدة تقريبًا حسب حجم موقعك وعدد فروعك ومنتجاتك، ما نعدك برقم محدد قبل ما نشوف مشروعك. ملخصك يوصل لصاحب تكوين ويرجع لك بالمدة والسعر تقريبًا معًا.",
      "تقريبًا تختلف: موقع تعريفي غير متجر بمنتجات كثيرة وفروع. كمّل الأسئلة وبيوصلك تقدير يناسب مشروعك فعلًا.",
      "ما نرمي مدة عشوائية. بعد ملخصك يجيك تقدير تقريبي واضح للمدة والسعر حسب حجم شغلك.",
    ]), { actions: withFinal(), chips: ctx.step === "done" ? ["أرسل الملخص"] : CATS.map((c) => c.id), ctx: { step: ctx.step === "done" ? "done" : "cat" } }); }
  if (has(t, ["باقه", "باقات", "انطلاقه", "احترافيه"]) || (t.includes("متجر") && ctx.step !== "need"))
    return R(pick("plans", [
      Object.entries(PLANS).map(([n, d]) => `باقة ${n}: ${d}`).join("\n\n") + "\n\nوش نوع نشاطك عشان أقولك أيها تناسبك تقريبًا؟",
      "عندنا ثلاث باقات: الانطلاقة للحضور، الاحترافية للفروع والطلبات، والمتجر للبيع والسلة. وش نشاطك وأرشّح لك الأنسب؟",
    ]), { actions: withFinal(), chips: CATS.map((c) => c.id), ctx: { step: ctx.step === "done" ? "done" : "cat" } });
  if (has(t, ["نموذج", "نماذج", "مثال", "امثله", "شوف", "اجرب", "تجربه"]))
    return R(pick("demos", [
      `عندنا ${visibleDemos.length} نماذج حية في 6 فئات: مطعم، كافيه، مخبز، ملابس، بقالة، ورود. كل نموذج متجر كامل: تصفح، سلة، فروع، وتتبع طلب. وش نشاطك وأفتح لك نموذجه؟`,
      "النماذج حية وتشتغل كمتاجر حقيقية، مو صور. اختر نشاطك وجرّب الطلب بنفسك.",
      `جرّب بنفسك: ${visibleDemos.length} نماذج بست فئات، سلة وفروع وتتبع. وش أقرب نشاط لك؟`,
    ]), { actions: withFinal([{ label: "تصفح كل النماذج", to: "/#gallery" }]), chips: CATS.map((c) => c.id), ctx: { step: ctx.step === "done" ? "done" : "cat" } });
  if (has(t, ["واتساب", "تواصل", "رقم", "اتصال", "اكلم", "بشري", "موظف", "انسان"]))
    return R(pick("human", [
      "أكيد، وملخص محادثتنا بيوصله معك عشان ما تعيد الكلام. اضغط الزر الأخضر إذا خلصنا، أو كمّل سؤالين وأجهّزه لك كاملًا.",
      "صاحب تكوين نفسه بيرد عليك واتساب. خلّني أجهّز ملخصك أول عشان توصله الصورة كاملة.",
    ]), { actions: withFinal(), chips: ctx.step === "done" ? ["أرسل الملخص"] : CATS.map((c) => c.id), ctx: { step: ctx.step === "done" ? "done" : "cat" } });
  if (has(t, ["طلب", "اطلب", "ابغى موقع", "ابي موقع", "اشترك", "سجل"]))
    return R(pick("order", [
      "أبشر 👑 عشان أجهّز لك الطلب صح ويوصل ملخصك كاملًا: وش نوع نشاطك؟",
      "تمام، نبدأ. قل لي نشاطك، وبعده فروعك وحاجتك، والملخص يوصل جاهزًا.",
    ]), { chips: CATS.map((c) => c.id), ctx: { step: "cat" } });
  if (has(t, ["فرع", "فروع"]))
    return R(pick("branchespitch", [
      "هذا قلب شغلنا: كل فرع مربوط، وكل طلب محسوب. تعرف أي فرع يبيع وأي فرع نايم. كم فرع عندك ووش نشاطك؟",
      "فروعك ما تضيع بين الرسائل: طلب كل فرع محسوب وواضح عندك. وش نشاطك وكم فرع؟",
    ]), { actions: withFinal(), chips: CATS.map((c) => c.id), ctx: { step: ctx.step === "done" ? "done" : "cat" } });
  if (has(t, ["دفع", "مدى", "ابل باي", "فيزا", "تقسيط", "كاش"])) { topic("طرق الدفع");
    return R(pick("pay", [
      "موقعك يقدر يستقبل الدفع بالطريقة اللي تناسب عملاءك: عند الاستلام، مدى، Apple Pay وغيرها حسب بوابة الدفع. تفاصيلها تنضبط معك عند الطلب وتوصل مع ملخصك.",
      "طرق الدفع تنضبط حسب نشاطك وعملائك، من الاستلام إلى مدى وApple Pay. سجّلتها بسؤالك وبتوصل مع الملخص.",
    ]), { actions: withFinal(), chips: ["كم السعر تقريبًا؟", "أبغى أطلب"] }); }
  if (has(t, ["تيك توك", "سوشيال"]))
    return R(pick("social", [
      "نربط موقعك بواتساب وإنستغرام، وعميلك يطلب من الموقع مباشرة بدل ما ينتظر رد الرسائل. وش نوع نشاطك؟",
      "حساباتك تجلب العميل والموقع يبيع له. وش نشاطك عشان أرشّح لك نموذجه؟",
    ]), { chips: CATS.map((c) => c.id), ctx: { step: ctx.step === "done" ? "done" : "cat" } });
  if (has(t, ["شكرا", "يعطيك العافيه", "حلو", "ممتاز"]))
    return R(pick("thanks", [
      "العفو 👑 إذا جاهز، أرسل ملخصك بالزر الأخضر وبيوصل لصاحب تكوين كاملًا.",
      "تسلم. خطوتك الجاية وحدة: إرسال الملخص واتساب، ويرجع لك بعرض تقريبي واضح.",
    ]), { actions: withFinal() });
  if (next.cat && !ctx.cat) return askBranches();
  return R(pick("fallback", [
    "أقدر أدلّك على النموذج والباقة المناسبة تقريبًا، وأجاوب عن السعر والمدة والفروع. وش نوع نشاطك؟",
    "سؤالك بيوصله صاحب تكوين مع ملخصك. عشان أكمله: وش نشاطك؟",
    "تمام، خلّنا نرتّبها: نشاطك مطعم، كافيه، مخبز، ملابس، بقالة، ولا ورود؟",
  ]), { chips: CATS.map((c) => c.id), actions: withFinal(), ctx: { step: ctx.step === "done" ? "done" : "cat" } });
}

const HELLO = { from: "bot", text: "هلا فيك بتكوين 👑 أنا مساعدك الذكي، أرد عليك فورًا. وش نوع نشاطك عشان أدلّك على النموذج والباقة المناسبة؟",
  chips: CATS.map((c) => c.id) };

export default function Assistant() {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState([HELLO]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const ctxRef = useRef({ step: "cat" });
  const listRef = useRef(null);
  const loc = useLocation();
  useEffect(() => { listRef.current?.scrollTo({ top: 1e9, behavior: "smooth" }); }, [msgs, typing, open]);
  useEffect(() => { setOpen(false); }, [loc.pathname]);

  const send = (raw) => {
    const text = String(raw || "").trim();
    if (!text || typing) return;
    setMsgs((m) => [...m, { from: "me", text }]);
    setInput(""); setTyping(true);
    const r = brain(text, ctxRef.current);
    if (r.ctx) ctxRef.current = r.ctx;
    setTimeout(() => {
      setTyping(false);
      setMsgs((m) => [...m, { from: "bot", text: r.text, chips: r.chips, actions: r.actions }]);
      navigator.vibrate?.(12);
    }, 650 + Math.random() * 500);
  };

  return (<>
    <button className="ai-fab" onClick={() => setOpen(!open)} aria-label="مساعد تكوين الذكي" aria-expanded={open}>
      {open ? <X size={24} /> : <Bot size={26} />}
      {!open && <span>اسألني</span>}
    </button>
    {open && (
      <section className="ai-chat" role="dialog" aria-label="مساعد تكوين الذكي">
        <header className="ai-head">
          <span className="ai-avatar"><Sparkles size={20} /></span>
          <span><b>مساعد تكوين الذكي</b><small>يرد فورًا · كل فرع مربوط، وكل طلب محسوب</small></span>
          <button onClick={() => setOpen(false)} aria-label="إغلاق"><X size={20} /></button>
        </header>
        <div className="ai-list" ref={listRef}>
          {msgs.map((m, i) => (
            <div key={i} className={`ai-msg ${m.from}`}>
              <p>{m.text}</p>
              {m.actions && <span className="ai-actions">
                {m.actions.map((a) => a.to
                  ? <Link key={a.label} to={a.to} onClick={() => setOpen(false)}>{a.label}</Link>
                  : <a key={a.label} className={a.final ? "ai-final" : undefined} href={a.href} target="_blank" rel="noreferrer"><MessageCircle size={15} /> {a.label}</a>)}
              </span>}
              {m.chips && i === msgs.length - 1 && !typing && (
                <span className="ai-chips">{m.chips.map((c) =>
                  <button key={c} onClick={() => send(c)}>{c}</button>)}</span>)}
            </div>))}
          {typing && <div className="ai-msg bot ai-typing" aria-label="يكتب"><i /><i /><i /></div>}
        </div>
        <form className="ai-input" onSubmit={(e) => { e.preventDefault(); send(input); }}>
          <input value={input} maxLength={300} onChange={(e) => setInput(e.target.value.slice(0, 300))}
            placeholder="اكتب سؤالك… مثال: عندي مطعم" aria-label="رسالتك" enterKeyHint="send" />
          <button type="submit" aria-label="إرسال" disabled={!input.trim()}><Send size={19} /></button>
        </form>
      </section>)}
  </>);
}
