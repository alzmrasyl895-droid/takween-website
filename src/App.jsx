import React, { Suspense, lazy, useEffect, useMemo, useState } from "react";
import { Routes, Route, Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft, BarChart3, Building2, CalendarDays, CheckCircle2, Download,
  Eye, EyeOff, Globe2, Inbox, LayoutDashboard, LogOut, MessageCircle,
  Plus, Search, ShieldCheck, Trash2, TrendingUp,
} from "lucide-react";
import { hasSupabase, supabase } from "./lib/supabase";
import Home, { Brand } from "./home.jsx";
const DemoPage = lazy(() => import("./demos.jsx"));

const STATUSES = ["جديد", "قيد التواصل", "مكتمل", "ملغي"];

function parseJson(value, fallback) {
  try { return value ? JSON.parse(value) : fallback; } catch { return fallback; }
}
function startOfDay(d) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
function daysAgo(n) { const x = startOfDay(new Date()); x.setDate(x.getDate() - n); return x; }
function fmtDate(v) {
  return new Date(v).toLocaleDateString("ar-SA", { day: "numeric", month: "short" });
}
// A dashboard session only counts after the email code step: the JWT's amr
// claim must show an "otp" sign-in. A password-only session is not enough,
// and the database policies enforce the same rule.
function sessionVerified(s) {
  if (!s?.access_token) return false;
  try {
    const payload = JSON.parse(atob(s.access_token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return (payload.amr || []).some((m) => m.method === "otp");
  } catch { return false; }
}

function Admin() {
  const [session, setSession] = useState(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loginStep, setLoginStep] = useState("password"); // password -> email code
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState("overview");
  const [requests, setRequests] = useState([]);
  const [sites, setSites] = useState([]);
  const [settings, setSettings] = useState({ whatsapp: "", instagram: "" });
  const [branches, setBranches] = useState([]);
  const [reqBranch, setReqBranch] = useState({});
  const [branchForm, setBranchForm] = useState({ name: "", city: "", whatsapp: "", active: true });
  const [editingBranch, setEditingBranch] = useState(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("الكل");
  const [branchFilter, setBranchFilter] = useState("الكل");
  const [notice, setNotice] = useState("");
  const [siteForm, setSiteForm] = useState({ title: "", category: "مطاعم", tag: "", desc: "", image: "", published: true });
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();

  useEffect(() => {
    document.title = "لوحة تحكم تكوين | TAKWEEN";
    return () => { document.title = "تكوين | TAKWEEN — تصميم مواقع ومتاجر للمطاعم والمحلات في اليمن والسعودية"; };
  }, []);
  useEffect(() => {
    if (!hasSupabase) return;
    supabase.auth.getSession().then(async ({ data }) => {
      if (data.session && !sessionVerified(data.session)) {
        await supabase.auth.signOut();
        setNotice("لأمانك، سجّل الدخول من جديد: بريدك وكلمة المرور ثم كود يصلك على البريد.");
        setSession(null);
      } else setSession(data.session);
    });
    if (window.location.hash.includes("type=recovery")) setLoginStep("reset");
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === "PASSWORD_RECOVERY") { setLoginStep("reset"); setSession(null); return; }
      setSession(sessionVerified(s) ? s : null);
    });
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
    if (st.data) {
      const x = {}; st.data.forEach((v) => (x[v.key] = v.value));
      setSettings({ whatsapp: x.whatsapp || "", instagram: x.instagram || "" });
      setBranches(parseJson(x.branches, []));
      setReqBranch(parseJson(x.request_branches, {}));
    }
    setLoading(false);
  }
  useEffect(() => { if (session) load(); }, [session]);

  async function saveSetting(key, value) {
    const { error } = await supabase.from("site_settings").upsert([{ key, value }], { onConflict: "key" });
    return error;
  }

  async function sendCode() {
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: { shouldCreateUser: false, emailRedirectTo: `${window.location.origin}/admin` },
    });
    return error;
  }
  async function login(e) {
    e.preventDefault();
    setBusy(true); setNotice("");
    // Step 1: prove the password, then drop that session immediately.
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(), password,
    });
    if (error) {
      setBusy(false);
      setNotice("تعذر تسجيل الدخول. تحقق من البريد وكلمة المرور.");
      return;
    }
    await supabase.auth.signOut();
    // Step 2: a one-time code to the same email is what opens the dashboard.
    const otpError = await sendCode();
    setBusy(false);
    if (otpError) {
      setNotice("كلمة المرور صحيحة، لكن تعذر إرسال الكود الآن. انتظر دقيقة وحاول من جديد.");
      return;
    }
    setPassword("");
    setLoginStep("code");
    setNotice(`أرسلنا رسالة دخول إلى ${email.trim()} — افتح بريدك: إما اكتب الكود هنا، أو اضغط رابط الدخول في الرسالة وستفتح اللوحة.`);
  }
  async function verifyCode(e) {
    e.preventDefault();
    setBusy(true); setNotice("");
    const { data, error } = await supabase.auth.verifyOtp({
      email: email.trim().toLowerCase(), token: code.trim(), type: "email",
    });
    setBusy(false);
    if (error || !sessionVerified(data.session)) {
      setNotice("الكود غير صحيح أو انتهت صلاحيته. تحقق منه أو اطلب كودًا جديدًا.");
      return;
    }
    setCode("");
    setSession(data.session);
  }
  async function forgotPassword() {
    if (!email.trim()) { setNotice("اكتب بريدك أولًا، ثم اضغط نسيت كلمة المرور."); return; }
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: `${window.location.origin}/admin`,
    });
    setBusy(false);
    setNotice(error ? "تعذر إرسال رابط التغيير الآن، حاول بعد دقيقة."
      : `أرسلنا رابط تغيير كلمة المرور إلى ${email.trim()} — افتحه من بريدك.`);
  }
  async function resetPassword(e) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setBusy(false);
    if (error) { setNotice("تعذر تغيير كلمة المرور. اختر كلمة أطول وحاول من جديد."); return; }
    await supabase.auth.signOut();
    setNewPassword(""); setLoginStep("password");
    setNotice("تم تغيير كلمة مرور اللوحة ✅ سجّل الدخول بالجديدة، وسيصلك كود التأكيد.");
  }
  async function resendCode() {
    setBusy(true);
    const error = await sendCode();
    setBusy(false);
    setNotice(error
      ? "انتظر دقيقة قبل طلب كود جديد."
      : `أرسلنا رسالة دخول جديدة إلى ${email.trim()}.`);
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
    setRequests((xs) => xs.map((r) => (r.id === id ? { ...r, status } : r)));
    const { error } = await supabase.from("requests").update({ status }).eq("id", id);
    if (error) { setNotice("تعذر تحديث الحالة."); load(); }
  }
  async function assignBranch(requestId, branchId) {
    const next = { ...reqBranch };
    if (branchId) next[requestId] = branchId; else delete next[requestId];
    setReqBranch(next);
    const error = await saveSetting("request_branches", JSON.stringify(next));
    if (error) setNotice("تعذر ربط الطلب بالفرع.");
  }
  async function saveBranch(e) {
    e.preventDefault();
    let next;
    if (editingBranch) {
      next = branches.map((b) => (b.id === editingBranch ? { ...b, ...branchForm } : b));
    } else {
      next = [...branches, { id: `b${Date.now()}`, ...branchForm }];
    }
    setBranches(next);
    const error = await saveSetting("branches", JSON.stringify(next));
    setNotice(error ? "تعذر حفظ الفرع." : editingBranch ? "تم تحديث الفرع." : "تمت إضافة الفرع وربطه باللوحة.");
    setBranchForm({ name: "", city: "", whatsapp: "", active: true });
    setEditingBranch(null);
  }
  async function removeBranch(id) {
    if (!confirm("حذف هذا الفرع؟ طلباته ستصبح غير مربوطة بفرع.")) return;
    const next = branches.filter((b) => b.id !== id);
    const map = { ...reqBranch };
    Object.keys(map).forEach((k) => { if (map[k] === id) delete map[k]; });
    setBranches(next); setReqBranch(map);
    await saveSetting("branches", JSON.stringify(next));
    await saveSetting("request_branches", JSON.stringify(map));
    setNotice("تم حذف الفرع.");
  }
  async function logout() { await supabase.auth.signOut(); setSession(null); nav("/"); }

  const stats = useMemo(() => {
    const today = startOfDay(new Date());
    const week = daysAgo(6);
    const byBusiness = {};
    const byBranch = {};
    requests.forEach((r) => {
      const b = r.business || "غير محدد";
      byBusiness[b] = (byBusiness[b] || 0) + 1;
      const br = reqBranch[r.id] || "unassigned";
      byBranch[br] = (byBranch[br] || 0) + 1;
    });
    const last7 = Array.from({ length: 7 }, (_, i) => {
      const day = daysAgo(6 - i);
      const next = new Date(day); next.setDate(next.getDate() + 1);
      return {
        label: day.toLocaleDateString("ar-SA", { weekday: "short" }),
        count: requests.filter((r) => {
          const t = new Date(r.created_at);
          return t >= day && t < next;
        }).length,
      };
    });
    return {
      total: requests.length,
      today: requests.filter((r) => new Date(r.created_at) >= today).length,
      week: requests.filter((r) => new Date(r.created_at) >= week).length,
      fresh: requests.filter((r) => (r.status || "جديد") === "جديد").length,
      done: requests.filter((r) => r.status === "مكتمل").length,
      byBusiness: Object.entries(byBusiness).sort((a, b) => b[1] - a[1]),
      byBranch,
      last7,
      maxDay: Math.max(1, ...last7.map((d) => d.count)),
    };
  }, [requests, reqBranch]);

  const filtered = useMemo(() => requests.filter((r) => {
    const q = query.trim();
    const branchName = branches.find((b) => b.id === reqBranch[r.id])?.name || "";
    const matchesQ = !q || [r.name, r.phone, r.business, r.details, branchName]
      .some((v) => (v || "").includes(q));
    const matchesStatus = statusFilter === "الكل" || (r.status || "جديد") === statusFilter;
    const matchesBranch = branchFilter === "الكل"
      || (branchFilter === "unassigned" ? !reqBranch[r.id] : reqBranch[r.id] === branchFilter);
    return matchesQ && matchesStatus && matchesBranch;
  }), [requests, query, statusFilter, branchFilter, branches, reqBranch]);

  function exportCsv() {
    const head = ["العميل", "رقم التواصل", "النشاط", "الفرع", "الحالة", "التفاصيل", "التاريخ"];
    const rows = filtered.map((r) => [
      r.name, r.phone, r.business || "",
      branches.find((b) => b.id === reqBranch[r.id])?.name || "غير مربوط",
      r.status || "جديد", (r.details || "").replace(/\s+/g, " "),
      new Date(r.created_at).toLocaleString("ar-SA"),
    ]);
    const csv = "﻿" + [head, ...rows]
      .map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url; a.download = "takween-requests.csv"; a.click();
    URL.revokeObjectURL(url);
  }

  if (!hasSupabase) {
    return (
      <div className="login-screen">
        <Brand />
        <div className="login-card">
          <ShieldCheck size={36} />
          <h1>لوحة تحكم تكوين</h1>
          <p>لأمان بيانات العملاء، اربط المشروع بقاعدة Supabase أولًا عبر متغيرات البيئة.</p>
          <Link className="btn btn-primary btn-block" to="/">العودة للموقع</Link>
        </div>
      </div>
    );
  }

  if (loginStep === "reset") {
    return (
      <div className="login-screen">
        <Brand />
        <form className="login-card" onSubmit={resetPassword}>
          <span className="eyebrow">أمان اللوحة</span>
          <h1>كلمة مرور جديدة</h1>
          <p>اختر كلمة مرور جديدة للوحة التحكم، لا تشاركها مع أحد ولا تكتبها في المحادثات.</p>
          <label>كلمة المرور الجديدة
            <input type="password" value={newPassword} required minLength={8}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="٨ أحرف على الأقل" autoComplete="new-password" dir="ltr" />
          </label>
          <button className="btn btn-primary btn-block" disabled={busy || newPassword.length < 8}>
            {busy ? "جارٍ الحفظ…" : "حفظ كلمة المرور الجديدة"} <ShieldCheck size={17} />
          </button>
          {notice && <div className="notice">{notice}</div>}
        </form>
      </div>
    );
  }

  if (!session && loginStep === "code") {
    return (
      <div className="login-screen">
        <Brand />
        <form className="login-card" onSubmit={verifyCode}>
          <span className="eyebrow">خطوة أمان إضافية</span>
          <h1>تأكيد البريد الإلكتروني</h1>
          <p>أرسلنا رسالة دخول إلى بريدك. اكتب الكود هنا، أو اضغط رابط الدخول في الرسالة وستفتح اللوحة مباشرة.</p>
          <label>الكود
            <input type="text" inputMode="numeric" autoComplete="one-time-code"
              value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              required placeholder="------" dir="ltr"
              style={{ textAlign: "center", fontSize: 26, letterSpacing: 10, fontWeight: 800 }} />
          </label>
          <button className="btn btn-primary btn-block" disabled={busy || code.length < 6}>
            {busy ? "جارٍ التحقق…" : "تأكيد الكود ودخول اللوحة"} <ShieldCheck size={17} />
          </button>
          {notice && <div className="notice">{notice}</div>}
          <button type="button" className="back-home" onClick={resendCode} disabled={busy}
            style={{ background: "none", border: "none", cursor: "pointer", font: "inherit" }}>
            ما وصلتك الرسالة؟ أرسلها من جديد
          </button>
          <button type="button" className="back-home" disabled={busy}
            onClick={() => { setLoginStep("password"); setCode(""); setNotice(""); }}
            style={{ background: "none", border: "none", cursor: "pointer", font: "inherit" }}>
            ← الرجوع لتسجيل الدخول
          </button>
        </form>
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
          <p>ادخل بريدك وكلمة المرور، وبعدها تصلك رسالة تأكيد على بريدك لفتح اللوحة — أمان مضاعف.</p>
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
          <button className="btn btn-primary btn-block" disabled={busy}>
            {busy ? "جارٍ الإرسال…" : "إرسال رسالة التأكيد"} <ArrowLeft size={17} />
          </button>
          {notice && <div className="notice">{notice}</div>}
          <button type="button" className="back-home" onClick={forgotPassword} disabled={busy}
            style={{ background: "none", border: "none", cursor: "pointer", font: "inherit" }}>
            نسيت كلمة المرور / أبغى أغيّرها
          </button>
          <Link className="back-home" to="/">← العودة للموقع</Link>
        </form>
      </div>
    );
  }

  const titles = {
    overview: "نظرة عامة", requests: "طلبات العملاء", branches: "الفروع",
    sites: "إدارة المعرض", settings: "إعدادات الموقع",
  };

  return (
    <div className="admin-shell">
      <aside className="admin-side">
        <Brand />
        <div className="admin-label">لوحة تحكم تكوين</div>
        <button className={tab === "overview" ? "side-link active" : "side-link"} onClick={() => setTab("overview")}>
          <BarChart3 size={19} /> نظرة عامة
        </button>
        <button className={tab === "requests" ? "side-link active" : "side-link"} onClick={() => setTab("requests")}>
          <MessageCircle size={19} /> طلبات العملاء {stats.fresh > 0 && <em>{stats.fresh} جديد</em>}
        </button>
        <button className={tab === "branches" ? "side-link active" : "side-link"} onClick={() => setTab("branches")}>
          <Building2 size={19} /> الفروع {branches.length > 0 && <em>{branches.length}</em>}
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
            <span className="eyebrow">TAKWEEN CONTROL · كل فرع مربوط، كل طلب محسوب</span>
            <h1>{titles[tab]}</h1>
          </div>
          <button className="btn btn-ghost" onClick={load}>تحديث البيانات ↻</button>
        </div>
        {notice && <div className="notice">{notice}</div>}
        {loading && <p className="muted">جارٍ تحميل البيانات...</p>}

        {tab === "overview" && (
          <>
            <div className="stat-grid">
              <div className="stat-card"><Inbox size={22} /><b>{stats.total}</b><span>إجمالي الطلبات</span></div>
              <div className="stat-card"><CalendarDays size={22} /><b>{stats.today}</b><span>طلبات اليوم</span></div>
              <div className="stat-card"><TrendingUp size={22} /><b>{stats.week}</b><span>آخر ٧ أيام</span></div>
              <div className="stat-card"><MessageCircle size={22} /><b>{stats.fresh}</b><span>جديدة بانتظار الرد</span></div>
              <div className="stat-card"><CheckCircle2 size={22} /><b>{stats.done}</b><span>مكتملة</span></div>
              <div className="stat-card"><Building2 size={22} /><b>{branches.length}</b><span>فرع مربوط</span></div>
            </div>

            <div className="dash-grid">
              <section className="dash-panel">
                <h3>طلبات آخر ٧ أيام</h3>
                <div className="bar-chart" role="img" aria-label="رسم بياني لطلبات آخر سبعة أيام">
                  {stats.last7.map((d, i) => (
                    <div className="bar-col" key={i}>
                      <span className="bar-num">{d.count}</span>
                      <div className="bar-track">
                        <div className="bar-fill" style={{ height: `${Math.max(4, (d.count / stats.maxDay) * 100)}%` }} />
                      </div>
                      <span className="bar-label">{d.label}</span>
                    </div>
                  ))}
                </div>
                {!stats.total && <p className="muted">لا طلبات بعد — أول طلب من الموقع سيظهر هنا فورًا.</p>}
              </section>

              <section className="dash-panel">
                <h3>طلبات كل فرع</h3>
                {branches.length === 0 && (
                  <div className="empty-state small">
                    لا فروع مربوطة بعد.
                    <button className="btn btn-primary" onClick={() => setTab("branches")}>اربط أول فرع</button>
                  </div>
                )}
                {branches.map((b) => {
                  const count = stats.byBranch[b.id] || 0;
                  const share = stats.total ? Math.round((count / stats.total) * 100) : 0;
                  return (
                    <div className="branch-row" key={b.id}>
                      <div className="branch-row-head">
                        <b>{b.name}</b>
                        <span>{count} طلب · {share}%</span>
                      </div>
                      <div className="share-track"><div className="share-fill" style={{ width: `${share}%` }} /></div>
                      <small>{b.city || "—"}{b.active === false ? " · موقوف" : ""}</small>
                    </div>
                  );
                })}
                {(stats.byBranch.unassigned || 0) > 0 && (
                  <p className="muted">{stats.byBranch.unassigned} طلب غير مربوط بفرع — اربطه من صفحة الطلبات.</p>
                )}
              </section>

              <section className="dash-panel">
                <h3>الطلبات حسب نوع النشاط</h3>
                {stats.byBusiness.length === 0 && <p className="muted">لا بيانات بعد.</p>}
                {stats.byBusiness.map(([name, count]) => (
                  <div className="branch-row" key={name}>
                    <div className="branch-row-head"><b>{name}</b><span>{count} طلب</span></div>
                    <div className="share-track">
                      <div className="share-fill" style={{ width: `${stats.total ? (count / stats.total) * 100 : 0}%` }} />
                    </div>
                  </div>
                ))}
              </section>

              <section className="dash-panel">
                <h3>أحدث الطلبات</h3>
                {requests.slice(0, 6).map((r) => (
                  <div className="recent-row" key={r.id}>
                    <span><b>{r.name}</b><small>{r.business || "نشاط غير محدد"} · {fmtDate(r.created_at)}</small></span>
                    <em className={`status-pill s-${r.status || "جديد"}`}>{r.status || "جديد"}</em>
                  </div>
                ))}
                {!requests.length && <p className="muted">لا طلبات حتى الآن.</p>}
                <button className="btn btn-ghost" onClick={() => setTab("requests")}>كل الطلبات ←</button>
              </section>
            </div>
          </>
        )}

        {tab === "requests" && (
          <>
            <div className="admin-toolbar">
              <label className="search-box">
                <Search size={17} />
                <input placeholder="ابحث باسم العميل أو الرقم أو النشاط أو الفرع"
                  value={query} onChange={(e) => setQuery(e.target.value)} />
              </label>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="فلترة بالحالة">
                <option>الكل</option>
                {STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
              <select value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)} aria-label="فلترة بالفرع">
                <option value="الكل">كل الفروع</option>
                <option value="unassigned">غير مربوط بفرع</option>
                {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
              <button className="btn btn-ghost" onClick={exportCsv} disabled={!filtered.length}>
                <Download size={16} /> تصدير CSV
              </button>
            </div>
            <p className="muted">عرض {filtered.length} من {requests.length} طلب</p>
            <div className="admin-table-wrap">
              <table>
                <thead><tr><th>العميل</th><th>رقم التواصل</th><th>النشاط</th><th>الفرع</th><th>التفاصيل</th><th>الحالة</th><th>التاريخ</th></tr></thead>
                <tbody>
                  {filtered.map((r) => (
                    <tr key={r.id}>
                      <td>{r.name}</td>
                      <td>
                        <a dir="ltr" className="wa-link" target="_blank" rel="noreferrer"
                          href={`https://wa.me/${String(r.phone).replace(/\D/g, "")}`}>{r.phone}</a>
                      </td>
                      <td>{r.business || "—"}</td>
                      <td>
                        <select value={reqBranch[r.id] || ""} onChange={(e) => assignBranch(r.id, e.target.value)}
                          aria-label="ربط الطلب بفرع">
                          <option value="">غير مربوط</option>
                          {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                        </select>
                      </td>
                      <td>{r.details || "—"}</td>
                      <td>
                        <select value={r.status || "جديد"} onChange={(e) => updateStatus(r.id, e.target.value)}>
                          {STATUSES.map((s) => <option key={s}>{s}</option>)}
                        </select>
                      </td>
                      <td>{new Date(r.created_at).toLocaleDateString("ar-SA")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!filtered.length && !loading && (
                <div className="empty-state">
                  {requests.length ? "لا طلبات مطابقة للبحث أو الفلترة." : "لا توجد طلبات حتى الآن. أول طلب من عميل سيظهر هنا."}
                </div>
              )}
            </div>
          </>
        )}

        {tab === "branches" && (
          <>
            <p className="notice">كل فرع مربوط، وكل طلب محسوب: أضف فروعك هنا، ثم اربط كل طلب بفرعه من صفحة الطلبات، وستعرف من النظرة العامة كم طلب جاء كل فرع من الموقع.</p>
            <div className="admin-content-grid">
              <form className="admin-form" onSubmit={saveBranch}>
                <h3><Plus size={18} /> {editingBranch ? "تعديل فرع" : "إضافة فرع وربطه"}</h3>
                <label>اسم الفرع
                  <input required placeholder="مثال: فرع الشمال" value={branchForm.name}
                    onChange={(e) => setBranchForm({ ...branchForm, name: e.target.value })} />
                </label>
                <label>المدينة / الحي
                  <input placeholder="مثال: صنعاء — حدة" value={branchForm.city}
                    onChange={(e) => setBranchForm({ ...branchForm, city: e.target.value })} />
                </label>
                <label>واتساب الفرع مع مفتاح الدولة
                  <input dir="ltr" placeholder="9677xxxxxxxx" value={branchForm.whatsapp}
                    onChange={(e) => setBranchForm({ ...branchForm, whatsapp: e.target.value })} />
                </label>
                <label className="check-field">
                  <input type="checkbox" checked={branchForm.active}
                    onChange={(e) => setBranchForm({ ...branchForm, active: e.target.checked })} />
                  فرع نشط
                </label>
                <button className="btn btn-primary">{editingBranch ? "حفظ التعديل" : "إضافة الفرع"}</button>
                {editingBranch && (
                  <button type="button" className="btn btn-ghost"
                    onClick={() => { setEditingBranch(null); setBranchForm({ name: "", city: "", whatsapp: "", active: true }); }}>
                    إلغاء التعديل
                  </button>
                )}
              </form>
              <div className="admin-list">
                <h3>الفروع المربوطة ({branches.length})</h3>
                {branches.map((b) => (
                  <div className="admin-site" key={b.id}>
                    <span>
                      <b>{b.name}</b>
                      <small>
                        {b.city || "—"} · {stats.byBranch[b.id] || 0} طلب من الموقع
                        {b.active === false ? " · موقوف" : ""}
                        {b.whatsapp ? ` · واتساب ${b.whatsapp}` : ""}
                      </small>
                    </span>
                    <button onClick={() => { setEditingBranch(b.id); setBranchForm({ name: b.name, city: b.city || "", whatsapp: b.whatsapp || "", active: b.active !== false }); }}>
                      تعديل
                    </button>
                    <button onClick={() => removeBranch(b.id)} aria-label="حذف الفرع"><Trash2 size={17} /></button>
                  </div>
                ))}
                {!branches.length && <div className="empty-state small">لا فروع بعد. أضف أول فرع من النموذج بجانبك.</div>}
              </div>
            </div>
          </>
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
                    <img src={s.image} alt={s.title} />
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
    return () => { document.title = "تكوين | TAKWEEN — تصميم مواقع ومتاجر للمطاعم والمحلات في اليمن والسعودية"; };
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
