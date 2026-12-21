import React, { Suspense, lazy, useEffect, useState } from "react";
import { Routes, Route, Link, useLocation } from "react-router-dom";
import Home from "./home.jsx";
const Assistant = lazy(() => import("./assistant.jsx"));
const DemoPage = lazy(() => import("./demos.jsx"));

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

// Assistant brain loads after first paint (or on tap) so phones paint first.
function DelayedAssistant() {
  const [load, setLoad] = useState(false);
  const [autoOpen, setAutoOpen] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setLoad(true), 2500);
    return () => clearTimeout(t);
  }, []);
  if (!load) return (
    <button className="ai-fab" aria-label="مساعد تكوين الذكي"
      onClick={() => { setAutoOpen(true); setLoad(true); }}><span>اسألني</span></button>
  );
  return <Suspense fallback={null}><Assistant autoOpen={autoOpen} /></Suspense>;
}

export default function App() {
  const loc = useLocation();
  useHomeScrollRestore();
  return (<>
    <InstallApp />
    {loc.pathname === "/" && <DelayedAssistant />}
    <div className="page-enter" key={loc.pathname}>
      <Routes location={loc}>
        <Route path="/" element={<Home />} />
        <Route path="/demo/:slug" element={<Suspense fallback={<main className="demo-missing"><p>جارٍ تحميل النموذج...</p></main>}><DemoPage /></Suspense>} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </div>
  </>);
}
