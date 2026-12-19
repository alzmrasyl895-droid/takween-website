import React, { Suspense, lazy, useEffect } from "react";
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

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/demo/:slug" element={<Suspense fallback={<main className="demo-missing"><p>جارٍ تحميل النموذج التجريبي...</p></main>}><DemoPage /></Suspense>} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
