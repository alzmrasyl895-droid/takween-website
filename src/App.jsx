import React, { useEffect, useMemo, useState } from "react";
import { Routes, Route, Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowUpLeft, ArrowLeft, ArrowRight, Menu, X, Sparkles, MonitorSmartphone, Code2, Palette, CheckCircle2, Send, Instagram, MessageCircle, Globe2, LayoutDashboard, LogOut, Plus, Trash2, Eye, ExternalLink, ShieldCheck, ChevronDown } from "lucide-react";
import { hasSupabase, supabase } from "./lib/supabase";

const GOLD = "#C9A45C";
const demoSites = [
  { id:"s1", title:"مطعم مذاق", category:"مطاعم", tag:"مطعم فاخر", desc:"تجربة رقمية شهية تبدأ من أول زيارة.", image:"https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1200&q=85", tone:"restaurant" },
  { id:"s2", title:"برجر هاوس", category:"مطاعم", tag:"برغر", desc:"هوية جريئة وقائمة طعام سهلة التصفح.", image:"https://images.unsplash.com/photo-1550547660-d9450f859349?w=1200&q=85", tone:"burger" },
  { id:"s3", title:"كافيه رُكن", category:"مقاهي", tag:"مقهى مختص", desc:"هدوء بصري يعكس جودة التجربة.", image:"https://images.unsplash.com/photo-1445116572660-236099ec97a0?w=1200&q=85", tone:"coffee" },
  { id:"s4", title:"دار الأناقة", category:"متاجر", tag:"أزياء", desc:"واجهة راقية تبرز المنتجات والتفاصيل.", image:"https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1200&q=85", tone:"fashion" },
  { id:"s5", title:"تقنية بلس", category:"متاجر", tag:"إلكترونيات", desc:"عرض منظم للمنتجات والمواصفات.", image:"https://images.unsplash.com/photo-1498049794561-7780e7231661?w=1200&q=85", tone:"tech" },
  { id:"s6", title:"نفحات", category:"متاجر", tag:"عطور", desc:"حضور أنيق يترجم شخصية العلامة.", image:"https://images.unsplash.com/photo-1541643600914-78b084683601?w=1200&q=85", tone:"perfume" },
  { id:"s7", title:"سفرة", category:"مطاعم", tag:"وجبات سريعة", desc:"رحلة طلب واضحة وسريعة على الجوال.", image:"https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=1200&q=85", tone:"food" },
  { id:"s8", title:"سوق اليوم", category:"متاجر", tag:"متجر عام", desc:"تصميم مرن لمتجر متعدد الأقسام.", image:"https://images.unsplash.com/photo-1607082349566-187342175e2f?w=1200&q=85", tone:"store" }
];
const services = [
  { icon:MonitorSmartphone, title:"تصميم مواقع احترافية", text:"واجهات متجاوبة ومدروسة تمنح علامتك حضورًا رقميًا قويًا." },
  { icon:Code2, title:"تطوير وبرمجة", text:"مواقع سريعة وعملية، مبنية لتعمل بثبات على مختلف الأجهزة." },
  { icon:Palette, title:"هوية وتجربة مستخدم", text:"تنسيق بصري وتجربة استخدام واضحة تقرّب العميل من هدفه." },
  { icon:Globe2, title:"متاجر إلكترونية", text:"واجهات متاجر منظمة تسهّل استكشاف المنتجات والتواصل." }
];

function Brand({small=false}) {
  return <Link to="/" className={`brand ${small?"brand-small":""}`} aria-label="تكوين الرئيسية">
    <span className="brand-mark"><i></i><i></i><i></i></span>
    <span><b>تكوين</b><small>TAKWEEN</small></span>
  </Link>;
}
function Header() {
  const [open,setOpen]=useState(false);
  const loc=useLocation();
  useEffect(()=>setOpen(false),[loc.pathname]);
  return <header className="header">
    <div className="container nav-wrap">
      <Brand />
      <nav className={open?"nav nav-open":"nav"}>
        <a href="/#home">الرئيسية</a><a href="/#gallery">معرض المواقع</a><a href="/#services">خدماتنا</a><a href="/#about">من نحن</a><a href="/#contact">تواصل معنا</a>
      </nav>
      <a className="btn btn-gold nav-cta" href="/#contact">اطلب موقعك <ArrowUpLeft size={16}/></a>
      <button className="menu-btn" onClick={()=>setOpen(!open)} aria-label="القائمة">{open?<X/>:<Menu/>}</button>
    </div>
  </header>;
}
function SectionHead({eyebrow,title,desc,center=false}) {
  return <div className={`section-head ${center?"center":""}`}><span className="eyebrow">{eyebrow}</span><h2>{title}</h2>{desc&&<p>{desc}</p>}</div>;
}
function SiteCard({site,onRequest}) {
  return <article className="site-card">
    <div className="site-image"><img src={site.image} alt={site.title} loading="lazy"/><span className="site-tag">{site.tag}</span><button className="preview-btn" onClick={()=>onRequest(site.title)}>أريد موقعًا مشابهًا <ArrowUpLeft size={15}/></button></div>
    <div className="site-info"><div><h3>{site.title}</h3><p>{site.desc}</p></div><span className="card-arrow"><ArrowUpLeft size={18}/></span></div>
  </article>;
}
function RequestModal({open,close,selected}) {
  const [form,setForm]=useState({name:"",phone:"",business:"",details:""});
  const [busy,setBusy]=useState(false),[message,setMessage]=useState("");
  useEffect(()=>{if(open){setForm(f=>({...f,business:selected||f.business}));setMessage("");}},[open,selected]);
  if(!open)return null;
  const update=e=>setForm({...form,[e.target.name]:e.target.value});
  async function submit(e){
    e.preventDefault();setBusy(true);setMessage("");
    try{
      if(hasSupabase){
        const {error}=await supabase.from("requests").insert([{...form, status:"جديد"}]);
        if(error)throw error;
        setMessage("وصل طلبك بنجاح! سنتواصل معك قريبًا.");
      }else{
        const items=JSON.parse(localStorage.getItem("takween_requests")||"[]");
        items.unshift({...form,id:Date.now(),created_at:new Date().toISOString(),status:"جديد"});
        localStorage.setItem("takween_requests",JSON.stringify(items));
        setMessage("تم حفظ الطلب في هذا المتصفح للمعاينة. فعّل قاعدة البيانات لاستقبال طلبات العملاء فعليًا.");
      }
      setForm({name:"",phone:"",business:"",details:""});
    }catch(err){setMessage("تعذر إرسال الطلب. تأكد من إعداد قاعدة البيانات ثم حاول مجددًا.");}
    setBusy(false);
  }
  return <div className="modal-backdrop" onMouseDown={close}><div className="modal" onMouseDown={e=>e.stopPropagation()}>
    <button className="modal-close" onClick={close}><X/></button><span className="eyebrow">ابدأ مشروعك</span><h2>خلّنا نصنع حضورك الرقمي</h2><p className="muted">أرسل تفاصيلك الأولية وسنتواصل معك لمناقشة المشروع.</p>
    <form onSubmit={submit} className="form-grid">
      <label>الاسم<input required name="name" value={form.name} onChange={update} placeholder="اسمك"/></label>
      <label>رقم التواصل<input required name="phone" value={form.phone} onChange={update} placeholder="05xxxxxxxx" inputMode="tel"/></label>
      <label className="full">نوع النشاط أو الموقع<input name="business" value={form.business} onChange={update} placeholder="مثال: متجر عطور، مطعم..."/></label>
      <label className="full">تفاصيل إضافية<textarea name="details" rows="3" value={form.details} onChange={update} placeholder="اكتب لنا فكرتك باختصار..."/></label>
      <button className="btn btn-gold full" disabled={busy}>{busy?"جارٍ الإرسال...":"إرسال الطلب"} <Send size={16}/></button>
    </form>{message&&<div className="notice">{message}</div>}
  </div></div>;
}
function Home() {
  const [sites,setSites]=useState(demoSites),[filter,setFilter]=useState("الكل"),[modal,setModal]=useState(false),[selected,setSelected]=useState("");
  const [settings,setSettings]=useState({whatsapp:"",instagram:""});
  useEffect(()=>{
    if(hasSupabase){
      supabase.from("sites").select("*").eq("published",true).order("created_at",{ascending:false}).then(({data})=>{if(data?.length)setSites(data);});
      supabase.from("site_settings").select("key,value").then(({data})=>{if(data){const s={};data.forEach(x=>s[x.key]=x.value);setSettings(s);}});
    }
  },[]);
  const categories=["الكل","مطاعم","مقاهي","متاجر"];
  const filtered=filter==="الكل"?sites:sites.filter(s=>s.category===filter);
  const request=title=>{setSelected(title||"");setModal(true);};
  return <>
    <Header/>
    <main>
      <section className="hero" id="home"><div className="hero-glow"></div><div className="container hero-grid">
        <div className="hero-copy"><span className="eyebrow"><span className="dot"></span> نصنع حضورك الرقمي</span>
          <h1>فكرتك تستحق<br/><em>واجهة استثنائية.</em></h1>
          <p>نحوّل أفكارك إلى مواقع إلكترونية أنيقة وعملية، تجمع بين قوة التصميم وسهولة الاستخدام لتترك انطباعًا يدوم.</p>
          <div className="hero-actions"><a className="btn btn-gold" href="#gallery">اكتشف أعمالنا <ArrowUpLeft size={17}/></a><button className="btn btn-outline" onClick={()=>request("")}>اطلب موقعك <ArrowLeft size={17}/></button></div>
          <div className="hero-proof"><div className="proof-mark">✦</div><span><b>تصميم يلفت الانتباه</b><small>وتجربة تبني الثقة</small></span><div className="proof-line"></div><span><b>من الفكرة إلى الإطلاق</b><small>بخطوات واضحة</small></span></div>
        </div>
        <div className="hero-visual"><div className="visual-orbit orbit-one"></div><div className="visual-orbit orbit-two"></div><div className="visual-window"><div className="window-top"><span></span><span></span><span></span><b>TAKWEEN.STUDIO</b></div><div className="window-content"><div className="mock-nav"><strong>مَدى</strong><span>الرئيسية　 خدماتنا　 أعمالنا</span><small>ابدأ الآن</small></div><div className="mock-hero"><div><small>تجربة مختلفة</small><h3>حضور يليق<br/>بأفكارك.</h3><p>نصنع التفاصيل التي تصنع الفرق.</p><i>اكتشف المزيد ↗</i></div><div className="mock-art"><div className="art-circle"></div><div className="art-leaf"></div></div></div><div className="mock-bottom"><span></span><span></span><span></span></div></div></div><div className="float-chip chip-top"><Sparkles size={15}/> تفاصيل تصنع الفرق</div><div className="float-chip chip-bottom"><CheckCircle2 size={15}/> تجربة متكاملة</div></div>
      </div><a className="scroll-cue" href="#gallery">اكتشف المزيد <span></span></a></section>

      <section className="stats-strip"><div className="container stats-grid"><div><b>01</b><span>فكرة واضحة</span></div><div><b>02</b><span>تصميم مدروس</span></div><div><b>03</b><span>تطوير متقن</span></div><div><b>04</b><span>إطلاق بثقة</span></div></div></section>

      <section className="section gallery-section" id="gallery"><div className="container"><SectionHead eyebrow="معرض الأعمال" title="مساحات رقمية تلهمك" desc="تعرّف على نماذج متنوعة، واختر الأسلوب الأقرب لفكرتك لنصنع لك تجربة خاصة."/>
        <div className="filters">{categories.map(c=><button key={c} className={filter===c?"filter active":"filter"} onClick={()=>setFilter(c)}>{c}</button>)}</div>
        <div className="sites-grid">{filtered.map(s=><SiteCard key={s.id} site={s} onRequest={request}/>)}</div>
        <div className="center more-note">كل مشروع نصممه يبدأ من احتياجك، وليس من قالب جاهز.</div>
      </div></section>

      <section className="section services-section" id="services"><div className="container"><SectionHead eyebrow="ماذا نقدم؟" title="كل ما يحتاجه حضورك الرقمي" desc="حلول متكاملة تساعد مشروعك على الظهور بصورة احترافية." center/>
        <div className="services-grid">{services.map((s,i)=><article className="service-card" key={s.title}><span className="service-num">0{i+1}</span><div className="service-icon"><s.icon size={23}/></div><h3>{s.title}</h3><p>{s.text}</p><ArrowUpLeft className="service-arrow" size={19}/></article>)}</div>
      </div></section>

      <section className="section about-section" id="about"><div className="container about-grid"><div className="about-art"><div className="about-frame"><span className="frame-label">DESIGN WITH PURPOSE</span><div className="big-mark"><i></i><i></i><i></i></div><span className="frame-bottom">TAKWEEN / DIGITAL EXPERIENCE</span></div><div className="about-stamp">نصنع<br/>الفرق</div></div><div className="about-copy"><SectionHead eyebrow="من نحن" title="التفاصيل الصغيرة تصنع تجربة كبيرة" desc="في تكوين، نؤمن أن الموقع ليس مجرد صفحة على الإنترنت؛ بل هو واجهة مشروعك، ومساحة لبناء الثقة، وطريقة ذكية للتواصل مع عملائك."/><ul className="check-list"><li><CheckCircle2/> تصميم يعبّر عن هوية نشاطك</li><li><CheckCircle2/> تجربة سهلة على الجوال والكمبيوتر</li><li><CheckCircle2/> اهتمام بالأداء والتفاصيل</li></ul><a className="text-link" href="#contact">تعرّف على طريقة العمل <ArrowLeft size={17}/></a></div></div></section>

      <section className="cta-band"><div className="container cta-content"><div><span className="eyebrow">الخطوة الأولى تبدأ هنا</span><h2>جاهز تنقل فكرتك<br/>إلى مساحة أوسع؟</h2></div><button className="btn btn-gold" onClick={()=>request("")}>ابدأ مشروعك الآن <ArrowUpLeft size={17}/></button></div></section>

      <section className="section contact-section" id="contact"><div className="container contact-grid"><div><SectionHead eyebrow="تواصل معنا" title="خلّنا نسمع فكرتك" desc="شاركنا نبذة عن مشروعك، وسنعود إليك لمناقشة الخطوة المناسبة."/><div className="contact-methods">{settings.whatsapp&&<a href={`https://wa.me/${settings.whatsapp.replace(/\D/g,"")}`} target="_blank" rel="noreferrer"><MessageCircle/> تواصل عبر واتساب <ArrowUpLeft size={15}/></a>}{settings.instagram&&<a href={settings.instagram} target="_blank" rel="noreferrer"><Instagram/> حساب إنستغرام <ArrowUpLeft size={15}/></a>}<span><Globe2/> نعمل على مشاريع من مختلف المناطق</span></div></div><div className="contact-card"><span className="eyebrow">ابدأ الآن</span><h3>كل فكرة كبيرة تبدأ برسالة.</h3><p>أرسل طلبك وسنساعدك في تحويل احتياجك إلى خطة واضحة.</p><button className="btn btn-gold" onClick={()=>request("")}>أرسل طلبك <ArrowUpLeft size={17}/></button><div className="contact-card-mark">تكوين</div></div></div></section>
    </main>
    <footer className="footer"><div className="container footer-main"><Brand/><p>نصنع حضورًا رقميًا يليق بطموحك.</p><div className="footer-links"><a href="#home">الرئيسية</a><a href="#gallery">الأعمال</a><a href="#services">الخدمات</a><a href="#contact">تواصل معنا</a><Link to="/admin">دخول الإدارة</Link></div></div><div className="container footer-bottom"><span>© {new Date().getFullYear()} TAKWEEN. جميع الحقوق محفوظة.</span><span>صُنع بعناية في تكوين</span></div></footer>
    <RequestModal open={modal} close={()=>setModal(false)} selected={selected}/>
  </>;
}
function Admin() {
  const [session,setSession]=useState(null),[email,setEmail]=useState(""),[password,setPassword]=useState(""),[tab,setTab]=useState("requests"),[requests,setRequests]=useState([]),[sites,setSites]=useState([]),[settings,setSettings]=useState({whatsapp:"",instagram:""}),[notice,setNotice]=useState("");
  const [siteForm,setSiteForm]=useState({title:"",category:"مطاعم",tag:"",desc:"",image:"",published:true});
  const [loading,setLoading]=useState(false),nav=useNavigate();
  useEffect(()=>{if(!hasSupabase)return;supabase.auth.getSession().then(({data})=>setSession(data.session));const {data:{subscription}}=supabase.auth.onAuthStateChange((_e,s)=>setSession(s));return()=>subscription.unsubscribe();},[]);
  async function load(){
    if(!hasSupabase)return;
    setLoading(true);
    const [r,s,st]=await Promise.all([supabase.from("requests").select("*").order("created_at",{ascending:false}),supabase.from("sites").select("*").order("created_at",{ascending:false}),supabase.from("site_settings").select("key,value")]);
    if(!r.error)setRequests(r.data||[]);if(!s.error)setSites(s.data||[]);
    if(st.data){const x={};st.data.forEach(v=>x[v.key]=v.value);setSettings(x);}
    setLoading(false);
  }
  useEffect(()=>{if(session)load();},[session]);
  async function login(e){e.preventDefault();const {error}=await supabase.auth.signInWithPassword({email,password});if(error)setNotice("تعذر تسجيل الدخول. تحقق من البيانات.");}
  async function saveSite(e){e.preventDefault();const {error}=await supabase.from("sites").insert([siteForm]);setNotice(error?"تعذر حفظ النموذج.":"تمت إضافة النموذج.");if(!error){setSiteForm({title:"",category:"مطاعم",tag:"",desc:"",image:"",published:true});load();}}
  async function removeSite(id){if(!confirm("هل تريد حذف هذا النموذج؟"))return;const {error}=await supabase.from("sites").delete().eq("id",id);setNotice(error?"تعذر الحذف.":"تم الحذف.");load();}
  async function saveSettings(e){e.preventDefault();const rows=Object.entries(settings).map(([key,value])=>({key,value}));const {error}=await supabase.from("site_settings").upsert(rows,{onConflict:"key"});setNotice(error?"تعذر حفظ الإعدادات.":"تم حفظ الإعدادات.");}
  async function updateStatus(id,status){const {error}=await supabase.from("requests").update({status}).eq("id",id);if(!error)load();}
  async function logout(){await supabase.auth.signOut();setSession(null);nav("/");}
  if(!hasSupabase)return <div className="setup-screen"><Brand/><div className="setup-card"><ShieldCheck size={35}/><h1>لوحة إدارة تكوين</h1><p>لأمان بيانات العملاء، اربط المشروع بقاعدة Supabase أولًا. أضف مفاتيح المشروع في ملف <code>.env</code> ثم نفّذ تعليمات الإعداد في README.</p><Link className="btn btn-gold" to="/">العودة للموقع</Link></div></div>;
  if(!session)return <div className="login-screen"><Brand/><form className="login-card" onSubmit={login}><span className="eyebrow">مساحة خاصة</span><h1>تسجيل دخول الإدارة</h1><p>هذه المساحة مخصصة لمدير الموقع فقط.</p><label>البريد الإلكتروني<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required/></label><label>كلمة المرور<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required/></label><button className="btn btn-gold">دخول لوحة التحكم <ArrowUpLeft size={16}/></button>{notice&&<div className="notice">{notice}</div>}</form></div>;
  return <div className="admin-shell"><aside className="admin-side"><Brand/><div className="admin-label">لوحة الإدارة</div><button className={tab==="requests"?"side-link active":"side-link"} onClick={()=>setTab("requests")}><MessageCircle/> طلبات العملاء</button><button className={tab==="sites"?"side-link active":"side-link"} onClick={()=>setTab("sites")}><LayoutDashboard/> معرض المواقع</button><button className={tab==="settings"?"side-link active":"side-link"} onClick={()=>setTab("settings")}><Globe2/> إعدادات التواصل</button><button className="side-link logout" onClick={logout}><LogOut/> تسجيل الخروج</button><Link className="back-site" to="/">← عرض الموقع</Link></aside>
    <main className="admin-main"><div className="admin-top"><div><span className="eyebrow">TAKWEEN CONTROL</span><h1>{tab==="requests"?"طلبات العملاء":tab==="sites"?"إدارة المعرض":"إعدادات الموقع"}</h1></div><button className="btn btn-outline" onClick={load}>تحديث البيانات ↻</button></div>
      {notice&&<div className="notice">{notice}</div>}
      {loading&&<p className="muted">جارٍ تحميل البيانات...</p>}
      {tab==="requests"&&<div className="admin-table-wrap"><table><thead><tr><th>العميل</th><th>رقم التواصل</th><th>النشاط</th><th>التفاصيل</th><th>الحالة</th><th>التاريخ</th></tr></thead><tbody>{requests.map(r=><tr key={r.id}><td>{r.name}</td><td dir="ltr">{r.phone}</td><td>{r.business||"—"}</td><td>{r.details||"—"}</td><td><select value={r.status||"جديد"} onChange={e=>updateStatus(r.id,e.target.value)}><option>جديد</option><option>قيد التواصل</option><option>مكتمل</option><option>ملغي</option></select></td><td>{new Date(r.created_at).toLocaleDateString("ar-SA")}</td></tr>)}</tbody></table>{!requests.length&&!loading&&<div className="empty-state">لا توجد طلبات حتى الآن.</div>}</div>}
      {tab==="sites"&&<div className="admin-content-grid"><form className="admin-form" onSubmit={saveSite}><h3><Plus size={18}/> إضافة نموذج جديد</h3><label>اسم النموذج<input required value={siteForm.title} onChange={e=>setSiteForm({...siteForm,title:e.target.value})}/></label><label>التصنيف<select value={siteForm.category} onChange={e=>setSiteForm({...siteForm,category:e.target.value})}><option>مطاعم</option><option>مقاهي</option><option>متاجر</option></select></label><label>الوصف المختصر<input value={siteForm.tag} onChange={e=>setSiteForm({...siteForm,tag:e.target.value})}/></label><label>وصف النموذج<input value={siteForm.desc} onChange={e=>setSiteForm({...siteForm,desc:e.target.value})}/></label><label>رابط الصورة<input type="url" required value={siteForm.image} onChange={e=>setSiteForm({...siteForm,image:e.target.value})}/></label><label className="check-field"><input type="checkbox" checked={siteForm.published} onChange={e=>setSiteForm({...siteForm,published:e.target.checked})}/> نشر النموذج في المعرض</label><button className="btn btn-gold">حفظ النموذج</button></form><div className="admin-list"><h3>النماذج الحالية ({sites.length})</h3>{sites.map(s=><div className="admin-site" key={s.id}><img src={s.image} alt=""/><span><b>{s.title}</b><small>{s.category} · {s.published?"منشور":"مسودة"}</small></span><button onClick={()=>removeSite(s.id)} aria-label="حذف"><Trash2 size={17}/></button></div>)}</div></div>}
      {tab==="settings"&&<form className="admin-form settings-form" onSubmit={saveSettings}><h3>بيانات التواصل التي تظهر في الموقع</h3><label>رقم واتساب مع مفتاح الدولة<input dir="ltr" placeholder="9665xxxxxxxx" value={settings.whatsapp||""} onChange={e=>setSettings({...settings,whatsapp:e.target.value})}/></label><label>رابط إنستغرام<input dir="ltr" placeholder="https://instagram.com/..." value={settings.instagram||""} onChange={e=>setSettings({...settings,instagram:e.target.value})}/></label><button className="btn btn-gold">حفظ الإعدادات</button></form>}
    </main></div>;
}
export default function App(){return <Routes><Route path="/" element={<Home/>}/><Route path="/admin" element={<Admin/>}/></Routes>;}
