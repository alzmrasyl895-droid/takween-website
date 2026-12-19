import React, { Suspense, lazy, useEffect, useState } from "react";
import { Routes, Route, Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft, Eye, EyeOff, Globe2, LayoutDashboard, LogOut, MessageCircle,
  Plus, ShieldCheck, Trash2,
} from "lucide-react";
import { hasSupabase, supabase } from "./lib/supabase";
import Home, { Brand } from "./home.jsx";
const DemoPage = lazy(() => import("./demos.jsx"));

function Admin() {
  const [session, setSession] = useState(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [tab, setTab] = useState("requests");
  const [requests, setRequests] = useState([]);
  const [sites, setSites] = useState([]);
  const [settings, setSettings] = useState({ whatsapp: "", instagram: "" });
  const [notice, setNotice] = useState("");
  const [siteForm, setSiteForm] = useState({ title: "", category: "مطاعم", tag: "", desc: "", image: "", published: true });
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();

  useEffect(() => {
    document.title = "دخول الإدارة | تكوين";
    return () => { document.title = "تكوين | TAKWEEN — تصميم وتطوير المواقع"; };
  }, []);
  useEffect(() => {
    if (!hasSupabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => subscription.unsubscribe();
  }, []);

  async function load() {
    if (!hasSupabase) return;
    setLoading(true);
    const [r, s, st] = await Promise.all([
      supabase.from("requests").select("*").order("created_at", { ascending: false }),
      supabase.from("sites").select("*").order("created_at", { ascending: false }),
      supabase.from("site_settings").select("key,value"),
    ]);
    if (!r.error) setRequests(r.data || []);
    if (!s.error) setSites(s.data || []);
    if (st.data) { const x = {}; st.data.forEach((v) => (x[v.key] = v.value)); setSettings(x); }
    setLoading(false);
  }
  useEffect(() => { if (session) load(); }, [session]);

  async function login(e) {
    e.preventDefault();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setNotice("تعذر تسجيل الدخول. تحقق من البريد وكلمة المرور.");
  }
  async function saveSite(e) {
    e.preventDefault();
    const { error } = await supabase.from("sites").insert([siteForm]);
    setNotice(error ? "تعذر حفظ النموذج." : "تمت إضافة النموذج.");
    if (!error) {
      setSiteForm({ title: "", category: "مطاعم", tag: "", desc: "", image: "", published: true });
      load();
    }
  }
  async function removeSite(id) {
    if (!confirm("هل تريد حذف هذا النموذج؟")) return;
    const { error } = await supabase.from("sites").delete().eq("id", id);
    setNotice(error ? "تعذر الحذف." : "تم الحذف.");
    load();
  }
  async function saveSettings(e) {
    e.preventDefault();
    const rows = Object.entries(settings).map(([key, value]) => ({ key, value }));
    const { error } = await supabase.from("site_settings").upsert(rows, { onConflict: "key" });
    setNotice(error ? "تعذر حفظ الإعدادات." : "تم حفظ الإعدادات، وستظهر في الموقع فورًا.");
  }
  async function updateStatus(id, status) {
    const { error } = await supabase.from("requests").update({ status }).eq("id", id);
    if (!error) load();
  }
  async function logout() { await supabase.auth.signOut(); setSession(null); nav("/"); }

  if (!hasSupabase) {
    return (
      <div className="login-screen">
        <Brand />
        <div className="login-card">
          <ShieldCheck size={36} />
          <h1>لوحة إدارة تكوين</h1>
          <p>لأمان بيانات العملاء، اربط المشروع بقاعدة Supabase أولًا عبر متغيرات البيئة.</p>
          <Link className="btn btn-primary btn-block" to="/">العودة للموقع</Link>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="login-screen">
        <Brand />
        <form className="login-card" onSubmit={login}>
          <span className="eyebrow">مساحة خاصة</span>
          <h1>تسجيل دخول الإدارة</h1>
          <p>هذه المساحة مخصصة لمدير الموقع فقط.</p>
          <label>البريد الإلكتروني
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
              required placeholder="you@example.com" autoComplete="email" dir="ltr" />
          </label>
          <label>كلمة المرور
            <span className="pass-wrap">
              <input type={showPass ? "text" : "password"} value={password}
                onChange={(e) => setPassword(e.target.value)} required
                placeholder="••••••••" autoComplete="current-password" dir="ltr" />
              <button type="button" className="pass-toggle" onClick={() => setShowPass(!showPass)}
                aria-label={showPass ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}>
                {showPass ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </span>
          </label>
          <button className="btn btn-primary btn-block">دخول لوحة التحكم <ArrowLeft size={17} /></button>
          {notice && <div className="notice">{notice}</div>}
          <Link className="back-home" to="/">← العودة للموقع</Link>
        </form>
      </div>
    );
  }

  return (
    <div className="admin-shell">
      <aside className="admin-side">
        <Brand />
        <div className="admin-label">لوحة الإدارة</div>
        <button className={tab === "requests" ? "side-link active" : "side-link"} onClick={() => setTab("requests")}>
          <MessageCircle size={19} /> طلبات العملاء {requests.length > 0 && <em>{requests.length}</em>}
        </button>
        <button className={tab === "sites" ? "side-link active" : "side-link"} onClick={() => setTab("sites")}>
          <LayoutDashboard size={19} /> نماذج المعرض (بيانات قديمة)
        </button>
        <button className={tab === "settings" ? "side-link active" : "side-link"} onClick={() => setTab("settings")}>
          <Globe2 size={19} /> إعدادات التواصل
        </button>
        <button className="side-link logout" onClick={logout}><LogOut size={19} /> تسجيل الخروج</button>
        <Link className="back-site" to="/">← عرض الموقع</Link>
      </aside>
      <main className="admin-main">
        <div className="admin-top">
          <div>
            <span className="eyebrow">TAKWEEN CONTROL</span>
            <h1>{tab === "requests" ? "طلبات العملاء" : tab === "sites" ? "إدارة المعرض" : "إعدادات الموقع"}</h1>
          </div>
          <button className="btn btn-ghost" onClick={load}>تحديث البيانات ↻</button>
        </div>
        {notice && <div className="notice">{notice}</div>}
        {loading && <p className="muted">جارٍ تحميل البيانات...</p>}

        {tab === "requests" && (
          <div className="admin-table-wrap">
            <table>
              <thead><tr><th>العميل</th><th>رقم التواصل</th><th>النشاط</th><th>التفاصيل</th><th>الحالة</th><th>التاريخ</th></tr></thead>
              <tbody>
                {requests.map((r) => (
                  <tr key={r.id}>
                    <td>{r.name}</td>
                    <td dir="ltr">{r.phone}</td>
                    <td>{r.business || "—"}</td>
                    <td>{r.details || "—"}</td>
                    <td>
                      <select value={r.status || "جديد"} onChange={(e) => updateStatus(r.id, e.target.value)}>
                        <option>جديد</option><option>قيد التواصل</option><option>مكتمل</option><option>ملغي</option>
                      </select>
                    </td>
                    <td>{new Date(r.created_at).toLocaleDateString("ar-SA")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!requests.length && !loading && <div className="empty-state">لا توجد طلبات حتى الآن. أول طلب من عميل سيظهر هنا.</div>}
          </div>
        )}

        {tab === "sites" && (
          <>
            <p className="notice">المعرض العام يعرض الآن النماذج التجريبية الحية من الكود مباشرة، فهذه القائمة بيانات قديمة لا تظهر للزوار.</p>
            <div className="admin-content-grid">
              <form className="admin-form" onSubmit={saveSite}>
                <h3><Plus size={18} /> إضافة نموذج (بيانات)</h3>
                <label>اسم النموذج<input required value={siteForm.title} onChange={(e) => setSiteForm({ ...siteForm, title: e.target.value })} /></label>
                <label>التصنيف
                  <select value={siteForm.category} onChange={(e) => setSiteForm({ ...siteForm, category: e.target.value })}>
                    <option>مطاعم</option><option>مقاهي</option><option>متاجر</option>
                  </select>
                </label>
                <label>الوصف المختصر<input value={siteForm.tag} onChange={(e) => setSiteForm({ ...siteForm, tag: e.target.value })} /></label>
                <label>وصف النموذج<input value={siteForm.desc} onChange={(e) => setSiteForm({ ...siteForm, desc: e.target.value })} /></label>
                <label>رابط الصورة<input type="url" required value={siteForm.image} onChange={(e) => setSiteForm({ ...siteForm, image: e.target.value })} /></label>
                <label className="check-field">
                  <input type="checkbox" checked={siteForm.published}
                    onChange={(e) => setSiteForm({ ...siteForm, published: e.target.checked })} />
                  منشور
                </label>
                <button className="btn btn-primary">حفظ النموذج</button>
              </form>
              <div className="admin-list">
                <h3>النماذج الحالية ({sites.length})</h3>
                {sites.map((s) => (
                  <div className="admin-site" key={s.id}>
                    <img src={s.image} alt="" />
                    <span><b>{s.title}</b><small>{s.category} · {s.published ? "منشور" : "مسودة"}</small></span>
                    <button onClick={() => removeSite(s.id)} aria-label="حذف"><Trash2 size={17} /></button>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {tab === "settings" && (
          <form className="admin-form settings-form" onSubmit={saveSettings}>
            <h3>بيانات التواصل التي تظهر في الموقع</h3>
            <label>رقم واتساب مع مفتاح الدولة
              <input dir="ltr" placeholder="967714402608" value={settings.whatsapp || ""}
                onChange={(e) => setSettings({ ...settings, whatsapp: e.target.value })} />
            </label>
            <label>رابط إنستغرام
              <input dir="ltr" placeholder="https://instagram.com/..." value={settings.instagram || ""}
                onChange={(e) => setSettings({ ...settings, instagram: e.target.value })} />
            </label>
            <button className="btn btn-primary">حفظ الإعدادات</button>
          </form>
        )}
      </main>
    </div>
  );
}

function NotFound() {
  useEffect(() => {
    document.title = "الصفحة غير موجودة | تكوين";
    return () => { document.title = "تكوين | TAKWEEN — تصميم وتطوير المواقع"; };
  }, []);
  return (
    <main className="demo-missing">
      <span className="eyebrow">404</span>
      <h1>هذه الصفحة غير موجودة</h1>
      <p>ربما تغيّر الرابط أو كُتب خطأ. ارجع للرئيسية أو تصفح النماذج التجريبية.</p>
      <Link className="btn btn-primary" to="/">العودة للرئيسية</Link>
      <Link className="btn btn-ghost" to="/#gallery">تصفح النماذج التجريبية</Link>
    </main>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/demo/:slug" element={<Suspense fallback={<main className="demo-missing"><p>جارٍ تحميل النموذج التجريبي...</p></main>}><DemoPage /></Suspense>} />
      <Route path="/admin" element={<Admin />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
