// الطبقة المشتركة: المنصة الرئيسية + النماذج (فروع) + المساعد + الطلبات.
// كل كتابة "أفضل جهد": إن لم تُشغَّل هجرة supabase/shared-db.sql بعد، تفشل بصمت
// ولا تكسر أي تجربة (واتساب/طلب/محادثة). الزائر يكتب فقط ولا يقرأ بيانات غيره.
import { getSupabase, hasSupabase } from "./supabase.js";

const clean = (v, max) => (v == null ? null : String(v).replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max) || null);
const SLUGS = new Set(["mazaq","dar-shawarma","burger-house","mandi-aldar","oat-ember","cafe-layl","lawz-bakery","dar-anaqa","souq-alkhayr","ward-wa-hadaya"]);
export const demoSlugOf = (to) => {
  if (!to) return null;
  if (to === "/oat-ember") return "oat-ember";
  const m = String(to).match(/\/demo\/([a-z-]+)/);
  return m && SLUGS.has(m[1]) ? m[1] : null;
};
const slug = (s) => (SLUGS.has(s) ? s : null);

async function insert(table, row) {
  if (!hasSupabase) return false;
  try {
    const sb = await getSupabase();
    if (!sb) return false;
    const { error } = await sb.from(table).insert([row]);
    return !error;
  } catch { return false; }
}

// ليد المساعد: يُحفظ فقط عند ضغط الزبون زر الإرسال (موافقة واضحة بالنص بجانب الزر)
export function saveLead(ctx = {}, demoSlug = null) {
  const branches = parseInt(ctx.branches, 10);
  return insert("leads", {
    source: "assistant",
    demo_slug: slug(demoSlug),
    name: clean(ctx.name, 80),
    business: clean(ctx.bizName, 120),
    category: clean(ctx.cat, 20),
    city: clean(ctx.city, 60),
    branches_count: Number.isFinite(branches) ? Math.min(1000, Math.max(0, branches)) : null,
    need: clean(ctx.need || (ctx.needs || []).join(" + "), 200),
    plan: clean(ctx.plan, 60),
    summary: clean([ctx.cat, ctx.bizName, ctx.city, ctx.district, ctx.branches && `${ctx.branches} فروع`, ctx.need].filter(Boolean).join(" · "), 1000),
    consent: true,
  });
}

export function saveDemoOrder({ demoSlug, branchName, orderNo, items, total, name, phone }) {
  if (!slug(demoSlug)) return Promise.resolve(false);
  return insert("demo_orders", {
    demo_slug: demoSlug,
    branch_name: clean(branchName, 80),
    order_no: clean(orderNo, 30),
    items: (items || []).slice(0, 50).map((l) => ({ name: clean(l.name, 80), qty: Math.min(999, Math.max(1, l.qty || 1)), price: Number(l.price) || 0 })),
    total: Number.isFinite(Number(total)) ? Number(total) : null,
    customer_name: clean(name, 80),
    customer_phone: clean(phone, 20),
  });
}

export function trackEvent(eventType, demoSlug = null, source = null) {
  return insert("events", { event_type: eventType, demo_slug: slug(demoSlug), source: clean(source, 40) });
}
