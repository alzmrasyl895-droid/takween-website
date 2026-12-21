-- TAKWEEN gallery sync: dashboard model edits show on the homepage.
-- Run once in Supabase SQL Editor (safe to re-run). No data deleted:
-- old seeded rows without a demo slug are only hidden.
alter table public.sites add column if not exists slug text;
create unique index if not exists sites_slug_unique on public.sites (slug) where slug is not null;

insert into public.sites (slug, title, category, tag, "desc", image, published) values
  ('mazaq', 'مطعم مذاق', 'مطعم', 'مطعم فاخر', 'تجربة عشاء راقية: قائمة موسمية، أطباق مميزة، وحجز طاولة مباشر.', 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=800&q=80&auto=format&fit=crop', true),
  ('dar-shawarma', 'دار الشاورما', 'مطعم', 'شاورما ومشاوي · علامة', 'سلسلة شاورما ومشاوي بفروع في أحياء الرياض: اطلب توصيلًا أو استلم من الفرع أو من سيارتك، وتتبع طلبك خطوة بخطوة.', 'https://images.unsplash.com/photo-1529006557810-274b9b2fc783?w=800&q=80&auto=format&fit=crop', true),
  ('burger-house', 'برجر هاوس', 'مطعم', 'برغر جريء', 'هوية صاخبة وقائمة سريعة التصفح مع طلب وسلة تفاعلية.', 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=800&q=80&auto=format&fit=crop', true),
  ('mandi-aldar', 'مندي الدار', 'مطعم', 'مندي يمني أصيل', 'مندي لحم ودجاج على أصوله، جلسات عائلية، وطلبات ولائم ومناسبات.', 'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=800&q=80&auto=format&fit=crop', true),
  ('cafe-rukn', 'كافيه رُكن', 'كافيه', 'مقهى مختص', 'قهوة مختصة وأجواء هادئة للعمل واللقاءات، مع حجز ركن خاص.', 'https://images.unsplash.com/photo-1445116572660-236099ec97a0?w=800&q=80&auto=format&fit=crop', true),
  ('cafe-layl', 'مقهى ليل', 'كافيه', 'مقهى ليلي', 'أجواء ليلية دافئة، مشروبات موسمية، وجلسات خارجية حتى الفجر.', 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=800&q=80&auto=format&fit=crop', true),
  ('lawz-bakery', 'مخبز لوز', 'مخبز', 'مخبز وحلويات', 'مخبوزات صباحية وحلويات شرقية وغربية مع طلب مسبق للمناسبات.', 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=800&q=80&auto=format&fit=crop', true),
  ('dar-anaqa', 'دار الأناقة', 'ملابس', 'أزياء', 'متجر أزياء بتشكيلات موسمية وسلة شراء وفلاتر حسب المقاس واللون.', 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=800&q=80&auto=format&fit=crop', true),
  ('souq-alkhayr', 'سوبرماركت الخير', 'بقالة', 'سوبرماركت توصيل', 'مواد غذائية وخضار طازجة ومنتجات بيت، توصيل سريع لباب بيتك بأسعار واضحة.', 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=800&q=80&auto=format&fit=crop', true),
  ('ward-wa-hadaya', 'ورد وهدايا', 'ورود', 'ورد وهدايا', 'باقات ورد طازجة وهدايا مغلفة بعناية، مع بطاقة إهداء وتوصيل بنفس اليوم.', 'https://images.unsplash.com/photo-1490750967868-88aa4486c946?w=800&q=80&auto=format&fit=crop', true)
on conflict (slug) where slug is not null do nothing;

update public.sites set published = false
where slug is null or slug not in ('mazaq', 'dar-shawarma', 'burger-house', 'mandi-aldar', 'cafe-rukn', 'cafe-layl', 'lawz-bakery', 'dar-anaqa', 'souq-alkhayr', 'ward-wa-hadaya');

-- Visitors read only published models; only the listed admin edits them.
drop policy if exists "public read published sites" on public.sites;
create policy "public read published sites" on public.sites
for select to anon, authenticated using (published = true and slug is not null);
revoke all on public.sites from anon;
grant select on public.sites to anon;

