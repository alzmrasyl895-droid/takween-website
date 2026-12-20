import React, { Suspense, lazy, useEffect, useState } from "react";
import { Routes, Route, Link } from "react-router-dom";
import Home from "./home.jsx";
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


function InstallApp() {
  const [prompt, setPrompt] = useState(null);
  const [hide, setHide] = useState(() => localStorage.getItem("takween-install-hide") === "1");
  useEffect(() => {
    const on = (e) => { e.preventDefault(); setPrompt(e); };
    window.addEventListener("beforeinstallprompt", on);
    return () => window.removeEventListener("beforeinstallprompt", on);
  }, []);
  if (!prompt || hide || window.matchMedia("(display-mode: standalone)").matches) return null;
  return (
    <div className="install-bar" role="region" aria-label="تثبيت تطبيق تكوين">
      <img src="/icon-192.png" width="40" height="40" alt="" />
      <span><b>ثبّت تطبيق تكوين</b><small>على شاشتك الرئيسية</small></span>
      <button onClick={async () => { prompt.prompt(); await prompt.userChoice; setPrompt(null); }}>تثبيت</button>
      <button className="install-x" aria-label="إغلاق" onClick={() => { localStorage.setItem("takween-install-hide","1"); setHide(true); }}>×</button>
    </div>
  );
}

export default function App() {
  return (<>
    <InstallApp />
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/demo/:slug" element={<Suspense fallback={<main className="demo-missing"><p>جارٍ تحميل النموذج التجريبي...</p></main>}><DemoPage /></Suspense>} />
      <Route path="*" element={<NotFound />} />
    </Routes></>
  );
}
