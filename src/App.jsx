import React, { Suspense, lazy, useEffect, useState } from "react";
import { Routes, Route, Link, useLocation } from "react-router-dom";
import { Bot } from "lucide-react";
import Home from "./home.jsx";
// تبويب قديم بعد نشر جديد قد يطلب ملف صفحة من النسخة السابقة فيفشل التحميل؛
// بدل شاشة سوداء: إعادة تحميل واحدة تلقائيًا تجلب النسخة الجديدة، ثم زر واضح.
const lazyFresh = (load) => lazy(() => load().catch(() => {
  const key = "takween-chunk-reload";
  try {
    if (!sessionStorage.getItem(key)) {
      sessionStorage.setItem(key, "1");
      window.location.reload();
      return new Promise(() => {}); // بانتظار إعادة التحميل
    }
  } catch { /* بدون تخزين: يظهر حد الخطأ */ }
  throw new Error("chunk-load");
}));
const AssistantPage = lazyFresh(() => import("./assistant-page.jsx"));
const DemoPage = lazyFresh(() => import("./demos.jsx"));

class PageBoundary extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="demo-missing">
        <h1>تعذّر فتح الصفحة</h1>
        <p>يمكن وصلتك نسخة قديمة. حدّث الصفحة وتفتح معك.</p>
        <button className="btn btn-primary" onClick={() => {
          try { sessionStorage.removeItem("takween-chunk-reload"); } catch { /* لا شيء */ }
          window.location.reload();
        }}>تحديث الصفحة</button>
        <a className="btn btn-ghost" href="/">العودة للرئيسية</a>
      </main>
    );
  }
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
      <Link className="btn btn-ghost" to="/assistant">اسأل مساعد تكوين</Link>
    </main>
  );
}

// شوفان وجمر صفحة مستقلة خارج التطبيق: أي تنقّل داخلي لها يتحول لتحميل كامل
// حتى لا تسقط في 404، والرابط القديم للكافيه يودّي لها مباشرة.
function HardRedirect({ to }) {
  useEffect(() => { window.location.assign(to); }, [to]);
  return <main className="demo-missing"><p>جارٍ فتح النموذج...</p></main>;
}

const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone;

function InstallApp() {
  const [prompt, setPrompt] = useState(null);
  const [iosHint, setIosHint] = useState(false);
  const [hide, setHide] = useState(() => localStorage.getItem("takween-install-hide") === "1");
  useEffect(() => {
    if (isStandalone()) return;
    const on = (e) => { e.preventDefault(); setPrompt(e); };
    window.addEventListener("beforeinstallprompt", on);
    // iOS Safari has no install prompt: show the share-sheet steps instead.
    const ua = navigator.userAgent;
    const isIos = /iPhone|iPad|iPod/.test(ua) && !/CriOS|FxiOS/.test(ua);
    let timer;
    if (isIos) timer = setTimeout(() => setIosHint(true), 3500);
    const onInstalled = () => { setPrompt(null); setIosHint(false); };
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", on);
      window.removeEventListener("appinstalled", onInstalled);
      clearTimeout(timer);
    };
  }, []);
  if (hide || isStandalone() || (!prompt && !iosHint)) return null;
  const dismiss = () => { localStorage.setItem("takween-install-hide", "1"); setHide(true); };
  return (
    <div className="install-bar" role="region" aria-label="تثبيت تطبيق تكوين">
      <img referrerPolicy="no-referrer" src="/icon-192.png" width="40" height="40" alt="" />
      {prompt ? (
        <>
          <span><b>ثبّت تطبيق تكوين</b><small>على شاشتك الرئيسية، يفتح بضغطة</small></span>
          <button onClick={async () => {
            prompt.prompt();
            const choice = await prompt.userChoice;
            setPrompt(null);
            if (choice?.outcome !== "accepted") dismiss();
          }}>تثبيت</button>
        </>
      ) : (
        <span><b>ثبّت تطبيق تكوين</b><small>اضغط زر المشاركة ⬆ ثم «إضافة إلى الشاشة الرئيسية»</small></span>
      )}
      <button className="install-x" aria-label="إغلاق" onClick={dismiss}>×</button>
    </div>
  );
}

// Remember home scroll so returning from a demo lands where you left.
function useHomeScrollRestore() {
  const loc = useLocation();
  useEffect(() => {
    if (loc.pathname !== "/") return;
    if (loc.hash) return; // anchor navigation handles itself
    const saved = Number(sessionStorage.getItem("takween-home-scroll") || 0);
    if (saved > 0) {
      const t = setTimeout(() => window.scrollTo(0, saved), 60);
      return () => clearTimeout(t);
    }
  }, [loc.pathname, loc.hash]);
  useEffect(() => {
    if (loc.pathname !== "/") return;
    let last = 0;
    const onScroll = () => {
      const now = Date.now();
      if (now - last < 300) return;
      last = now;
      try { sessionStorage.setItem("takween-home-scroll", String(Math.round(scrollY))); } catch {}
    };
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, [loc.pathname]);
}

// «اسألني» يودّي لصفحة المساعد المستقلة /assistant (تُحمّل عند اللمس/التمرير فوق الزر).
const prefetchAssistant = () => { import("./assistant-page.jsx"); };
function AssistantFab() {
  return (
    <Link className="ai-fab" to="/assistant" aria-label="مساعد تكوين الذكي"
      onPointerEnter={prefetchAssistant} onFocus={prefetchAssistant} onTouchStart={prefetchAssistant}>
      <Bot size={20} /><span>اسألني</span>
    </Link>
  );
}

export default function App() {
  const loc = useLocation();
  useHomeScrollRestore();
  return (<>
    {loc.pathname !== "/assistant" && <InstallApp />}
    {loc.pathname === "/" && <AssistantFab />}
    <div className="page-enter" key={loc.pathname}>
      <PageBoundary>
      <Routes location={loc}>
        <Route path="/" element={<Home />} />
        <Route path="/assistant" element={<Suspense fallback={<main className="demo-missing"><p>جارٍ تحميل المساعد...</p></main>}><AssistantPage /></Suspense>} />
        <Route path="/oat-ember" element={<HardRedirect to="/oat-ember" />} />
        <Route path="/demo/cafe-rukn" element={<HardRedirect to="/oat-ember" />} />
        <Route path="/demo/:slug" element={<Suspense fallback={<main className="demo-missing"><p>جارٍ تحميل النموذج...</p></main>}><DemoPage /></Suspense>} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      </PageBoundary>
    </div>
  </>);
}
