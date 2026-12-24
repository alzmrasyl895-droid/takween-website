// توليد قائمة مقاطع صوت المساعد الكامل + src/voice-data.js
// يشغّل المحرك فعليًا بكل الصيغ، ويجمع كل جملة ثابتة، ويضيف المقاطع التركيبية.
// الاستخدام: node scripts/voice-segments.mjs [out.json]
import { writeFileSync } from "node:fs";
import { brain, CATS, NEEDS, PLANS, CITIES, DISTRICTS } from "../src/assistant-brain.js";
import { visibleDemos } from "../src/data.js";
import { splitSentences, sentenceHash, normSentence } from "../src/voice-map.js";

const PICK_KEYS = ["about","agree","apology","later","app","askcat","bidea","booking","branches","bye","cart","city","complaint","cr","ownership","staff","notify","hours","delivery","demos","design","diff","domain","duration","edits","expensive","fallback","havesite","hello","human","idea","lang","menu","need","noneed","notime","othercat","pay","plans","price","reports","security","send","seo","social","speed","start","thanks","think","trust","whysite"];
const triggers = ["وش فكرة تكوين؟","كل فرع مربوط وش فايدته؟","ليش موقع وواتساب يكفي؟","كم السعر؟","كم المدة؟","وش الباقات؟","عندكم نماذج أجربها؟","كيف الدفع؟","وش السجل التجاري؟","ابي دومين خاص","فيه تطبيق؟","الموقع آمن من الاختراق؟","التعديلات بعد التسليم؟","فيه حجز طاولة؟","السلة والمنتجات والمقاسات؟","التوصيل وتتبع الطلب؟","القائمة والصور؟","التصميم والهوية والشعار؟","يظهر بقوقل؟","عندي انستقرام","تقارير الطلبات؟","فيه لغة انجليزي؟","الموقع سريع على الجوال؟","وش يميزكم عن غيركم؟","عندي موقع","ما احتاج موقع","بفكر واشاور","ما عندي وقت","سعركم غالي مره","عندي صالون حلاقة","عندي شكوى","كيف ابدا؟","وش الاتفاق والاسترجاع؟","الموقع ملكي باسمي؟","صلاحيات الموظفين والفروع؟","يوصلني تنبيه بالطلب؟","يطلب العميل بالليل؟","ابي اكلم صاحب تكوين واتساب","من انتم؟","اثق فيكم؟ وش اعمالكم؟","السلام عليكم","شكرا يعطيك العافية","مع السلامة","وش رايك بالطقس اليوم؟","عدّل معلومة","ابدأ من جديد","كم السعر وكيف الدفع وكم المدة؟","ارسل الملخص","شكر","شكرن","جزاك الله خير","معليش","آسف","بعدين","مو الحين","تمام","صباحو","مساءو","وش الأسعار؟","سوي لي موقع","شكرا كم السعر؟","في أمان الله","متى يجهز؟","وش يميزكم؟","وش تحتاجون مني؟","كيف انشا موقعي؟","يطلب العميل بالليل؟","ملكية الموقع؟","صلاحيات الموظفين؟","يوصلني تنبيه بالطلب؟","مدير الفرع؟","عندي محل ملابس"];
const texts = new Set();
const counts = (i) => Object.fromEntries(PICK_KEYS.map((k) => [k, i]));
for (let i = 0; i < 4; i++) for (const trig of triggers) {
  texts.add(brain(trig, { step: "cat", counts: counts(i) }).text);
  texts.add(brain(trig, { step: "done", cat: "كافيه", branches: "2", city: "الرياض", need: "طلبات أونلاين", needs: ["طلبات أونلاين"], counts: counts(i) }).text);
  texts.add(brain(trig, { step: "done", cat: "مطعم", branches: "3", city: "جدة", need: "حجز", needs: ["حجز"], counts: counts(i) }).text);
}
for (const c of CATS) {
  let ctx = { step: "cat" };
  for (const msg of [c.id, "فرعين", "طلبات أونلاين", "الرياض", "وريني أقرب نموذج", "غيّر شكل الصورة"]) {
    const r = brain(msg, ctx); ctx = r.ctx; texts.add(r.text);
  }
  for (let i = 0; i < 3; i++) {
    texts.add(brain(c.id, { step: "cat", counts: counts(i) }).text);
    texts.add(brain("فرع واحد", { step: "branches", cat: c.id, counts: counts(i) }).text);
    texts.add(brain("حجز", { step: "need", cat: c.id, branches: "1", counts: counts(i) }).text);
  }
}
for (const msg of ["عدّل النشاط", "عدّل الفروع", "عدّل الحاجة", "عدّل المدينة", "وريني شكل موقعي"])
  texts.add(brain(msg, { step: "done", cat: "كافيه", branches: "2", city: "الرياض", need: "حجز", needs: ["حجز"] }).text);

// جمل ثابتة يدوية (قوالب ديناميكية أجزاؤها الثابتة + استئناف التأهيل)
const manual = [
  "هلا فيك بتكوين 👑 أنا مساعدك الذكي، اسألني أي شي عن الموقع والفكرة والباقات والدفع والفروع، أو قل لي نشاطك وأدلّك على النموذج المناسب.",
  "هلا فيك بتكوين 👑 أنا أصيل، مساعدك الذكي، اسألني أي شي عن الموقع والفكرة والباقات والدفع والفروع، أو قل لي نشاطك وأدلّك على النموذج المناسب.",
  "جرّب النموذج تحت وشوف صورة معاينة باسمك ومدينتك وفروعك 👇 واضغط «أبغى مثله» وبيوصل ملخصك لصاحب تكوين واتساب.",
  "أقدر أجاوبك عن:", "العفو 👑", "تمام، اتفقنا 👑", "• فكرة تكوين والنماذج والباقات.", "• السعر والمدة تقريبًا والدفع والدومين.", "• التطبيق والأمان والفروع والحجز والسلة.",
  "ثلاث خطوات مرتبة:", "١) ملخص من هالمحادثة.", "٢) عرض سعر ومدة تقريبية واضحة.", "٣) بناء ومراجعة معك، ثم إطلاق موقعك.", "منك بس معلومات نشاطك وقائمتك.",
  "وش نوع نشاطك؟", "وش أهم شي تحتاجه بالموقع؟", "وش مدينتك؟",
  "أبشر 👑 قل لي نشاطك أول وأطلّع لك أقرب نموذج لطلبك وصورة معاينة تشبهه.",
  "آخر سؤال: وش مدينتك؟", "قربنا نخلص 👑 نشاطك بأي مدينة؟", "تمام، وين موقع نشاطك؟ اكتب المدينة أو اختر:",
  "تمام. وش أولويتك: طلبات، حجز، متجر وسلة، ولا حضور يعرض شغلك؟", "وصلت. وش الشي اللي لو ضبطناه بيفرق معك أكثر؟",
  "وش نوع نشاطك؟ مطعم، كافيه، مخبز، ملابس، بقالة، ولا ورود؟", "عشان أدلّك صح: وش نشاطك؟",
  "قل لي نشاطك وأرشّح لك النموذج والباقة المناسبة تقريبًا.", "حلو. عشان أضبط لك الاقتراح: كم فرع لنشاطك؟",
  ...CATS.map((c) => `وبالمناسبة، كم فرع عندك بـ${c.id}؟`),
  ...Object.values(PLANS),
  ...CATS.flatMap((c) => {
    const s = splitSentences(c.pitch);
    return [c.pitch, `وبما إن نشاطك ${c.id}: ${s[0]}`];
  }),
];
manual.forEach((t) => texts.add(t));

// استبعاد الجمل الديناميكية (تُنطق بالمقاطع التركيبية لا بجملة مسجلة)
const DYNAMIC = /فهمت عليك|اخترت لك|الأنسب لك تقريبًا باقة|وهذي صورة معاينة|تمام، عدّلتها|تمام، (مطعم|كافيه|مخبز|ملابس|بقالة|ورود) كم فرع|اختيار موفق\. (مطعم|كافيه|مخبز|ملابس|بقالة|ورود) وكل فرع|^(مطعم|كافيه|مخبز|ملابس|بقالة|ورود) وكل فرع مربوط|^أقرب نموذج لطلبك:|^ليش يفيدك؟$|^الخطوة التالية:$/;
const sentences = new Map();
for (const t of texts) for (const s of splitSentences(t)) {
  if (DYNAMIC.test(s)) continue;
  sentences.set(sentenceHash(s), s);
}

// نص النطق: تنظيف الرموز والأرقام والأسماء الإنجليزية
export const say = (t) => normSentence(t)
  .replace(/[«»]/g, "").replace(/—/g, "،").replace(/·/g, " ")
  .replace(/STC Pay/gi, "إس تي سي باي").replace(/Apple Pay/gi, "آبل باي")
  .replace(/\bPlay\b/g, "بلاي").replace(/\bGoogle\b/g, "قوقل")
  .replace(/10 نماذج/g, "عشرة نماذج").replace(/3 باقات/g, "ثلاث باقات").replace(/6 فئات/g, "ست فئات").replace(/^١\)/, "أولًا:").replace(/^٢\)/, "ثانيًا:").replace(/^٣\)/, "ثالثًا:").replace(/^• /, "")
  // تشكيل يمنع النطق الغلط: اسم تكوين وأسماء النماذج والمدن والأحياء والمصطلحات
  .replace(/تكوين/g, "تَكْوِين").replace(/شوفان وجمر/g, "شُوفَان وَجَمْر")
  .replace(/مخبز لوز/g, "مَخْبَز لَوْز").replace(/مطعم مذاق/g, "مَطْعَم مَذَاق")
  .replace(/دار الأناقة/g, "دَار الأَنَاقَة").replace(/مقهى ليل/g, "مَقْهَى لَيْل")
  .replace(/مندي الدار/g, "مَنْدِي الدَّار").replace(/برجر هاوس/g, "بُرْجِر هَاوْس")
  .replace(/سوبرماركت الخير/g, "سُوبَرْمَارْكِت الْخَيْر").replace(/دار الشاورما/g, "دَار الشَّاوَرْمَا")
  .replace(/ورد وهدايا/g, "وَرْد وَهَدَايَا")
  .replace(/جدة/g, "جِدَّة").replace(/بريدة/g, "بُرَيْدَة").replace(/عنيزة/g, "عُنَيْزَة")
  .replace(/ينبع/g, "يَنْبُع").replace(/عدن/g, "عَدَن").replace(/تعز/g, "تَعِز")
  .replace(/المكلا/g, "الْمُكَلَّا").replace(/مسقط/g, "مَسْقَط").replace(/حطين/g, "حِطِّين")
  .replace(/قرطبة/g, "قُرْطُبَة").replace(/الرويس/g, "الرُّوَيْس").replace(/ابحر/g, "أُبْحُر")
  .replace(/ظهرة لبن/g, "ظَهْرَة لَبَن").replace(/الملز/g, "الْمَلَز")
  .replace(/أونلاين/g, "أُونْلَايْن").replace(/واتساب/g, "وَاتْسَاب")
  .replace(/إنستغرام/g, "إِنْسْتَغْرَام").replace(/تيك توك/g, "تِيك تُوك")
  .replace(/العلا/g, "العُلا").replace(/الخرج/g, "الخَرْج").replace(/المجمعة/g, "المَجْمَعَة")
  .replace(/بيشة/g, "بِيشَة").replace(/محايل/g, "مُحَايِل").replace(/صبيا/g, "صَبْيَا")
  .replace(/شرورة/g, "شَرُورَة").replace(/رفحاء/g, "رَفْحَاء").replace(/عرعر/g, "عَرْعَر")
  .replace(/سكاكا/g, "سَكَاكَا").replace(/القريات/g, "القُرَيَّات").replace(/الوجه/g, "الوَجْه")
  .replace(/ضباء/g, "ضَبَاء").replace(/الليث/g, "اللَّيْث").replace(/القنفذة/g, "القُنْفُذَة")
  .replace(/النماص/g, "النَّمَاص").replace(/المخواة/g, "المَخْوَاة").replace(/شقراء/g, "شَقْرَاء")
  .replace(/الزلفي/g, "الزُّلْفِي").replace(/البكيرية/g, "البُكَيْرِيَّة").replace(/القويعية/g, "القُوَيْعِيَّة")
  .replace(/رابغ/g, "رَابِغ").replace(/خيبر/g, "خَيْبَر").replace(/تيماء/g, "تَيْمَاء")
  .replace(/الدوادمي/g, "الدَّوَادْمِي").replace(/غرناطة/g, "غَرْنَاطَة").replace(/طويق/g, "طُوَيْق")
  .replace(/نمار/g, "نَمَار")
  .replace(/وكل فرع مربوط/g, "وَكُلُّ فَرْعٍ مَرْبُوط").replace(/وكل طلب محسوب/g, "وَكُلُّ طَلَبٍ مَحْسُوب")
  .replace(/\s+/g, " ").trim();

const segments = [...sentences.entries()].map(([h, text]) => ({ id: `s-${h}`, text, say: say(text) }));

// ---- المقاطع التركيبية ----
const CITY_SAY = { "مكة": "مكة المكرمة", "المدينة": "المدينة المنورة", "ابها": "أبها", "الاحساء": "الأحساء", "اب": "إب", "ابوظبي": "أبوظبي", "عمان": "عمّان", "املج": "أملج", "الافلاج": "الأفلاج" };
const citySay = (c) => CITY_SAY[c] || c;
const NUM = { 1: "فرع واحد", 2: "فرعان", 3: "ثلاثة فروع", 4: "أربعة فروع", 5: "خمسة فروع", 6: "ستة فروع", 7: "سبعة فروع", 8: "ثمانية فروع", 9: "تسعة فروع", 10: "عشرة فروع", 11: "أحد عشر فرعًا", 12: "اثنا عشر فرعًا", 13: "ثلاثة عشر فرعًا", 14: "أربعة عشر فرعًا", 15: "خمسة عشر فرعًا", 16: "ستة عشر فرعًا", 17: "سبعة عشر فرعًا", 18: "ثمانية عشر فرعًا", 19: "تسعة عشر فرعًا", 20: "عشرون فرعًا" };
const NUM_CORR = { ...NUM, 1: "فرعًا واحدًا", 2: "فرعين" };
const needSay = (n) => n.replace("منيو/قائمة", "منيو وقائمة");
const STYLES = { "mazaq": "عشاء راقٍ وحجز طاولة", "dar-shawarma": "شاورما ومشاوي بفروع وتتبع طلب", "burger-house": "برجر سريع بهوية شبابية", "mandi-aldar": "مندي وولائم وجلسات عائلية", "cafe-rukn": "كافيه مختص بمحاصيل وطلب سريع", "cafe-layl": "مقهى ليلي هادئ وجلسات", "lawz-bakery": "مخبوزات وحلويات وطلب مسبق", "dar-anaqa": "متجر أزياء بمقاسات وألوان وسلة", "souq-alkhayr": "سوبرماركت بتوصيل سريع", "ward-wa-hadaya": "باقات ورد وهدايا وتوصيل اليوم" };
const F = [];
const add = (id, text) => F.push({ id, text, say: say(text) });
add("f-understood", "فهمت عليك.");
CATS.forEach((c, i) => { add(`f-act-${i}`, `نشاطك ${c.id}.`); add(`f-because-${i}`, `لأنه ${c.id} مثل نشاطك.`);
  add(`f-askb1-${i}`, `تمام، نشاطك ${c.id}. كم فرع عندك؟`);
  add(`f-askb2-${i}`, `اختيار موفق. ${c.id}، وكل فرع مربوط وكل طلب محسوب. كم فرع عندك الحين؟`);
  add(`f-corrcat-${i}`, `النشاط صار ${c.id}.`); });
CITIES.forEach((c, i) => { add(`f-city-${i}`, `في ${citySay(c)}.`); add(`f-corrcity-${i}`, `المدينة صارت ${citySay(c)}.`); });
add("f-city-generic", "في مدينتك.");
Object.keys(DISTRICTS).forEach((d, i) => add(`f-district-${i}`, `في حي ${d}.`));
for (let n = 1; n <= 20; n++) { add(`f-branches-${n}`, `وله ${NUM[n]}.`); add(`f-corrbranches-${n}`, `الفروع صارت ${NUM_CORR[n]}.`); }
add("f-branches-many", "وله فروع كثيرة."); add("f-corrbranches-many", "الفروع صارت فروعًا كثيرة.");
NEEDS.forEach((n, i) => { add(`f-need-${i}`, `وتبغى ${needSay(n.id)}.`); add(`f-needmore-${i}`, `و${needSay(n.id)}.`); add(`f-fits-${i}`, `ويناسب ${needSay(n.id)}.`); });
add("f-need-generic", "وتبغى موقعًا يبيع عنك."); add("f-urgent", "وتبغاه بسرعة.");
visibleDemos.forEach((d) => { add(`f-choose-${d.slug}`, `اخترت لك ${d.name.split("|")[0].trim()}.`);
  add(`f-style-${d.slug}`, `لأنه الأقرب لطلبك: ${STYLES[d.slug]}.`); });
add("f-hitwords", "وفيه اللي طلبته بالضبط."); add("f-branches-built", "ومبني على فروع مربوطة.");
Object.keys(PLANS).forEach((p, i) => add(`f-plan-${i}`, `الأنسب لك تقريبًا باقة ${p}.`));
add("f-preview", "وهذي صورة معاينة حقيقية تشبه طلبك.");
add("f-slogan", "وكل فرع مربوط، وكل طلب محسوب.");
add("f-corrected", "تمام، عدّلتها.");
add("f-label-model", "أقرب نموذج لطلبك."); add("f-label-why", "ليش يفيدك؟"); add("f-label-next", "الخطوة التالية.");

const all = [...segments, ...F];
const out = process.argv[2] || "/tmp/voice-full/segments.json";
writeFileSync(out, JSON.stringify(all, null, 1));
writeFileSync(new URL("../src/voice-data.js", import.meta.url),
  `// مولّد آليًا من scripts/voice-segments.mjs — لا يُحرّر يدويًا.\nexport const SENTENCES = ${JSON.stringify(Object.fromEntries([...sentences.keys()].map((h) => [h, `s-${h}`]))) };\nexport const FRAGMENTS = ${JSON.stringify(F.map((f) => f.id))};\n`);
console.log(`sentences=${segments.length} fragments=${F.length} total=${all.length} words=${all.reduce((a, x) => a + x.say.split(/\s+/).length, 0)} -> ${out}`);
