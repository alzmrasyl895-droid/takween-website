// Curated demo models. The public gallery intentionally uses this local data
// (not the Supabase `sites` table) so old stock photos never come back.
// Supabase is still used for project requests + contact settings.
const img = (id) => `https://images.unsplash.com/photo-${id}?w=800&q=80&auto=format&fit=crop`;

// Studio WhatsApp (public business number provided by the owner).
// Supabase site_settings.whatsapp can override it when filled in the admin.
export const WHATSAPP_NUMBER = "967714402608";
export const waLink = (message, number = WHATSAPP_NUMBER) =>
  `https://wa.me/${String(number).replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;

export const demos = [
  {
    slug: "mazaq",
    name: "مطعم مذاق",
    category: "مطعم",
    type: "restaurant",
    tag: "مطعم فاخر",
    desc: "تجربة عشاء راقية: قائمة موسمية، أطباق مميزة، وحجز طاولة مباشر.",
    image: img("1414235077428-338989a2e8c0"),
    heroTitle: "حيث تُروى الحكاية على المائدة",
    heroText: "مطبخ موسمي بمكونات مختارة بعناية، وأجواء هادئة تليق بمناسباتكم الخاصة.",
    theme: { bg: "#120d0a", surface: "#1d1611", accent: "#c99a5b", accent2: "#8a5a33", text: "#f5ead9", muted: "#c9b79c" },
    hours: "يوميًا 1 ظهرًا – 12 منتصف الليل",
    location: "حي الياسمين، شارع التخصصي",
    features: ["قائمة موسمية متجددة", "جلسات خاصة للمناسبات", "حجز فوري أونلاين"],
    menu: [
      { section: "المقبلات", items: [
        { name: "حمص بالكمأة", desc: "حمص كريمي بزيت الكمأة وخبز محمص", price: 42, img: "https://villalivet.se/wp-content/uploads/2025/01/AdobeStock_194840663-scaled.jpeg" },
        { name: "سلطة الشمندر", desc: "شمندر مشوي، جبن ماعز، جوز محمص", price: 48, img: img("1512621776951-a57141f2eefd") },
        { name: "شوربة اليوم", desc: "تُحضّر يوميًا من خضار الموسم", price: 35, img: "https://i.pinimg.com/originals/da/98/4b/da984be9b6c989dcbd0d77e53f20ce36.png" },
      ]},
      { section: "الأطباق الرئيسية", items: [
        { name: "لحم ضأن بالفرن", desc: "يُطهى ببطء ٦ ساعات مع أرز بالزعفران", price: 145, badge: "الأكثر طلبًا", img: "https://www.nexlluem.com/images/kleftiko.jpg" },
        { name: "سلمون مشوي", desc: "صلصة ليمون بالأعشاب وخضار موسمية", price: 128, img: img("1467003909585-2f8a72700288") },
        { name: "ريزوتو الفطر", desc: "فطر بري وبارميزان معتّق", price: 96, img: img("1476124369491-e7addf5db371") },
      ]},
      { section: "الحلويات", items: [
        { name: "تشيز كيك التمر", desc: "قاعدة بسكويت بالهيل وكراميل التمر", price: 44, img: "https://cinnamonandcream.com/wp-content/uploads/2026/11/cac-post-8843.jpg" },
        { name: "أم علي بالمكسرات", desc: "تُقدّم ساخنة مع قشطة بلدية", price: 38, img: "https://honestcooking.com/wp-content/uploads/2026/06/um-ali-egyptian-bread-pudding-9x16-1.jpg" },
      ]},
    ],
  },
  {
    slug: "burger-house",
    name: "برجر هاوس",
    category: "مطعم",
    type: "food",
    tag: "برغر جريء",
    desc: "هوية صاخبة وقائمة سريعة التصفح مع طلب وسلة تفاعلية.",
    image: img("1568901346375-23c9450c58cd"),
    heroTitle: "برجر يضرب بقوة",
    heroText: "لحم طازج يُشوى على الطلب، صوصات سرية، وبطاطس مقرمشة لا تُقاوم.",
    theme: { bg: "#160b06", surface: "#241209", accent: "#ff7a1a", accent2: "#ffc21a", text: "#fff3e4", muted: "#e0bfa3" },
    hours: "يوميًا 11 صباحًا – 2 فجرًا",
    location: "طريق الملك فهد، بجوار الجامعة",
    features: ["لحم طازج يوميًا", "توصيل خلال 30 دقيقة", "صوصات خاصة بالمحل"],
    menu: [
      { section: "البرجر", items: [
        { name: "سماش كلاسيك", desc: "شريحتا لحم، جبن أمريكي، صوص البيت", price: 34, badge: "الأكثر مبيعًا", img: "https://www.thecookierookie.com/wp-content/uploads/2020/01/smash-burgers-recipe-7.jpg" },
        { name: "برجر النار", desc: "هالبينو، صوص حار، جبن ذائب", price: 39, img: img("1553979459-d2229ba7433b") },
        { name: "تشيكن كرانش", desc: "دجاج مقرمش بخلطة خاصة", price: 31, img: "https://www.thecookingcollective.com.au/wp-content/uploads/2022/04/a-finished-crispy-chicken-burger-on-a-wooden-board.jpg" },
      ]},
      { section: "الجوانب", items: [
        { name: "بطاطس بالجبن", desc: "جبن ذائب وقطع لحم مقدد بقري", price: 22, img: img("1585109649139-366815a0d713") },
        { name: "أجنحة حارة", desc: "٦ قطع بصوص البافلو", price: 27, img: img("1608039755401-742074f0548d") },
        { name: "سلطة كول سلو", desc: "طازجة يوميًا", price: 12, img: "https://chefstandards.com/wp-content/uploads/2023/01/coleslaw-in-a-wooden-bowl-800x1200.jpg" },
      ]},
      { section: "المشروبات", items: [
        { name: "ميلك شيك فانيلا", desc: "آيس كريم فاخر وحليب طازج", price: 19, img: img("1572490122747-3968b75cc699") },
        { name: "ليموناضة بالنعناع", desc: "تُعصر عند الطلب", price: 15, img: img("1523677011781-c91d1bbe2f9e") },
      ]},
    ],
  },
  {
    slug: "lawz-bakery",
    name: "مخبز لوز",
    category: "مخبز",
    type: "food",
    tag: "مخبز وحلويات",
    desc: "مخبوزات صباحية وحلويات شرقية وغربية مع طلب مسبق للمناسبات.",
    image: img("1509440159596-0249088772ff"),
    heroTitle: "رائحة الخبز الطازج كل صباح",
    heroText: "كرواسون مورّق، خبز ريفي، وحلويات تُصنع يوميًا بكميات محدودة.",
    theme: { bg: "#171009", surface: "#241809", accent: "#e8a94c", accent2: "#b96a2c", text: "#fdf0dc", muted: "#dcc09a" },
    hours: "السبت – الخميس 6 صباحًا – 10 مساءً",
    location: "حي النرجس، شارع الأمير محمد",
    features: ["خبز يُخبز كل صباح", "كيكات مناسبات بالطلب", "قهوة مختصة مرافقة"],
    menu: [
      { section: "المخبوزات", items: [
        { name: "كرواسون بالزبدة", desc: "٢٧ طبقة من العجين المورّق", price: 14, badge: "يُخبز صباحًا", img: "https://cookinguide.net/wp-content/uploads/2022/12/conor-brown-sqkXyyj4WdE-unsplash-1024x683.jpg" },
        { name: "خبز ريفي بالحبوب", desc: "تخمير بطيء ١٨ ساعة", price: 22, img: img("1509440159596-0249088772ff") },
        { name: "بريوش بالشوكولاتة", desc: "قطع شوكولاتة بلجيكية", price: 16, img: "https://www.foricher.com/_next/image?url=https%3A%2F%2Fcdn.sanity.io%2Fimages%2Fiyp3ccs9%2Fproduction%2F5bedde609714db546e55145bbaaf83d63e93fd72-1200x800.webp%2Fbrioche-2.webp%3Frect%3D67%2C0%2C1067%2C800%26w%3D800%26h%3D600%26fm%3Dwebp%26q%3D60%26fit%3Dcrop&w=1920&q=75" },
      ]},
      { section: "الحلويات", items: [
        { name: "تشيز كيك سان سباستيان", desc: "قلب كريمي وسطح مكرمل", price: 28, img: "https://www.bakinglikeachef.com/wp-content/uploads/burnt-basque-cheesecake-1.jpg" },
        { name: "بان كيك بالعسل", desc: "مع فواكه موسمية", price: 26, img: img("1567620905732-2d1ec7ab7445") },
        { name: "معمول بالتمر", desc: "تمر سكري فاخر، علبة ١٢ حبة", price: 45, img: "https://foodmenu.pu-bu.com/_next/image?url=%2Fimages%2Fideas%2Fme-pastry-maamoul-date.webp&w=3840&q=75" },
      ]},
    ],
  },
  {
    slug: "cafe-rukn",
    name: "شوفان وجمر | OAT & EMBER",
    category: "كافيه",
    type: "cafe",
    tag: "محمصة مختصة",
    desc: "محمصة سينمائية: صبّة تتحرك مع التمرير وستة محاصيل تدور حولك بثلاثي الأبعاد.",
    image: img("1445116572660-236099ec97a0"),
    heroTitle: "ركنك الهادئ في قلب المدينة",
    heroText: "محاصيل مختصة تُحمّص أسبوعيًا، وباريستا يهتم بأدق تفاصيل كوبك.",
    theme: { bg: "#0d120c", surface: "#16200f", accent: "#a8c686", accent2: "#d9a05b", text: "#f0f3e4", muted: "#bcc7a8" },
    hours: "يوميًا 7 صباحًا – 11 مساءً",
    location: "حي العليا، برج المكاتب الشمالي",
    features: ["محاصيل مختصة", "واي فاي سريع وركن عمل", "تحميص أسبوعي"],
    menu: [
      { section: "القهوة", items: [
        { name: "إسبريسو", desc: "محصول إثيوبي، إيحاءات ياسمين وحمضيات", price: 14, img: img("1514432324607-a09d9b4aefdd") },
        { name: "فلات وايت", desc: "حليب مبخّر بحريرية مثالية", price: 19, badge: "المفضل", img: img("1495474472287-4d71bcdd2085") },
        { name: "V60 تقطير", desc: "اختر محصولك من قائمة الموسم", price: 24, img: img("1442512595331-e89e73853f31") },
      ]},
      { section: "بارد وحلو", items: [
        { name: "آيس لاتيه", desc: "على ثلج صخري لا يخفف النكهة", price: 21, img: img("1559496417-e7f25cb247f3") },
        { name: "ماتشا لاتيه", desc: "ماتشا احتفالية يابانية", price: 25, img: img("1515823064-d6e0c04616a7") },
        { name: "كيكة الجزر", desc: "بكريمة الجبن والجوز", price: 22, img: "https://juliameal.com/wp-content/uploads/2026/03/carrot-cake-recipe-slice-frosting-768x578.jpg" },
      ]},
    ],
  },
  {
    slug: "cafe-layl",
    name: "مقهى ليل",
    category: "كافيه",
    type: "cafe",
    tag: "مقهى ليلي",
    desc: "أجواء ليلية دافئة، مشروبات موسمية، وجلسات خارجية حتى الفجر.",
    image: img("1554118811-1e0d58224f24"),
    heroTitle: "الليل يبدأ من هنا",
    heroText: "إضاءة خافتة، موسيقى هادئة، وقهوة ترافق سهراتكم حتى ساعات الفجر.",
    theme: { bg: "#0a0a1c", surface: "#141430", accent: "#8b7cf6", accent2: "#f0b35e", text: "#eceaff", muted: "#b3aede" },
    hours: "يوميًا 4 عصرًا – 3 فجرًا",
    location: "واجهة البحر، الممشى الجنوبي",
    features: ["جلسات خارجية", "مشروبات موسمية", "أمسيات موسيقية خميسًا"],
    menu: [
      { section: "مشروبات الليل", items: [
        { name: "لاتيه القرفة", desc: "قرفة سيلانية وعسل بري", price: 22, img: "https://cdn.prod.website-files.com/6a5681535dec788c9860d67d/6a6a720a668e9c3c173e87e6_rec-1-img-2-p-1080.jpg" },
        { name: "هوت شوكليت", desc: "شوكولاتة داكنة ٧٠٪ وكريمة مخفوقة", price: 24, img: "https://goodbitterbest.com/cdn/shop/files/Hotcocoa_540x.png?v=1764821960" },
        { name: "قهوة عربية بالهيل", desc: "تُقدّم مع تمر سكري", price: 18, img: img("1447933601403-0c6688de566e") },
      ]},
      { section: "حلا السهرة", items: [
        { name: "براونيز بالآيس كريم", desc: "ساخن من الفرن", price: 27, img: "https://10eleven.org/wp-content/uploads/2023/06/brownie-sundae-750x750.jpg" },
        { name: "أم علي صغيرة", desc: "بالمكسرات المحمصة", price: 23, img: "https://splenda-me.com/wp-content/uploads/2024/10/splenda-tarifler-umm-ali_1000.jpg" },
      ]},
    ],
  },
  {
    slug: "dar-anaqa",
    name: "دار الأناقة",
    category: "ملابس",
    type: "shop",
    tag: "أزياء",
    desc: "متجر أزياء بتشكيلات موسمية وسلة شراء وفلاتر حسب المقاس واللون.",
    image: img("1441986300917-64674bd600d8"),
    heroTitle: "أناقة تُلبس كل يوم",
    heroText: "تشكيلة الموسم الجديد: قطع أساسية فاخرة بأقمشة طبيعية وقصّات مدروسة.",
    theme: { bg: "#141014", surface: "#201820", accent: "#e3b7c8", accent2: "#b98a9e", text: "#f9eef3", muted: "#d3b8c4" },
    hours: "شحن خلال 2–4 أيام عمل",
    location: "متجر إلكتروني — شحن لجميع المناطق",
    features: ["إرجاع مجاني ١٤ يومًا", "دفع عند الاستلام", "جدول مقاسات دقيق"],
    products: [
      { name: "قميص كتان صيفي", cat: "قمصان", price: 189, oldPrice: 249, img: "https://mens-club.online/wp-content/uploads/2026/12/mens-linen-shirt-outfits-casual-vibes-2027-22-02886f86.jpg", badge: "جديد" },
      { name: "عباية انسيابية", cat: "عبايات", price: 349, img: "https://abaya-now.fr/wp-content/uploads/2026/02/Abaya-Dubai-elegance-luxe-modernite-Piece-intemporelle-mode-modeste-1024x572.jpeg" },
      { name: "حقيبة جلد طبيعي", cat: "حقائب", price: 429, img: img("1584917865442-de89df76afd3") },
      { name: "حذاء رياضي أبيض", cat: "أحذية", price: 299, oldPrice: 379, img: "https://cdn.myshoptet.com/usr/www.naj.sk/user/shop/detail/2416300_damske-tenisky--so-snurovanim--biele---stylove-a-pohodlne-79536-bialy--velkost-36.jpg?ff=1&x=423&y=634&q=85&ts=6a3620f5&sg=15be5aa2" },
      { name: "تيشيرت قطن عضوي", cat: "قمصان", price: 99, img: img("1523381210434-271e8be1f52b") },
      { name: "ساعة كلاسيكية", cat: "إكسسوارات", price: 549, img: "https://discover-ms.zenmarket.jp/assets/wrist-watch-isolated-white-background-1.png" },
    ],
  },
  {
    slug: "tech-plus",
    name: "تقنية بلس",
    category: "متاجر",
    type: "shop",
    tag: "إلكترونيات",
    desc: "أحدث الأجهزة بمواصفات واضحة ومقارنة سريعة وضمان معتمد.",
    image: img("1550009158-9ebf69173e03"),
    heroTitle: "تقنية تسبق بخطوة",
    heroText: "سماعات، ساعات ذكية، وإكسسوارات أصلية بضمان سنتين وشحن سريع.",
    theme: { bg: "#060d18", surface: "#0c1a2e", accent: "#38bdf8", accent2: "#818cf8", text: "#e6f2ff", muted: "#a9c3de" },
    hours: "شحن سريع خلال 24 ساعة داخل المدينة",
    location: "متجر إلكتروني + فرع رئيسي بالرياض",
    features: ["ضمان سنتين", "تقسيط بدون فوائد", "منتجات أصلية ١٠٠٪"],
    products: [
      { name: "سماعات عزل ضوضاء", cat: "صوتيات", price: 649, oldPrice: 799, spec: "بطارية 40 ساعة · بلوتوث 5.3", img: img("1505740420928-5e560c06d30e"), badge: "الأكثر مبيعًا" },
      { name: "ساعة ذكية رياضية", cat: "ساعات", price: 899, spec: "قياس نبض وأكسجين · مقاومة ماء", img: img("1546868871-7041f2a55e12") },
      { name: "لابتوب خفيف 14 بوصة", cat: "حواسيب", price: 3299, spec: "16GB رام · 512GB تخزين", img: img("1496181133206-80ce9b88a853") },
      { name: "سماعات أذن لاسلكية", cat: "صوتيات", price: 349, spec: "علبة شحن لاسلكي", img: img("1583394838336-acd977736f90") },
      { name: "حقيبة لابتوب مقاومة للماء", cat: "إكسسوارات", price: 179, img: img("1553062407-98eeb64c6a62") },
      { name: "لوحة مفاتيح ميكانيكية", cat: "حواسيب", price: 289, spec: "مفاتيح صامتة · إضاءة خلفية", img: img("1498049794561-7780e7231661") },
    ],
  },
  {
    slug: "nafahat",
    name: "نفحات",
    category: "متاجر",
    type: "shop",
    tag: "عطور فاخرة",
    desc: "عطور شرقية وفرنسية بهوية فاخرة وتجربة شراء راقية وعينات هدية.",
    image: img("1594035910387-fea47794261f"),
    heroTitle: "عطر يسبق حضورك",
    heroText: "خلطات عود ومسك وعنبر، تُعبّأ يدويًا وتُهدى مع كل طلب عيّنة مجانية.",
    theme: { bg: "#100a14", surface: "#1b1224", accent: "#c4a1e0", accent2: "#e8c87a", text: "#f4ecfb", muted: "#c9b4dd" },
    hours: "شحن مغلّف هدايا خلال 2–3 أيام",
    location: "متجر إلكتروني — تغليف هدايا مجاني",
    features: ["عيّنة هدية مع كل طلب", "تغليف هدايا فاخر", "ثبات يدوم طوال اليوم"],
    products: [
      { name: "عود العنبر الملكي", cat: "عود", price: 480, spec: "100 مل · تركيز عالٍ", img: img("1594035910387-fea47794261f"), badge: "إصدار خاص" },
      { name: "مسك الغيم", cat: "مسك", price: 320, spec: "75 مل · ناعم يومي", img: img("1592945403244-b3fbafd7f539") },
      { name: "ورد الطائف", cat: "زهري", price: 390, spec: "50 مل · ورد طبيعي", img: img("1587017539504-67cfbddac569") },
      { name: "بخور معطّر فاخر", cat: "بخور", price: 210, spec: "علبة 40 غرام", img: img("1600185365483-26d7a4cc7519") },
    ],
  },
  {
    slug: "souq-alyawm",
    name: "سوق اليوم",
    category: "متاجر",
    type: "shop",
    tag: "متجر عام",
    desc: "كل احتياجات البيت والعناية في مكان واحد، بعروض أسبوعية واضحة.",
    image: img("1472851294608-062f824d29cc"),
    heroTitle: "كل شيء تحتاجه، اليوم",
    heroText: "منتجات بيت وعناية ومطبخ بأسعار منافسة وتوصيل بنفس اليوم داخل المدينة.",
    theme: { bg: "#0a1410", surface: "#122019", accent: "#34d399", accent2: "#fbbf24", text: "#eafff3", muted: "#a9d6bf" },
    hours: "توصيل بنفس اليوم للطلبات قبل 6 مساءً",
    location: "متجر إلكتروني — توصيل لجميع الأحياء",
    features: ["توصيل بنفس اليوم", "عروض أسبوعية", "دفع عند الاستلام"],
    products: [
      { name: "مجموعة عناية بالبشرة", cat: "عناية", price: 129, oldPrice: 169, img: img("1596462502278-27bfdc403348"), badge: "عرض الأسبوع" },
      { name: "حقيبة ظهر يومية", cat: "حقائب", price: 149, img: img("1553062407-98eeb64c6a62") },
      { name: "حذاء مشي مريح", cat: "أحذية", price: 199, img: img("1600185365483-26d7a4cc7519") },
      { name: "ساعة حائط عصرية", cat: "بيت", price: 89, img: img("1523275335684-37898b6baf30") },
      { name: "رفوف تنظيم مطبخ", cat: "بيت", price: 119, img: img("1534723452862-4c874018d66d") },
      { name: "سماعات رياضية", cat: "إلكترونيات", price: 159, img: img("1583394838336-acd977736f90") },
    ],
  },
  {
    slug: "mandi-aldar",
    name: "مندي الدار",
    category: "مطعم",
    type: "restaurant",
    tag: "مندي يمني أصيل",
    desc: "مندي لحم ودجاج على أصوله، جلسات عائلية، وطلبات ولائم ومناسبات.",
    image: img("1512058564366-18510be2db19"),
    heroTitle: "مندي يمني يُطهى على مهل",
    heroText: "لحم طري يذوب عن العظم وأرز مدخّن بالبهارات الأصيلة، كما في بيوت صنعاء وعدن وحضرموت.",
    theme: { bg: "#170d05", surface: "#261708", accent: "#f0a63c", accent2: "#c2410c", text: "#fdf0dd", muted: "#dec39e" },
    hours: "يوميًا 11 صباحًا – 11 مساءً",
    location: "شارع الستين، بجوار السوق الكبير",
    features: ["مندي لحم ودجاج يوميًا", "ولائم ومناسبات بالطلب", "جلسات عائلية واسعة"],
    menu: [
      { section: "المندي والمظبي", items: [
        { name: "مندي لحم (نفر)", desc: "لحم ضأن مدخّن مع أرز بسمتي وبصل مقرمش", price: 65, badge: "الأكثر طلبًا", img: img("1512058564366-18510be2db19") },
        { name: "مندي دجاج (نصف)", desc: "دجاج متبّل بالبهارات اليمنية وأرز مدخّن", price: 42, img: "https://images.deliveryhero.io/image/hungerstation/product/image_url_ref/e2a613f3628e66dc50f600bd81c8fd63.jpeg?width=1440&quality=75&webp=true" },
        { name: "مظبي لحم", desc: "يُشوى على الحجر مع صوص السحاوق", price: 72, img: img("1563379091339-03b21ab4a4f8") },
        { name: "حنيذ لحم", desc: "يُطهى ببطء في التنور حتى يذوب", price: 78, img: "https://images.pexels.com/photos/17650197/pexels-photo-17650197/free-photo-of-zoldsegek-vacsora-etkezes-gyumolcsok.jpeg?auto=compress&w=1600" },
      ]},
      { section: "المقبلات والشوربات", items: [
        { name: "شوربة لحم بالشوفان", desc: "شوربة يومية غنية بالبهارات", price: 18, img: "https://menu.hungryhub.com/rails/active_storage/blobs/redirect/eyJfcmFpbHMiOnsibWVzc2FnZSI6IkJBaHBBblhFIiwiZXhwIjpudWxsLCJwdXIiOiJibG9iX2lkIn19--28d0bd0e9a0e6d8ea7099354d9effe6ab5c68e62/ai_151148_1767218766.png" },
        { name: "سحاوق وسلطة", desc: "طماطم وكزبرة وفلفل أخضر طازج", price: 10, img: "https://images.arla.com/recordid/0D9C3AE2-43D6-458C-AA94FB3676E3454A/picture.jpg?width=1600&height=1078&mode=crop&crop=(0,1909,0,-292)&format=webp" },
        { name: "سمبوسة لحم", desc: "٦ حبات مقرمشة بحشوة متبّلة", price: 16, img: img("1601050690597-df0568f70950") },
      ]},
      { section: "الحلويات والمشروبات", items: [
        { name: "بنت الصحن بالعسل", desc: "طبقات رقيقة تُخبز عند الطلب", price: 28, img: "https://gimmedelicious.com/wp-content/uploads/2024/03/beehive-bread-new-2.jpg" },
        { name: "شاي عدني", desc: "شاي بالحليب والهيل والقرنفل", price: 12, img: img("1544787219-7f47ccb76574") },
        { name: "عصير ليمون بالنعناع", desc: "طازج يوميًا", price: 14, img: "https://images.deliveryhero.io/image/talabat/MenuItems/blob_637676633683775670" },
      ]},
    ],
  },
  {
    slug: "ward-wa-hadaya",
    name: "ورد وهدايا",
    category: "ورود",
    type: "shop",
    tag: "ورد وهدايا",
    desc: "باقات ورد طازجة وهدايا مغلفة بعناية، مع بطاقة إهداء وتوصيل بنفس اليوم.",
    image: img("1490750967868-88aa4486c946"),
    heroTitle: "قلها بالورد، تصل أجمل",
    heroText: "باقات تُنسّق عند الطلب من ورد طازج، وتُرفق ببطاقة بخط يدك وتصل في نفس اليوم.",
    theme: { bg: "#160a12", surface: "#25121e", accent: "#f28bb4", accent2: "#a7d7a0", text: "#fdf0f5", muted: "#dcb6c6" },
    hours: "طلبات اليوم حتى 8 مساءً — توصيل بنفس اليوم",
    location: "متجر إلكتروني — توصيل لجميع الأحياء",
    features: ["ورد طازج يوميًا", "بطاقة إهداء مجانية", "توصيل بنفس اليوم"],
    products: [
      { name: "باقة ورد وردي", cat: "باقات", price: 149, oldPrice: 189, spec: "20 وردة · تغليف فاخر", img: "https://res.halfphoto.com/o/1766880993786256/pink_roses_bouquet.jpg", badge: "الأكثر إهداءً" },
      { name: "باقة توليب ملونة", cat: "باقات", price: 179, spec: "15 توليب هولندي", img: img("1520763185298-1b434c919102") },
      { name: "باقة ورد أحمر كلاسيكية", cat: "باقات", price: 199, spec: "24 وردة حمراء", img: "https://www.middlemist.co.uk/upload/mt/mfs1090/products/lg_null-100-red-roses-2.jpg" },
      { name: "تنسيق ورد مع شوكولاتة", cat: "هدايا", price: 249, spec: "ورد + علبة شوكولاتة فاخرة", img: "https://www.phoolpattiyan.com/_next/image?url=%2Fimages%2Fplaceholders%2Fchocolate-box.png&w=3840&q=75" },
      { name: "صندوق هدية المناسبات", cat: "هدايا", price: 299, oldPrice: 359, spec: "هدايا مختارة بتغليف خاص", img: "https://images.ctfassets.net/rnu4xbmv374c/4Qm2dYJlvyVjJOwWUS35T3/8b474e9be87d1c51fab9aeb999234f44/itchystitches_Beautifully_wrapped_gift_box_with_a_bow_on_top_pl_fa2ef73e-063f-401d-b88d-d0183ebd3085.png" },
      { name: "باقة أبيض وأخضر", cat: "باقات", price: 169, spec: "زنبق وورد أبيض وخضرة", img: "https://i.pinimg.com/originals/30/be/17/30be179257468d200e64bd6649623880.jpg" },
    ],
  },
  {
    slug: "souq-alkhayr",
    name: "سوبرماركت الخير",
    category: "بقالة",
    type: "shop",
    tag: "سوبرماركت توصيل",
    desc: "مواد غذائية وخضار طازجة ومنتجات بيت، توصيل سريع لباب بيتك بأسعار واضحة.",
    image: img("1542838132-92c53300491e"),
    heroTitle: "مقاضي البيت توصلك لبابك",
    heroText: "خضار وفواكه طازجة كل صباح، وأساسيات البيت بأسعار السوق، وتوصيل خلال ساعات.",
    theme: { bg: "#07140b", surface: "#0f2416", accent: "#4ade80", accent2: "#facc15", text: "#ecfdf0", muted: "#aed9ba" },
    hours: "يوميًا 7 صباحًا – 12 منتصف الليل",
    location: "توصيل لجميع الأحياء خلال 2–4 ساعات",
    features: ["خضار طازجة يوميًا", "توصيل خلال ساعات", "دفع عند الاستلام"],
    products: [
      { name: "سلة خضار مشكلة", cat: "خضار وفواكه", price: 59, oldPrice: 75, spec: "5 كيلو · تشكيلة الموسم", img: img("1540420773420-3366772f4999"), badge: "طازج اليوم" },
      { name: "تفاح أحمر (كيلو)", cat: "خضار وفواكه", price: 18, spec: "حبة كبيرة، حلو ومقرمش", img: img("1568702846914-96b305d2aaeb") },
      { name: "حليب طازج 2 لتر", cat: "ألبان وأجبان", price: 14, spec: "كامل الدسم", img: img("1550583724-b2692b85b150") },
      { name: "بيض بلدي (طبق 30)", cat: "ألبان وأجبان", price: 32, spec: "بيض مزارع محلية", img: img("1582722872445-44dc5f7e3c8f") },
      { name: "عسل طبيعي 500غ", cat: "مواد غذائية", price: 89, spec: "عسل سدر أصلي", img: "https://stlistoprodjzp6wl.blob.core.windows.net/uploads/listing/126395e679e643c68b0fd05cad2eb23b.webp" },
      { name: "قهوة عربية مطحونة", cat: "مواد غذائية", price: 45, spec: "500غ بالهيل", img: img("1559056199-641a0ac8b55e") },
      { name: "مقاضي أسبوعية للعائلة", cat: "عروض", price: 299, oldPrice: 379, spec: "تشكيلة أساسية تكفي أسبوعًا", img: img("1588964895597-cfccd6e2dbf9") },
    ],
  },
  {
    slug: "salon-lamsa", name: "صالون لمسة", category: "خدمات", type: "service", tag: "صالون وحلاقة",
    desc: "قص وحلاقة وعناية بالبشرة بحجز فوري، بدون انتظار.",
    image: img("1503951914875-452162b0f3f1"),
    heroTitle: "إطلالتك تبدأ من هنا", heroText: "اختر خدمتك وحلاقك وموعدك بضغطة، وادخل على كرسيك مباشرة.",
    theme: { bg: "#0e0e10", surface: "#1a1a1e", accent: "#d4af37", accent2: "#8c6d1f", text: "#f7f3e8", muted: "#c9c2ae" },
    hours: "يوميًا 10 صباحًا – 11 مساءً", location: "حي النرجس، طريق الملك فهد",
    features: ["حجز موعد فوري", "اختيار الحلاق", "باقات عناية متكاملة"],
    menu: [
      { section: "الشعر", items: [
        { name: "قص شعر احترافي", desc: "قص وتصفيف حسب شكل وجهك", price: 60, img: img("1599351431202-1e0f0137899a") },
        { name: "حلاقة ذقن ملكية", desc: "منشفة ساخنة وزيوت عناية", price: 45 },
        { name: "صبغة شعر", desc: "ألوان عصرية بدون أمونيا", price: 180 },
      ]},
      { section: "العناية", items: [
        { name: "تنظيف بشرة عميق", desc: "جلسة 45 دقيقة لبشرة نقية", price: 150, img: img("1570172619644-dfd03ed5d881") },
        { name: "باقة العريس", desc: "قص وحلاقة وبشرة ومساج", price: 350, badge: "الأكثر طلبًا" },
      ]},
    ],
  },
  {
    slug: "gym-power", name: "نادي باور", category: "خدمات", type: "service", tag: "نادي رياضي",
    desc: "اشتراكات وكلاسات ومدربون شخصيون، احجز حصتك من جوالك.",
    image: img("1534438327276-14e5300c3a48"),
    heroTitle: "جسمك يستاهل الأقوى", heroText: "أجهزة حديثة وكلاسات يومية ومدرب يتابع تقدمك بالأرقام.",
    theme: { bg: "#0a0f0a", surface: "#141d14", accent: "#a3e635", accent2: "#65a30d", text: "#f2fbe8", muted: "#b8ccb0" },
    hours: "يوميًا 5 فجرًا – 12 منتصف الليل", location: "حي الياسمين، شارع أنس بن مالك",
    features: ["كلاسات يومية", "مدرب شخصي", "تجميد اشتراك مرن"],
    menu: [
      { section: "الاشتراكات", items: [
        { name: "اشتراك شهري", desc: "دخول كامل + كلاسات", price: 299, img: img("1571902943202-507ec2618e8f") },
        { name: "اشتراك سنوي", desc: "وفّر 40% + شهر هدية", price: 1999, badge: "الأكثر طلبًا" },
        { name: "حصص مدرب شخصي ×10", desc: "برنامج غذائي وتدريبي خاص", price: 1200 },
      ]},
      { section: "الكلاسات", items: [
        { name: "كلاس كروس فيت", desc: "حصة جماعية عالية الحماس", price: 60, img: img("1517963879433-6ad2b056d712") },
        { name: "يوغا واستشفاء", desc: "مرونة وتنفس وهدوء", price: 50 },
      ]},
    ],
  },
  {
    slug: "clinic-noor", name: "عيادة نور لطب الأسنان", category: "خدمات", type: "service", tag: "عيادة وأسنان",
    desc: "ابتسامة صحية بحجز موعد فوري وأطباء استشاريين.",
    image: img("1622253692010-333f2da6031d"),
    heroTitle: "ابتسامتك بأيدٍ أمينة", heroText: "زراعة وتقويم وتجميل أسنان بأحدث الأجهزة، وموعدك بضغطة.",
    theme: { bg: "#07141a", surface: "#0e2230", accent: "#2dd4bf", accent2: "#0ea5e9", text: "#ecfeff", muted: "#a8c8d4" },
    hours: "السبت – الخميس 9 صباحًا – 10 مساءً", location: "حي العليا، طريق الملك فهد",
    features: ["حجز موعد فوري", "استشارة أولى مجانية", "تقسيط بدون فوائد"],
    menu: [
      { section: "العلاج", items: [
        { name: "كشف وتنظيف", desc: "فحص شامل وتنظيف جير", price: 150, img: img("1588776814546-1ffcf47267a5") },
        { name: "حشوة تجميلية", desc: "بلون السن الطبيعي", price: 300 },
        { name: "علاج عصب", desc: "بجلسة واحدة غالبًا", price: 700 },
      ]},
      { section: "التجميل", items: [
        { name: "تبييض بالليزر", desc: "نتيجة فورية بجلسة واحدة", price: 900, badge: "الأكثر طلبًا", img: img("1606811841689-23dfddce3e95") },
        { name: "ابتسامة هوليوود", desc: "عدسات فينير طبيعية المظهر", price: 6000 },
      ]},
    ],
  },
  {
    slug: "aqar-aldar", name: "عقارات الدار", category: "خدمات", type: "shop", tag: "عقارات",
    desc: "شقق وفلل للبيع والإيجار بصور وجولات وحجز معاينة.",
    image: img("1560518883-ce09059eeffa"),
    heroTitle: "بيتك القادم ينتظرك", heroText: "تصفح العقارات بالصور والأسعار، واحجز معاينتك بضغطة.",
    theme: { bg: "#0d120e", surface: "#18211a", accent: "#c8a96a", accent2: "#7d9b76", text: "#f4f1e6", muted: "#bfc4b2" },
    hours: "يوميًا 9 صباحًا – 10 مساءً", location: "حي حطين، شارع الأمير محمد",
    features: ["جولات مصورة", "حجز معاينة فوري", "تمويل عقاري ميسر"],
    products: [
      { name: "شقة 3 غرف — حي الياسمين", cat: "شقق للبيع", price: 650000, spec: "145م · صالة · موقف خاص", img: img("1522708323590-d24dbb6b0267") },
      { name: "فيلا دوبلكس — حي النرجس", cat: "فلل للبيع", price: 2400000, spec: "350م · حديقة · مسبح", img: img("1600596542815-ffad4c1539a9") },
      { name: "شقة مفروشة للإيجار", cat: "للإيجار", price: 4500, spec: "شهري · غرفتين · أثاث فندقي", img: img("1502672260266-1c1ef2d93688") },
      { name: "أرض سكنية — حي العارض", cat: "أراضٍ", price: 1100000, spec: "500م · على شارعين", img: img("1500382017468-9049fed747ef") },
      { name: "بنتهاوس بإطلالة برج", cat: "شقق للبيع", price: 1800000, oldPrice: 1950000, spec: "220م · تراس واسع", img: img("1512917774080-9991f1c4c750") },
      { name: "مكتب إداري للإيجار", cat: "للإيجار", price: 8000, spec: "شهري · 90م · قاعة اجتماعات", img: img("1497366216548-37526070297c") },
    ],
  },
  {
    slug: "cars-alkhaleej", name: "معرض الخليج للسيارات", category: "خدمات", type: "shop", tag: "سيارات ومعرض",
    desc: "سيارات جديدة ومستعملة مضمونة، احجز تجربة قيادة.",
    image: img("1494976388531-d1058494cdd8"),
    heroTitle: "سيارتك القادمة هنا", heroText: "قارن المواصفات والأسعار، واحجز تجربة قيادة بضغطة.",
    theme: { bg: "#0a0c12", surface: "#141926", accent: "#f43f5e", accent2: "#f59e0b", text: "#f8fafc", muted: "#aeb8cc" },
    hours: "يوميًا 9 صباحًا – 11 مساءً", location: "طريق الملك فهد، حي الصحافة",
    features: ["فحص شامل مضمون", "تمويل وتقسيط", "تجربة قيادة مجانية"],
    products: [
      { name: "سيدان فاخرة 2026", cat: "جديدة", price: 145000, spec: "فل أوبشن · ضمان 5 سنوات", img: img("1552519507-da3b142c6e3d") },
      { name: "دفع رباعي عائلي", cat: "جديدة", price: 189000, spec: "7 مقاعد · دفع رباعي", img: img("1533473359331-0135ef1b58bf") },
      { name: "رياضية كوبيه", cat: "رياضية", price: 320000, spec: "510 حصان · 0-100 في 3.5ث", img: img("1503376780353-7e6692767b70") },
      { name: "هاتشباك اقتصادية", cat: "مستعملة", price: 48000, oldPrice: 54000, spec: "موديل 2022 · ممشى قليل", img: img("1549317661-bd32c8ce0db2") },
      { name: "بيك أب قوي", cat: "جديدة", price: 132000, spec: "ديزل · حمولة طن", img: img("1559416523-140ddc3d238c") },
      { name: "كهربائية ذكية", cat: "كهربائية", price: 168000, spec: "مدى 520كم · شحن سريع", img: img("1560958089-b8a1929cea89") },
    ],
  },
  {
    slug: "jewel-dar", name: "مجوهرات دار الذهب", category: "متاجر", type: "shop", tag: "مجوهرات وذهب",
    desc: "ذهب وألماس بتصاميم تليق بمناسباتك، مع شهادة أصالة.",
    image: img("1515562141207-7a88fb7ce338"),
    heroTitle: "بريق يليق بك", heroText: "تشكيلات ذهب وألماس مختارة، تغليف هدايا فاخر وتوصيل مؤمّن.",
    theme: { bg: "#120e06", surface: "#201809", accent: "#e8c87a", accent2: "#b8860b", text: "#fdf6e3", muted: "#d8c9a3" },
    hours: "يوميًا 10 صباحًا – 11 مساءً", location: "حي العليا، شارع التحلية",
    features: ["شهادة أصالة", "توصيل مؤمّن", "استبدال خلال 14 يومًا"],
    products: [
      { name: "خاتم ألماس كلاسيك", cat: "خواتم", price: 8900, spec: "ألماس 0.5 قيراط · ذهب أبيض", img: img("1605100804763-247f67b3557e") },
      { name: "عقد ذهب عيار 21", cat: "عقود", price: 12500, spec: "تصميم تراثي فاخر", img: img("1599643478518-a784e5dc4c8f") },
      { name: "أقراط لؤلؤ طبيعي", cat: "أقراط", price: 2400, oldPrice: 2900, spec: "لؤلؤ طبيعي · ذهب 18", img: img("1573408301185-9146fe634ad0") },
      { name: "سوار ذهب مضفر", cat: "أساور", price: 5600, spec: "عيار 21 · وزن 18غ", img: img("1611591437281-460bfbe1220a") },
      { name: "طقم عروس كامل", cat: "أطقم", price: 28900, badge: "الأكثر طلبًا", spec: "عقد وأقراط وسوار وخاتم", img: img("1515562141207-7a88fb7ce338") },
      { name: "ساعة ذهبية نسائية", cat: "ساعات", price: 7400, spec: "مقاومة للماء · ضمان سنتين", img: img("1523170335258-f5ed11844a49") },
    ],
  },
  {
    slug: "furniture-bayt", name: "بيت الأثاث", category: "متاجر", type: "shop", tag: "أثاث وديكور",
    desc: "أثاث وديكور يحوّل بيتك لتحفة، توصيل وتركيب مجاني.",
    image: img("1555041469-a586c61ea9bc"),
    heroTitle: "بيت يشبه ذوقك", heroText: "كنب وطاولات وديكور بتصاميم عصرية، وتركيب مجاني عندك.",
    theme: { bg: "#12100c", surface: "#1f1b14", accent: "#d9a05b", accent2: "#8a9a5b", text: "#f7f1e5", muted: "#cabda6" },
    hours: "يوميًا 9 صباحًا – 11 مساءً", location: "حي الملقا، طريق أنس بن مالك",
    features: ["توصيل وتركيب مجاني", "ضمان 5 سنوات", "تقسيط بدون فوائد"],
    products: [
      { name: "كنب زاوية قماشي", cat: "كنب", price: 4899, spec: "7 مقاعد · قماش مقاوم للبقع", img: img("1555041469-a586c61ea9bc") },
      { name: "طاولة طعام خشب طبيعي", cat: "طاولات", price: 3200, spec: "8 كراسٍ · خشب زان", img: img("1577140917170-285929fb55b7") },
      { name: "سرير ماستر مبطن", cat: "غرف نوم", price: 5600, oldPrice: 6900, spec: "180×200 · مرتبة هدية", img: img("1505693416388-ac5ce068fe85") },
      { name: "مكتبة جدارية عصرية", cat: "ديكور", price: 1750, spec: "تصميم اسكندنافي", img: img("1594620302200-9a762244a156") },
      { name: "كرسي استرخاء جلد", cat: "كنب", price: 2100, badge: "الأكثر طلبًا", spec: "جلد طبيعي · مسند قدم", img: img("1592078615290-033ee584e267") },
      { name: "إضاءة أرضية ذهبية", cat: "ديكور", price: 640, spec: "إضاءة دافئة قابلة للتعتيم", img: img("1507473885765-e6ed057f782c") },
    ],
  },

  {
    slug: "dar-shawarma",
    name: "دار الشاورما",
    category: "مطعم",
    type: "food",
    tag: "شاورما ومشاوي · علامة",
    desc: "سلسلة شاورما ومشاوي بفروع في أحياء الرياض: اطلب توصيلًا أو استلم من الفرع أو من سيارتك، وتتبع طلبك خطوة بخطوة.",
    image: img("1529006557810-274b9b2fc783"),
    heroTitle: "شاورما على أصولها، من أول قضمة",
    heroText: "لحم ودجاج يُتبلان يوميًا ويُشويان على السيخ أمامك، خبز صاج طازج، وثومية سرية لا تُنسى.",
    theme: { bg: "#170c04", surface: "#26150a", accent: "#f59e0b", accent2: "#dc2626", text: "#fff7ea", muted: "#e3c39a" },
    hours: "يوميًا 10 صباحًا – 3 فجرًا",
    location: "فروعنا: الياسمين، العليا، لبن، الملّقا",
    features: ["رقم موحد لكل الفروع", "استلام من السيارة", "تتبع حالة الطلب"],
    menu: [
      { section: "عروض كومبو", items: [
        { name: "كومبو شاورما دجاج", desc: "ساندويتش شاورما دجاج + بطاطس + مشروب غازي بسعر واحد", price: 29, oldPrice: 38, kcal: 940, badge: "كومبو التوفير", img: img("1529006557810-274b9b2fc783") },
        { name: "كومبو عربي لحم", desc: "صحن شاورما عربي لحم + ثومية + بطاطس + مشروب", price: 42, oldPrice: 54, kcal: 1180, badge: "الأكثر طلبًا", img: "https://yamalalsham.se/bilder/Kyckling%20&%20Ko%CC%88tt%20Mix%20Shawarma%20Arabi.webp" },
        { name: "كومبو برجر الدار", desc: "برجر لحم + بطاطس بالجبن + مشروب", price: 36, oldPrice: 46, kcal: 1050, img: "https://nbot.ai/_next/image?url=https%3A%2F%2Fi.prt.news%2Fb3544cf7aefd422899565dbb2823a443.jpg&w=1080&q=75" },
      ]},
      { section: "شاورما", items: [
        { name: "شاورما دجاج صاج", desc: "دجاج متبل، ثومية، مخلل، بطاطس، خبز صاج محمص", price: 16, kcal: 620, badge: "الأكثر مبيعًا", img: "https://lifeloveandgoodfood.com/wp-content/uploads/2020/04/Chicken-Shawarma_09_1200x1200-1024x1024.jpg" },
        { name: "شاورما لحم صاج", desc: "لحم بقري، طحينة، بصل بالسماق، بقدونس", price: 19, kcal: 680, img: "https://mycozytouch.com/wp-content/uploads/2025/07/Beef-Shawarma-Wraps19-1-110-recipe.png" },
        { name: "شاورما دجاج دبل", desc: "ضعف الدجاج والثومية لعشاق الشاورما", price: 24, kcal: 890, img: "https://www.caled.fun/wp-content/uploads/2026/11/5417-chicken-shawarma-wraps-with-garlic-sauce.jpg" },
        { name: "شاورما بالجبن", desc: "جبن ذائب فوق الدجاج مع صوص الدار", price: 21, kcal: 760, img: "https://manamaduraionline.com/wp-content/uploads/2024/10/cheese-shawarma-roll--600x600.jpg" },
      ]},
      { section: "عربي", items: [
        { name: "صحن عربي دجاج", desc: "قطع شاورما دجاج، بطاطس، ثومية، مخلل، خبز محمص", price: 32, kcal: 980, badge: "الأكثر طلبًا", img: "https://delicity.b-cdn.net/upload/2026_05_06/VXaXOCThzccB5B2b_base.png?width=800&aspect_ratio=1:1" },
        { name: "صحن عربي لحم", desc: "شاورما لحم مع طحينة وبصل سماق وبطاطس", price: 38, kcal: 1040, img: "https://cdn.shopify.com/s/files/1/0277/5475/8197/products/BeefShawarmaPlate-DSC03271.jpg?v=1690344970" },
        { name: "فتة شاورما", desc: "خبز محمص، رز، صوص زبادي بالثوم، مكسرات", price: 34, kcal: 920, img: "https://images.deliveryhero.io/image/talabat/Menuitems/Large_Shawerma_Fatteh638579605097996573.jpg" },
      ]},
      { section: "برجر", items: [
        { name: "برجر لحم الدار", desc: "لحم مشوي، جبن، صوص خاص، خبز بريوش", price: 27, kcal: 780, img: "https://d34gyq4l8no8gs.cloudfront.net/imagens/produtos/KJBURGUER-5375-3506271512?v=1759457371930" },
        { name: "برجر دجاج مقرمش", desc: "دجاج مقرمش، خس، مايونيز حار", price: 24, kcal: 720, img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhY7hKw0gkt7zCBsnqZaP-0-MxPcUkxZIyhs0yhQPA7APfV8q3VkcKtjuIXkoJDbj-AX91VCMQuFTVMH-N6ecGNX4yS8xYD3hOSSdpjOdqFKl6eM_Cbgjc6DAOux28i5lHcjyQyi-pxqCd_I6B6A50vrKlQcvnArLpLnuHJui8zs01w9QYD9WLgu_YabkH5/w1200-h630-p-k-no-nu/Gemini_Generated_Image_7z85r67z85r67z85.png" },
      ]},
      { section: "مشاوي", items: [
        { name: "مشكل مشاوي", desc: "كباب، أوصال، شيش طاووق مع رز أو بطاطس", price: 58, kcal: 1120, badge: "للمشاركة", img: "https://cdn11.bigcommerce.com/s-9v5zhrtr6t/images/stencil/original/image-manager/top-view-kebab-platter-skewers-served-with-salad.jpg?t=1744305507" },
        { name: "شيش طاووق", desc: "مكعبات دجاج متبلة بالزبادي والبهارات", price: 36, kcal: 640, img: "https://www.closetcooking.com/wp-content/uploads/2021/08/Shish-Tawook-1200-6246.jpg" },
        { name: "كباب لحم", desc: "كباب بقري على الفحم مع خبز وطحينة", price: 40, kcal: 710, img: "https://cookingorgeous.com/wp-content/uploads/2021/06/lamb-shish-kebab-18.jpg" },
      ]},
      { section: "بوكس جمعات", items: [
        { name: "بوكس جمعة العائلة", desc: "10 ساندويتش شاورما مشكل + بطاطس كبير + ثومية + مشروب عائلي", price: 119, oldPrice: 145, kcal: 5400, badge: "يكفي 5-6", img: "https://mandiwala-arabian-restaurant.vercel.app/_next/image?url=%2Fdish%2FFamily_mandi_meal_setup_2K_202608150433.jpeg&w=1920&q=75" },
        { name: "بوكس مشاوي الجمعات", desc: "كيلو مشكل مشاوي + مقبلات + خبز + مشروبات", price: 169, oldPrice: 199, kcal: 4800, img: "https://pencatering.com.au/cdn/shop/products/SkewerCollectionSydneyCatering-min.jpg?v=1632881322&width=800" },
      ]},
      { section: "فطور", items: [
        { name: "فطور الدار", desc: "فول، حمص، بيض، جبن، خبز صاج وشاي", price: 28, kcal: 850, img: "https://ginza.ru/images/w1000/20230801/eeaea3ba0229d98d91424a8a78664d73.jpeg" },
        { name: "مناقيش جبن وزعتر", desc: "عجينة طازجة من الفرن", price: 15, kcal: 520, img: "https://images.deliveryhero.io/image/hungerstation/menus/menuitem/hsimg-2740355?width=1440&quality=75&webp=true" },
      ]},
      { section: "أطفال", items: [
        { name: "وجبة أطفال دجاج", desc: "قطع دجاج مقرمشة + بطاطس + عصير + لعبة", price: 22, kcal: 580, badge: "مع لعبة", img: img("1569058242253-92a9c755a0ec") },
        { name: "ميني شاورما أطفال", desc: "ساندويتش صغير بدون حار + عصير", price: 18, kcal: 450, img: "https://images.deliveryhero.io/image/hungerstation/menuitem/image_url_ref/f6e619084264557c257601d30a440231.png?width=1440&quality=75&webp=true" },
      ]},
      { section: "إضافات", items: [
        { name: "بطاطس مقلية", desc: "مقرمشة ببهارات الدار", price: 10, kcal: 380, img: img("1573080496219-bb080dd4f877") },
        { name: "ثومية إضافية", desc: "علبة ثومية سرية", price: 4, kcal: 140, img: "https://foodiemaniac.com/article-how-to-make-toum-lebanese-garlic-sauce-recipe.jpg" },
        { name: "حمص بالطحينة", desc: "مع زيت زيتون وخبز محمص", price: 14, kcal: 420, img: "https://www.sabahwmasa.com/wp-content/uploads/2026/04/hummus.webp" },
        { name: "مشروب غازي", desc: "علبة باردة 330 مل", price: 5, kcal: 140, img: "https://images.unsplash.com/photo-1581636625402-29b2a704ef13?w=800&q=80&auto=format&fit=crop" },
      ]},
    ],
  },

];

// Gallery shows ONLY the six categories the studio builds:
// مطعم، كافيه، مخبز، ملابس، بقالة، ورود. Other demo data stays so old
// direct links return the not-found page; only the six categories exist.
export const VISIBLE_SLUGS = ["mazaq","dar-shawarma","burger-house","mandi-aldar",
  "cafe-rukn","cafe-layl","lawz-bakery","dar-anaqa","souq-alkhayr","ward-wa-hadaya"];
export const visibleDemos = VISIBLE_SLUGS.map((slug) => demos.find((d) => d.slug === slug)).filter(Boolean);
export const demoBySlug = (slug) => visibleDemos.find((d) => d.slug === slug);

// --- Enrichment: ratings, reviews, trust, offers (all demo content, labeled as such in UI) ---
const reviewSets = {
  restaurant: [
    { name: "أبو فهد", stars: 5, text: "الحجز من الموقع أخذ أقل من دقيقة، والطاولة كانت جاهزة عند وصولنا. تجربة راقية من البداية للنهاية." },
    { name: "سارة العتيبي", stars: 5, text: "القائمة واضحة بالصور والأسعار، طلبنا قبل ما نوصل ووصل الأكل ساخنًا. بنرجع أكيد." },
    { name: "محمد الشهري", stars: 4, text: "أجواء هادئة وخدمة سريعة. الحجز أونلاين وفّر علينا انتظار يوم الخميس." },
  ],
  food: [
    { name: "خالد المطيري", stars: 5, text: "طلبت من الجوال ووصلني خلال نصف ساعة، والسعر النهائي واضح من أول خطوة بدون مفاجآت." },
    { name: "نورة القحطاني", stars: 5, text: "الصور تشهّي والطلب سهل، وكود الخصم اشتغل على طول. صار طلبي الأسبوعي." },
    { name: "عبدالله الحربي", stars: 4, text: "أضفت للسلة وعدّلت الكمية بسهولة، والتأكيد وصلني برقم طلب واضح." },
  ],
  cafe: [
    { name: "ريم الدوسري", stars: 5, text: "أحجز ركني للعمل من الموقع، القهوة ثابتة الجودة والواي فاي سريع. مكاني المفضل." },
    { name: "فيصل العنزي", stars: 5, text: "القائمة مرتبة والأسعار واضحة، والماتشا عندهم من الأفضل في المدينة." },
    { name: "هند السبيعي", stars: 4, text: "أجواء مريحة وحجز سريع. أتمنى فروع أكثر قريب منا." },
  ],
  shop: [
    { name: "لمى الغامدي", stars: 5, text: "بحثت وفلترت ووصلت لطلبي بسرعة، الشحن كان مجانيًا فوق الحد ووصل قبل الموعد." },
    { name: "تركي الشمري", stars: 5, text: "دفعت عند الاستلام أول مرة، وبعدها صرت أطلب بثقة. الإرجاع سهل وواضح." },
    { name: "دانة الزهراني", stars: 4, text: "صور المنتجات مطابقة للواقع والتقييمات ساعدتني أختار. تجربة شراء مريحة." },
  ],
};
const trustSets = {
  restaurant: ["حجز مؤكد فورًا", "قائمة محدثة بالأسعار", "جلسات عائلية وخاصة", "مواقف قريبة"],
  food: ["توصيل سريع", "دفع عند الاستلام", "سعر نهائي بلا مفاجآت", "طلب خلال دقيقة"],
  cafe: ["حجز ركن فوري", "واي فاي سريع", "محاصيل طازجة", "طلب مسبق واستلام"],
  shop: ["شحن سريع", "دفع عند الاستلام وApple Pay", "إرجاع خلال 14 يومًا", "منتجات أصلية"],
};
const faqSets = {
  restaurant: [
    { q: "هل أحتاج حجزًا مسبقًا؟", a: "يُنصح بالحجز خاصة في عطلة نهاية الأسبوع، ويمكنك الحجز من الموقع خلال أقل من دقيقة مع تأكيد فوري." },
    { q: "هل توجد جلسات خاصة؟", a: "نعم، جلسات للعائلات والمناسبات الصغيرة، واذكر طلبك في ملاحظات الحجز." },
    { q: "هل الأسعار تشمل الضريبة؟", a: "جميع الأسعار المعروضة شاملة الضريبة، ولا توجد رسوم خفية عند الدفع." },
  ],
  food: [
    { q: "كم يستغرق التوصيل؟", a: "عادة 25–40 دقيقة داخل المدينة، ويصلك تأكيد برقم الطلب ووقت الوصول المتوقع." },
    { q: "ما طرق الدفع؟", a: "الدفع عند الاستلام، مدى، وApple Pay. السعر النهائي يظهر قبل تأكيد الطلب." },
    { q: "هل يوجد حد أدنى للطلب؟", a: "لا يوجد حد أدنى، والتوصيل مجاني للطلبات فوق الحد الموضح في السلة." },
  ],
  cafe: [
    { q: "هل أقدر أحجز ركن عمل؟", a: "نعم، احجز ركنك ووقتك من الموقع، وستجد طاولتك جاهزة عند وصولك." },
    { q: "هل يتوفر واي فاي؟", a: "واي فاي سريع مجاني للزبائن، مع مقابس شحن عند أغلب الطاولات." },
    { q: "هل تبيعون حبوب قهوة؟", a: "نعم، محاصيل مختصة تُحمّص أسبوعيًا ومتوفرة للشراء من المقهى أو الطلب أونلاين." },
  ],
  shop: [
    { q: "كم يستغرق الشحن؟", a: "داخل المدينة 24 ساعة، وبقية المناطق 2–4 أيام عمل، مع رقم تتبع يصلك فور الشحن." },
    { q: "ما سياسة الإرجاع والاستبدال؟", a: "إرجاع واستبدال خلال 14 يومًا بحالة المنتج الأصلية، واسترداد خلال 3–5 أيام عمل." },
    { q: "ما طرق الدفع المتاحة؟", a: "مدى، Visa، Apple Pay، والدفع عند الاستلام. كل التكاليف تظهر قبل إتمام الطلب." },
  ],
};
const offers = {
  mazaq: "عشاء لشخصين أيام الأسبوع — قائمة تذوق خاصة",
  "burger-house": "خصم 10% بكود TAKWEEN10 + توصيل مجاني فوق 75 ر.س",
  "lawz-bakery": "اطلب قبل 9 صباحًا واستلم مخبوزاتك طازجة",
  "cafe-rukn": "كوبك السادس مجانًا مع بطاقة الولاء",
  "cafe-layl": "أمسيات الخميس: مشروب ثانٍ بنصف السعر",
  "dar-anaqa": "شحن مجاني فوق 200 ر.س + إرجاع 14 يومًا",
  "tech-plus": "تقسيط بدون فوائد + شحن مجاني فوق 300 ر.س",
  nafahat: "عيّنة هدية مع كل طلب + تغليف هدايا مجاني",
  "souq-alyawm": "عروض الأسبوع + توصيل مجاني فوق 150 ر.س",
  "mandi-aldar": "وليمة عائلية: مندي لحم + دجاج + مشروبات بسعر خاص",
  "ward-wa-hadaya": "توصيل بنفس اليوم + بطاقة إهداء مجانية",
  "souq-alkhayr": "توصيل مجاني فوق 150 ر.س + خضار طازجة كل صباح",
  "salon-lamsa": "باقة العريس بخصم 20% أيام الأسبوع",
  "gym-power": "أول حصة تجريبية مجانًا + قياس جسم",
  "clinic-noor": "استشارة وكشف أول مجانًا",
  "aqar-aldar": "معاينة مجانية + استشارة تمويل",
  "cars-alkhaleej": "تجربة قيادة مجانية + فحص شامل",
  "jewel-dar": "تغليف هدايا فاخر + توصيل مؤمّن مجاني",
  "furniture-bayt": "توصيل وتركيب مجاني فوق 1000 ر.س",
  "dar-shawarma": "كومبو شاورما + بطاطس + مشروب بـ29 ر.س",
};
demos.forEach((d, di) => {
  d.rating = [4.9, 4.8, 4.9, 4.8, 4.7, 4.8, 4.9, 4.9, 4.7, 4.9, 4.8, 4.8][di] || 4.8;
  d.reviewsCount = [1284, 2317, 964, 1752, 1108, 3421, 2876, 1543, 4210, 1986, 1247, 3562][di] || 1000;
  d.reviews = reviewSets[d.type] || (d.type === "service" ? reviewSets.cafe : reviewSets.shop);
  d.trust = trustSets[d.type] || (d.type === "service" ? ["حجز موعد فوري", "تأكيد واتساب", "إلغاء مرن", "أسعار واضحة"] : trustSets.shop);
  d.faqs = faqSets[d.type] || (d.type === "service" ? faqSets.cafe : faqSets.shop);
  d.offer = offers[d.slug] || "";
  d.freeAbove = d.type === "shop" ? (d.slug === "tech-plus" ? 300 : d.slug === "dar-anaqa" ? 200 : 150) : 75;
  d.deliveryFee = d.type === "shop" ? 25 : 15;
  const enrich = (item, i) => {
    item.rating = item.rating || [4.9, 4.8, 4.7, 4.9, 4.6, 4.8][i % 6];
    item.reviews = item.reviews || [412, 268, 193, 521, 147, 309][i % 6];
    if (!item.badge && i === 1) item.badge = "جديد";
    if (!item.badge && i === 3) item.badge = "الأكثر مبيعًا";
    if (d.type !== "shop" && d.type !== "service") item.kcal = item.kcal || Math.round((item.price * 26 + (item.name.length * 37) % 180) / 10) * 10;
    item.tags = item.tags || (d.type === "shop" ? ["أصلي", "ضمان"] : ["cafe","bakery"].includes(d.type) || d.slug === "lawz-bakery" ? (i % 2 ? ["الأكثر طلبًا"] : ["طازج اليوم"]) : i % 3 === 0 ? ["الأكثر طلبًا"] : i % 3 === 1 ? ["حار"] : ["خيار خفيف"]);
    item.options = item.options || (
      d.slug === "dar-anaqa" ? ["S", "M", "L", "XL"]
      : d.slug === "ward-wa-hadaya" ? ["صغيرة", "متوسطة", "كبيرة", "مع بطاقة إهداء", "توصيل اليوم"]
      : d.slug === "souq-alkhayr" ? ["القياسي", "وزن أكبر", "بديل مشابه عند النفاد", "بدون بديل"]
      : d.slug === "lawz-bakery" ? ["حجم عادي", "حجم كبير", "تغليف هدية", "مع رسالة إهداء"]
      : d.type === "cafe" ? ["وسط", "كبير", "حليب شوفان", "بدون سكر", "ثلج أقل"]
      : d.type === "shop" ? ["القياسي", "الأكبر"]
      : ["بدون إضافات", "إضافة جبن +6", "حار أكثر", "بدون بصل"]);
    item.longDesc = item.longDesc || `${item.desc || item.spec || item.name} — يُحضّر/يُجهّز بعناية ويصلك كما في الصورة تمامًا. اختر خياراتك واطلب بضغطة، والسعر النهائي واضح قبل تأكيد الطلب.`;
    return item;
  };
  (d.products || []).forEach(enrich);
  (d.menu || []).forEach((s) => s.items.forEach(enrich));
});
