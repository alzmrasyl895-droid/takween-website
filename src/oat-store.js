import "./oat-store.css";
const U=id=>id.startsWith("http")?id:`https://images.unsplash.com/photo-${id}?w=720&q=80&auto=format&fit=crop`;
const items=[
["فلات وايت","حليب مبخر وريستريتو مزدوج",19,"hot","1509042239860-f550ce710b93",1],
["كورتادو","إسبريسو متوازن بحليب دافئ",17,"hot","1610889556528-9a770e32642f",1],
["لاتيه بحليب الشوفان","حليب شوفان وقهوة مختصة",21,"hot","1541167760496-1628856ab772",1],
["كابتشينو الجمر","رغوة كثيفة ولمسة كاكاو",18,"hot","1572442388796-11668a67e53d",0],
["أمريكانو","قهوة سوداء نظيفة ومتوازنة",15,"hot","1514432324607-a09d9b4aefdd",0],
["قهوة مقطرة V60","محصول اليوم بتحضير يدوي",24,"hot","1442512595331-e89e73853f31",1],
["آيس لاتيه","إسبريسو وحليب بارد وثلج",20,"cold","1461023058943-07fcbe16d735",1],
["كولد برو","استخلاص بارد ١٨ ساعة",22,"cold","1517959105821-eaf2591984ca",0],
["سبانش لاتيه بارد","حليب مكثف وإسبريسو بارد",23,"cold","1517701550927-30cf4ba1dba5",1],
["ماتشا لاتيه","ماتشا يابانية وحليب شوفان",24,"hot","1515823064-d6e0c04616a7",0],
["محصول أنتيوكيا ٢٥٠غ","توفي وكاكاو، تحميص طازج",72,"beans","1559056199-641a0ac8b55e",1],
["محصول سيدامو ٢٥٠غ","خوخ وياسمين",74,"beans","1611854779393-1b2da9d400fe",0],
["محصول يرغاتشيف ٢٥٠غ","برغموت وحمضيات",78,"beans","1524350876685-274059332603",0],
["كرواسون زبدة","يُخبز كل صباح",14,"bakery","1555507036-ab1f4038808a",1],
["كيكة التمر","تمر سكري وكراميل",18,"bakery","https://i.pinimg.com/originals/d1/fe/8a/d1fe8afe420244d2360f0e24a1269f12.jpg",0],
["تشيز كيك التوت","قوام كريمي وتوت طازج",24,"bakery","1533134242443-d4fd215305ad",0],
].map((a,i)=>({id:i,name:a[0],desc:a[1],price:a[2],cat:a[3],img:U(a[4]),best:a[5]}));
let cat="best",branch="الياسمين",mode="delivery",cart=[],current=null,qty=1,size=0,extras=new Set(),order=null;
const $=s=>document.querySelector(s), money=n=>n+" ر.س";
const cats=[["best","★ الأكثر طلبًا"],["all","الكل"],["hot","ساخنة"],["cold","باردة"],["beans","محاصيل"],["bakery","مخبوزات"]];
$("#cats").innerHTML=cats.map(c=>`<button data-cat="${c[0]}" class="${c[0]=='best'?'on':''}">${c[1]}</button>`).join("");
function render(){
 const q=$("#search").value.trim();
 const list=items.filter(x=>(cat=="all"||cat=="best"&&x.best||x.cat==cat)&&(x.name+x.desc).includes(q));
 $("#grid").innerHTML=list.length?list.map(x=>`<article class="card"><img loading="lazy" decoding="async" width="720" height="540" src="${x.img}" alt="${x.name}" onerror="this.src='${U('1514432324607-a09d9b4aefdd')}'"><div class="card-body">${x.best?'<span class="badge">★ الأكثر طلبًا</span>':''}<h3>${x.name}</h3><p>${x.desc}</p><div class="price-row"><span class="price">${money(x.price)}</span><button class="add" data-quick="${x.id}">أضف +</button><button class="custom" data-add="${x.id}">خصّص</button></div></div></article>`).join(""):'<div class="empty">ما لقينا شي بهذا الاسم</div>';
}
$("#cats").onclick=e=>{const b=e.target.closest("[data-cat]");if(!b)return;cat=b.dataset.cat;document.querySelectorAll("#cats button").forEach(x=>x.classList.toggle("on",x==b));render()};
$("#search").oninput=render;
document.querySelector(".branch").onclick=e=>{const b=e.target.closest("[data-branch]");if(!b)return;branch=b.dataset.branch;document.querySelectorAll("[data-branch]").forEach(x=>x.classList.toggle("on",x==b));$("#branchNote").textContent=`فرع ${branch} · ${mode=='delivery'?'التوصيل ٢٥–٣٥ دقيقة':'الاستلام جاهز خلال ١٥ دقيقة'}`};
$("#grid").onclick=e=>{const q=e.target.closest("[data-quick]");if(q){const x=items[+q.dataset.quick];cart.push({name:x.name,qty:1,total:x.price,note:"عادي"});drawCart();q.textContent="✓ أُضيف";setTimeout(()=>q.textContent="أضف +",900);return}const b=e.target.closest("[data-add]");if(b)openItem(items[+b.dataset.add])};
function openSheet(id){$(id).classList.add("open");document.body.style.overflow="hidden"}
function closeSheets(){document.querySelectorAll(".sheet").forEach(x=>x.classList.remove("open"));document.body.style.overflow=""}
document.querySelectorAll("[data-close]").forEach(b=>b.onclick=closeSheets);
document.querySelectorAll(".sheet").forEach(s=>s.onclick=e=>{if(e.target==s)closeSheets()});
function openItem(x){current=x;qty=1;size=0;extras.clear();$("#itemTitle").textContent=x.name;$("#itemDesc").textContent=x.desc;drawOpts();openSheet("#itemSheet")}
function drawOpts(){
 const sizes=[["عادي",0],["كبير",4]], ex=[["جرعة إسبريسو إضافية",5],["حليب شوفان",3],["كراميل",3]];
 $("#opts").innerHTML="<b>الحجم</b>"+sizes.map((s,i)=>`<button class="opt ${size==i?'on':''}" data-size="${i}"><span>${s[0]}</span><span>+${s[1]} ر.س</span></button>`).join("")+"<b>إضافات</b>"+ex.map((s,i)=>`<button class="opt ${extras.has(i)?'on':''}" data-extra="${i}"><span>${extras.has(i)?'✓ ':''}${s[0]}</span><span>+${s[1]} ر.س</span></button>`).join("");
 $("#qty").textContent=qty;
 const total=(current.price+sizes[size][1]+[...extras].reduce((a,i)=>a+ex[i][1],0))*qty;
 $("#addBtn").textContent=`أضف للسلة · ${money(total)}`;$("#addBtn").dataset.total=total;
}
$("#opts").onclick=e=>{const s=e.target.closest("[data-size]"),x=e.target.closest("[data-extra]");if(s)size=+s.dataset.size;if(x){const i=+x.dataset.extra;extras.has(i)?extras.delete(i):extras.add(i)}drawOpts()};
$("#minus").onclick=()=>{qty=Math.max(1,qty-1);drawOpts()};$("#plus").onclick=()=>{qty++;drawOpts()};
$("#addBtn").onclick=()=>{cart.push({name:current.name,qty,total:+$("#addBtn").dataset.total,note:[size?"كبير":"عادي",...[...extras].map(i=>["جرعة إسبريسو إضافية","حليب شوفان","كراميل"][i])].join("، ")});closeSheets();drawCart()};
function totals(){const sub=cart.reduce((a,x)=>a+x.total,0),fee=mode=="delivery"&&sub>0&&sub<60?12:0;return{sub,fee,total:sub+fee}}
function drawCart(){
 const t=totals(),n=cart.reduce((a,x)=>a+x.qty,0);
 $("#cartBar").classList.toggle("show",n>0);$("#cartInfo").textContent=`${n} منتج · ${money(t.total)}`;
 $("#cartLines").innerHTML=cart.length?cart.map((x,i)=>`<div class="line"><div><b>${x.name} × ${x.qty}</b><div class="small">${x.note}</div></div><div>${money(x.total)} <button data-del="${i}" aria-label="حذف">×</button></div></div>`).join(""):'<div class="empty">سلتك فاضية</div>';
 const pct=Math.min(100,t.sub/60*100);
 $("#cartTotal").innerHTML=(mode=="delivery"?`<p class="small">${t.sub>=60?"توصيلك مجاني 🎉":"باقي "+money(60-t.sub)+" ويصير التوصيل مجاني"}</p><div class="freebar"><i style="width:${pct}%"></i></div>`:"")+`<div class="line"><span>المجموع</span><b>${money(t.sub)}</b></div><div class="line"><span>${mode=='delivery'?'التوصيل':'الاستلام من الفرع'}</span><b>${t.fee?money(t.fee):'مجاني'}</b></div><div class="line"><span>الإجمالي</span><b>${money(t.total)}</b></div>`;
}
$("#cartLines").onclick=e=>{const b=e.target.closest("[data-del]");if(b){cart.splice(+b.dataset.del,1);drawCart()}};
$("#openCart").onclick=()=>{drawCart();openSheet("#cartSheet")};
$("#mode").onclick=e=>{const b=e.target.closest("[data-mode]");if(!b)return;mode=b.dataset.mode;document.querySelectorAll("[data-mode]").forEach(x=>x.classList.toggle("on",x==b));drawCart()};
$("#checkout").onclick=()=>{
 if(!cart.length)return;
 const name=$("#custName").value.trim(),phone=$("#custPhone").value.trim();
 if(!name||phone.replace(/\D/g,"").length<9){alert("اكتب الاسم ورقم الجوال");return}
 order="OE-"+Math.floor(1000+Math.random()*9000);
 const t=totals(),msg=encodeURIComponent(`طلب ${order} من شوفان وجمر\nفرع ${branch} · ${mode=='delivery'?'توصيل':'استلام'}\n`+cart.map(x=>`${x.name} ×${x.qty} (${x.note})`).join("\n")+`\nالإجمالي ${t.total} ر.س\n${name} ${phone}`);
 $("#orderBox").innerHTML=`<h3>تم استلام طلبك ✓</h3><p>رقم الطلب <b>${order}</b> · فرع ${branch}</p><div class="track"><div class="done"><i>✓</i>استلمناه</div><div class="done"><i>☕</i>يُحضّر</div><div><i>🛵</i>${mode=='delivery'?'بالطريق':'جاهز للاستلام'}</div><div><i>★</i>اكتمل</div></div><a class="primary" style="display:block;text-align:center" target="_blank" href="https://wa.me/967714402608?text=${msg}">فتح واتساب</a><button class="primary" data-close>متابعة التسوق</button>`;
 $("#orderBox [data-close]").onclick=()=>{cart=[];drawCart();closeSheets()};
 window.open("https://wa.me/967714402608?text="+msg,"_blank");openSheet("#orderSheet");
};
$("#trackBtn").onclick=()=>{const v=$("#trackInput").value.trim();$("#trackResult").innerHTML=v?`<div class="track"><div class="done"><i>✓</i>استلمناه</div><div class="done"><i>☕</i>يُحضّر</div><div><i>🛵</i>بالطريق</div><div><i>★</i>اكتمل</div></div><p class="small">طلب ${v} قيد التحضير في فرع ${branch}</p>`:"اكتب رقم الطلب"};
render();drawCart();

// Story video: load + play only while visible (light on mobile data)
const storyVideo = document.querySelector(".story-video");
if (storyVideo && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) storyVideo.play().catch(() => {});
    else storyVideo.pause();
  }), { threshold: .35 }).observe(storyVideo);
}
