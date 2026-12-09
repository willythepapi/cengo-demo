'use strict';
const qs=(s,el=document)=>el.querySelector(s);
const app=qs('#app'), mainDialog=qs('#sheet'), toast=qs('#toast');
const ns='lokmago-demo-v1';
const saved=(()=>{try{return JSON.parse(localStorage.getItem(ns))||{}}catch{return {}}})();
const state={
  mode:saved.mode==='pickup'?'pickup':'delivery', address:[0,1,2].includes(saved.address)?saved.address:0,
  fav:Array.isArray(saved.fav)?saved.fav:[],cart:Array.isArray(saved.cart)?saved.cart:[],orders:Array.isArray(saved.orders)?saved.orders:[],
  view:'home',cat:'all',query:'',rest:null,payment:'demo-card'
};
const addresses=['Gölcük, Merkez','Gölcük, Değirmendere','Gölcük, İhsaniye'];
const categories=[['all','Tümü','grid'],['burger','Burger','🍔'],['pizza','Pizza','🍕'],['kebab','Kebap','🍢'],['bowl','Bowls','🥗']];
const db=[
 {id:'burger',name:'Köşe Burger',tags:'Burger · Amerikan',rating:'4,8',reviews:'200+',eta:[20,30],fee:29,badge:'Çok tercih edilen',emo:'🍔',meals:[
   ['smash','Klasik Smash','Çift smash köfte, cheddar, turşu ve ev sosu.',245],['smoke','Füme BBQ Burger','Izgara köfte, karamelize soğan ve füme BBQ sos.',275],['crispy','Çıtır Tavuk Burger','Çıtır tavuk, lahana salatası ve sarımsaklı mayo.',215]
 ]},
 {id:'pizza',name:'Taş Fırın Pizza',tags:'Pizza · İtalyan',rating:'4,7',reviews:'150+',eta:[25,35],fee:19,badge:'Düşük teslimat ücreti',emo:'🍕',meals:[
   ['marg','Margherita','Domates sosu, mozzarella ve taze fesleğen.',225],['pepper','Pepperoni Pizza','Pepperoni ve mozzarella ile ince hamur.',285],['funghi','Mantarlı Pizza','Mantar, mozzarella ve dağ kekiği.',245]
 ]},
 {id:'kebab',name:'Mahalle Ocakbaşı',tags:'Kebap · Türk mutfağı',rating:'4,9',reviews:'120+',eta:[30,40],fee:25,badge:'Yüksek puan',emo:'🍢',meals:[
   ['adana','Adana Dürüm','Izgara Adana, sumaklı soğan ve domates.',210],['shish','Kuzu Şiş','Kuzu şiş, biber, domates, lavaş ve salata.',345],['fal','Sebzeli Dürüm','Izgara sebzeler, yeşillik ve yoğurt sos.',195]
 ]},
 {id:'bowl',name:'Yeşil Mutfak',tags:'Bowl · Salata',rating:'4,6',reviews:'80+',eta:[20,35],fee:22,badge:'Hafif seçenekler',emo:'🥗',meals:[
   ['power','Tavuklu Protein Bowl','Izgara tavuk, bulgur, avokado ve roka.',255],['med','Akdeniz Bowl','Humus, nohut, kinoa ve közlenmiş biber.',225],['green','Yeşil Salata','Mevsim yeşillikleri, salatalık ve limon sosu.',195]
 ]}
];
const hours={burger:'11:00–23:00',pizza:'12:00–22:30',kebab:'11:30–22:00',bowl:'10:00–21:00'};
const campaigns={
 smash:{rid:'burger',mid:'smash',title:'Smash Menü',was:320,now:269},
 pizza:{rid:'pizza',mid:'marg',title:'Margherita Menü',was:300,now:249}
};
const offer=x=>{const c=Object.hasOwn(campaigns,x.campaign)?campaigns[x.campaign]:null;return c?.rid===x.r&&c.mid===x.m?c:null};
const lineName=x=>offer(x)?.title||getMeal(x.r,x.m)[1];
const savings=x=>{const c=offer(x);return c?c.was-c.now:0};
const sides=[['small','Tek ürün',0],['menu','Menü (yan ürün + içecek)',75]];
const extras=[['drink','Ek içecek',35],['sauce','Ek sos',15]];
const iconData={
 pin:'<path d="M20 10c0 5-8 10-8 10S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
 chev:'<path d="m6 9 6 6 6-6"/>',search:'<circle cx="10.8" cy="10.8" r="6.5"/><path d="m16 16 4 4"/>',home:'<path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 21v-7h6v7"/>',
 heart:'<path d="M20.8 5.9a5.1 5.1 0 0 0-7.2 0L12 7.5l-1.6-1.6a5.1 5.1 0 0 0-7.2 7.2L12 22l8.8-8.9a5.1 5.1 0 0 0 0-7.2z" transform="translate(0 -1)"/>',
 list:'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6m-6 4h6"/>',bag:'<path d="M5 8h14l2 13H3zM9 9V6a3 3 0 0 1 6 0v3"/>',
 x:'<path d="m6 6 12 12M18 6 6 18"/>',plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',
 back:'<path d="m15 6-6 6 6 6"/>',grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
 star:'<path d="m12 2 3.1 6.4 7.1 1-5.1 4.9 1.2 7-6.3-3.3-6.3 3.3 1.2-7-5.1-4.9 7.1-1z"/>',
 truck:'<path d="M2 5h12v12H2zm12 5h4l4 4v3h-8"/><circle fill="#fff" cx="6" cy="17" r="2.5"/><circle fill="#fff" cx="18" cy="17" r="2.5"/>',
 clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v5h3.5"/>',
 check:'<path d="m5 12 4 4L19 6"/>',
 brand:'<path d="M7.5 5.5V18h10" stroke-width="2.9"/><path d="M12.5 6.5H18m-3 4H20" stroke-width="2.1"/>'
};
const I=(k,n=20)=>'<svg width="'+n+'" height="'+n+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+iconData[k]+'</svg>';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const money=n=>new Intl.NumberFormat('tr-TR',{style:'currency',currency:'TRY',maximumFractionDigits:n%1?2:0,minimumFractionDigits:n%1?2:0}).format(n);
const lookup=id=>db.find(r=>r.id===id);
const getMeal=(rid,mid)=>lookup(rid)?.meals.find(m=>m[0]===mid);
const price=x=>{const m=getMeal(x.r,x.m);return (m?.[3]||0)+(sides.find(z=>z[0]===x.side)?.[2]||0)-savings(x)+extras.filter(z=>x.extras?.includes(z[0])).reduce((a,z)=>a+z[2],0)};
state.cart=state.cart.filter(x=>x&&getMeal(x.r,x.m)&&Number.isInteger(x.q)&&x.q>0&&x.q<=20);
state.orders=state.orders.filter(x=>x&&Array.isArray(x.names)&&Number.isInteger(x.step)&&x.step>=0&&x.step<=3&&Number.isFinite(x.total)&&lookup(x.rest));
function save(){try{const {mode,address,fav,cart,orders}=state;localStorage.setItem(ns,JSON.stringify({mode,address,fav,cart,orders}))}catch{}}
function picture(r,{eager=false}={}){return '<span class="photo" data-photo="'+r.id+'"><span class="fallback" aria-hidden="true">'+r.emo+'</span><img src="./media/'+r.id+'.jpg" alt="" '+(eager?'fetchpriority="high"':'loading="lazy"')+' decoding="async" data-food></span>'}
document.addEventListener('error',e=>{if(e.target instanceof HTMLImageElement && e.target.matches('[data-food]')) e.target.hidden=true},true);
const qty=(q,key)=>'<div class="qty"><button data-act="'+key+'-down" aria-label="Adedi azalt">'+I('minus',16)+'</button><output aria-label="Adet">'+q+'</output><button data-act="'+key+'-up" aria-label="Adedi artır">'+I('plus',16)+'</button></div>';
const eta=r=>state.mode==='pickup'?'15–25 dk':r.eta.join('–')+' dk';
function hoursMarkup(r,details=false){return '<p class="hours">'+I('clock',15)+'<span>'+(details?'Her gün ':'')+hours[r.id]+'</span></p>'}
function favorite(r){const on=state.fav.includes(r.id);return '<button class="fav '+(on?'on':'')+'" data-act="fav" data-id="'+r.id+'" aria-pressed="'+on+'" aria-label="'+esc(r.name+(on?' favorilerden çıkar':' favorilere ekle'))+'">'+I('heart',19)+'</button>'}
function card(r){return '<article class="card"><button class="card-open" data-act="rest" data-id="'+r.id+'">'+picture(r)+'<span class="badge">'+r.badge+'</span><div class="card-title"><h3>'+r.name+'</h3><span class="rating">'+I('star',13)+r.rating+'</span></div><p class="meta">'+r.tags+' · '+eta(r)+' · '+(state.mode==='delivery'?money(r.fee)+' teslimat':'Ücretsiz gel-al')+'</p>'+hoursMarkup(r)+'</button>'+favorite(r)+'</article>'}
const none=(title,desc,button='Keşfet')=>'<section class="empty"><h3>'+title+'</h3><p>'+desc+'</p><button class="secondary" data-act="nav" data-id="home">'+button+'</button></section>';
function resultHtml(){
 const q=state.query.trim().toLocaleLowerCase('tr-TR');
 const rows=db.filter(r=>(state.cat==='all'||state.cat===r.id)&&(!q||[r.name,r.tags,...r.meals.map(m=>m[1])].join(' ').toLocaleLowerCase('tr-TR').includes(q)));
 return '<div class="section-title"><div><h2>'+((q||state.cat!=='all')?'Arama sonuçları':'Yakınındaki restoranlar')+'</h2><p>'+esc(addresses[state.address])+' · '+(state.mode==='delivery'?'Teslimat':'Gel al')+'</p></div><span class="count">'+rows.length+' restoran</span></div>'+
 (rows.length?'<div class="grid">'+rows.map(card).join('')+'</div>':'<section class="empty"><h3>Restoran bulunamadı</h3><p>Başka bir yemek adı veya kategori dene.</p><button class="secondary" data-act="clear-search">Aramayı temizle</button></section>');
}
function campaignSection(){
 return '<section class="campaigns" aria-labelledby="campaigns-title" '+(state.query?'hidden':'')+'><div class="section-title"><div><h2 id="campaigns-title">Kampanyalar</h2><p>Menüye yan ürün ve içecek dâhil.</p></div></div><div class="campaign-grid">'+Object.entries(campaigns).map(([id,c])=>{
   const r=lookup(c.rid);
   return '<article class="campaign"><button type="button" class="campaign-photo" data-act="rest" data-id="'+r.id+'" aria-label="'+esc(r.name)+' menüsünü aç">'+picture(r,{eager:id==='smash'})+'</button><div class="campaign-copy"><div class="campaign-info"><strong>'+esc(c.title)+'</strong><span class="promo-price"><b>'+money(c.now)+'</b><s aria-label="Normal fiyat '+money(c.was)+'">'+money(c.was)+'</s></span></div><button type="button" class="campaign-plus" data-act="campaign-add" data-id="'+id+'" aria-label="'+esc(c.title)+' sepete ekle">'+I('plus',20)+'</button></div></article>';
 }).join('')+'</div></section>';
}
function home(){
 return '<div class="modes" aria-label="Sipariş türü">'+[['delivery','truck','Teslimat'],['pickup','bag','Gel al']].map(([k,i,l])=>'<button data-act="mode" data-id="'+k+'" aria-pressed="'+(state.mode===k)+'">'+I(i,17)+l+'</button>').join('')+'</div>'+
 '<div class="search">'+I('search',21)+'<input type="search" id="search" placeholder="Restoran veya yemek ara" autocomplete="off" aria-label="Restoran veya yemek ara" value="'+esc(state.query)+'"><button aria-label="Aramayı temizle" data-act="clear-search" '+(state.query?'':'hidden')+'>'+I('x',17)+'</button></div>'+
 campaignSection()+
 '<div class="category" aria-label="Kategoriler">'+categories.map(([id,text,img])=>'<button data-act="cat" data-id="'+id+'" aria-pressed="'+(state.cat===id)+'"><span class="tile" aria-hidden="true">'+(img==='grid'?I(img,22):img)+'</span>'+text+'</button>').join('')+'</div>'+
 '<section id="results" aria-label="Restoranlar">'+resultHtml()+'</section>';
}
function restaurant(r){return '<button class="back" data-act="back-rest">'+I('back',19)+'Restoranlara dön</button><div class="detail-cover">'+picture(r,{eager:true})+favorite(r)+'</div><div class="detail-head"><h1>'+r.name+'</h1><p class="meta"><span class="rating">'+I('star',13)+r.rating+' ('+r.reviews+')</span>'+r.tags+' · '+eta(r)+' · '+(state.mode==='delivery'?money(r.fee)+' teslimat':'Gel al')+'</p>'+hoursMarkup(r,true)+'</div><h2 class="section-label">Menü</h2>'+r.meals.map(([id,name,desc,p])=>'<button class="meal" data-act="meal" data-id="'+r.id+':'+id+'"><span><strong>'+name+'</strong><p>'+desc+'</p><strong class="price">'+money(p)+'</strong></span><span class="iconbtn">'+I('plus',20)+'</span></button>').join('')+'<p class="help-footer">Menü, fiyatlar ve restoran bilgileri demo verisidir.</p>'}
function costs(){
 const discount=state.cart.reduce((a,x)=>a+savings(x)*x.q,0);
 const sub=state.cart.reduce((a,x)=>a+price(x)*x.q,discount);
 const del=state.mode==='delivery'?(lookup(state.cart[0]?.r)?.fee||0):0;
 return {sub,discount,del,total:sub+del-discount};
}
function costMarkup(){const c=costs();return '<div class="summary"><div class="fee"><span>Ara toplam</span><strong>'+money(c.sub)+'</strong></div>'+(c.discount?'<div class="fee discount"><span>Kampanya indirimi</span><strong>−'+money(c.discount)+'</strong></div>':'')+'<div class="fee"><span>'+(state.mode==='delivery'?'Teslimat':'Gel al')+'</span><strong>'+money(c.del)+'</strong></div><div class="fee total"><span>Toplam</span><strong>'+money(c.total)+'</strong></div></div>'}
function repeatableOrder(){return state.orders.find(o=>repeatRows(o).length);}
function repeatRows(o){
 if(Array.isArray(o.rows))return o.rows.filter(x=>x&&x.r===o.rest&&getMeal(x.r,x.m)&&Number.isInteger(x.q)&&x.q>0&&x.q<=20).map(x=>({...x,extras:[...(x.extras||[])]}));
 return o.names.flatMap(s=>{const m=String(s).match(/^(\d+) × (.+)$/u);if(!m)return [];const q=+m[1], meal=lookup(o.rest)?.meals.find(x=>x[1]===m[2]);return meal&&q>0&&q<=20?[{r:o.rest,m:meal[0],side:'small',extras:[],q}]:[]});
}
function repeatMarkup(){
 const o=repeatableOrder();
 return o?'<section class="repeat"><div><strong>Son siparişin</strong><p>'+esc(lookup(o.rest).name)+'</p></div><button class="secondary" data-act="repeat">Siparişi tekrarla</button></section>':'<p class="help-footer">İlk siparişinden sonra aynı ürünleri buradan tekrar ekleyebilirsin.</p>';
}
function cart(){
 if(!state.cart.length)return '<h1 class="view-title">Sepetim</h1>'+none('Sepetin boş','Menüden bir yemek seçip buraya ekleyebilirsin.')+repeatMarkup();
 return '<h1 class="view-title">Sepetim</h1><h2 class="section-label">'+lookup(state.cart[0].r).name+'</h2>'+state.cart.map((x,i)=>'<div class="cart-line" data-row="'+i+'"><div><strong>'+lineName(x)+'</strong><p>'+lineOptions(x)+'</p><button class="edit" data-act="edit" data-id="'+i+'">Düzenle</button></div><div>'+qty(x.q,'cart')+'<p>'+money(price(x)*x.q)+'</p></div></div>').join('')+costMarkup()+'<button class="primary full" data-act="nav" data-id="checkout">Siparişi gözden geçir</button>'+repeatMarkup();
}
const methodOptions={
 delivery:[['demo-card','Kartla ödeme (demo)'],['door-cash','Kapıda nakit'],['door-card','Kapıda kart']],
 pickup:[['demo-card','Kartla ödeme (demo)'],['pickup-cash','Teslim alırken nakit'],['pickup-card','Teslim alırken kart']]
};
function payOptions(){
 return '<fieldset class="payment"><legend>Ödeme yöntemi</legend>'+methodOptions[state.mode].map(([id,label])=>'<label class="opt"><input name="payment" type="radio" value="'+id+'" '+(state.payment===id?'checked':'')+'><span>'+label+'</span></label>').join('')+'<p>Yalnızca demo seçimi. Kart bilgisi istenmez, ödeme alınmaz.</p></fieldset>';
}
function payLabel(mode,id){return (methodOptions[mode]||[]).find(m=>m[0]===id)?.[1]}
function repeatCart(o){state.cart=repeatRows(o);save();closeSheet(false);nav('cart');qs('.view-title').setAttribute('tabindex','-1');qs('.view-title').focus({preventScroll:true});tell('Ürünler sepetine eklendi')}
function checkout(){
 if(!state.cart.length)return cart();
 return '<button class="back" data-act="nav" data-id="cart">'+I('back',19)+'Sepete dön</button><h1 class="view-title">Siparişi onayla</h1><div class="banner">Bu bir demo. Kart veya gerçek adres gerekmez; ödeme alınmaz ve restorana sipariş gitmez.</div>'+
 '<h2 class="section-label">'+(state.mode==='delivery'?'Teslimat noktası':'Teslim alma noktası')+'</h2><p class="muted">'+(state.mode==='delivery'?esc(addresses[state.address]):lookup(state.cart[0].r).name)+'</p>'+
 '<h2 class="section-label">Sipariş özeti</h2><ul class="checkout-items">'+state.cart.map(x=>'<li>'+x.q+' × '+lineName(x)+'</li>').join('')+'</ul>'+payOptions()+costMarkup()+'<button class="primary full" data-act="place">Demo siparişini ver</button>';
}
function orders(){
 const rows=state.orders.slice(0,6);
 if(!rows.length)return '<h1 class="view-title">Siparişlerim</h1>'+none('Henüz sipariş yok','Demo siparişi verdikten sonra durumunu burada takip edebilirsin.');
 return '<h1 class="view-title">Siparişlerim</h1><div class="banner">Takip adımları simüle edilir. Gerçek sipariş veya kurye yoktur.</div>'+rows.map(o=>{
   const stages=o.mode==='pickup'?['Sipariş alındı','Hazırlanıyor','Teslim almaya hazır','Teslim alındı']:['Sipariş alındı','Hazırlanıyor','Kurye yolda','Teslim edildi'];
   return '<article class="tracking"><h2>'+esc(lookup(o.rest).name)+'</h2><p class="meta">'+esc(o.id)+' · '+money(o.total)+(o.mode==='pickup'?' · Gel al':' · Teslimat')+'</p><p class="meta">'+o.names.map(esc).join(', ')+'</p>'+(payLabel(o.mode,o.payment)?'<p class="meta">Ödeme yöntemi: '+payLabel(o.mode,o.payment)+'</p>':'')+'<ol class="steps">'+stages.map((s,i)=>'<li class="'+(i===o.step?'current':i<o.step?'done':'')+'" '+(i===o.step?'aria-current="step"':'')+'><span class="step-ind">'+(i<o.step?I('check',15):i+1)+'</span>'+s+'</li>').join('')+'</ol>'+
   (o.step<3?'<div class="actions"><button class="primary" data-act="next" data-id="'+esc(o.id)+'">Demoda sonraki adım</button></div>':'')+'</article>'
 }).join('');
}
function lineOptions(x){const s=sides.find(o=>o[0]===x.side);return (s?s[1]:'Tek ürün')+extras.filter(o=>x.extras?.includes(o[0])).map(o=>' · '+o[1]).join('')}
function nav(view){state.view=view;render();window.scrollTo(0,0)}
function render(){
 const count=state.cart.reduce((a,x)=>a+x.q,0);
 const which=state.view==='rest'?'home':state.view==='checkout'?'cart':state.view;
 const content=state.view==='rest'?restaurant(lookup(state.rest)):state.view==='favorites'?'<h1 class="view-title">Favorilerim</h1>'+(state.fav.length?'<div class="grid">'+db.filter(r=>state.fav.includes(r.id)).map(card).join('')+'</div>':none('Favorilerin burada','Beğendiğin restoranın kalbine dokun.')):state.view==='cart'?cart():state.view==='checkout'?checkout():state.view==='orders'?orders():home();
 app.innerHTML='<div class="shell"><header class="top wrap"><button class="brand" data-act="nav" data-id="home" aria-label="CenGO ana sayfa"><img class="brand-logo" src="./media/cengo.jpg" alt="" width="50" height="50" decoding="async"><span class="brandword">CenGO</span></button><span class="demo">Demo</span></header><main id="main" class="wrap"><button class="location" data-act="address">'+I('pin',22)+'<span><small>'+ (state.mode==='pickup'?'Yakınındaki bölge':'Teslimat bölgesi') +'</small><strong>'+esc(addresses[state.address])+'</strong></span><span class="chev">'+I('chev',16)+'</span></button>'+content+'</main><nav class="tabs" aria-label="Ana gezinme">'+[['home','home','Keşfet'],['favorites','heart','Favoriler'],['orders','list','Siparişler'],['cart','bag','Sepet']].map(([id,i,l])=>'<button data-act="nav" data-id="'+id+'" '+(id===which?'aria-current="page"':'')+'>'+I(i,22)+l+(id==='cart'&&count?'<span class="dotcount">'+count+'</span>':'')+'</button>').join('')+'</nav></div>';
}
let editing=null,modalQuantity=1,timeout,returnFocus=null;
function tell(s){toast.textContent=s;clearTimeout(timeout);timeout=setTimeout(()=>toast.textContent='',2100)}
function openSheet(title,html,opener){returnFocus=opener||document.activeElement;mainDialog.innerHTML='<div class="sheet-inner"><header class="sheet-head"><h2 id="sheet-title">'+title+'</h2><button class="iconbtn" data-act="close" aria-label="Kapat">'+I('x',20)+'</button></header>'+html+'</div>';if(!mainDialog.open){if(typeof mainDialog.showModal==='function')mainDialog.showModal();else mainDialog.setAttribute('open','')} }
function closeSheet(restore=true){if(mainDialog.open){if(typeof mainDialog.close==='function')mainDialog.close();else mainDialog.removeAttribute('open')}if(restore&&returnFocus?.isConnected)returnFocus.focus({preventScroll:true});}
function editMeal(r,m,index,o,campaign, draft){
 const row=state.cart[index];
 campaign=draft?.campaign??row?.campaign??campaign;
 const c=offer({r,m,campaign});
 editing={r,m,index,campaign:c?campaign:undefined};modalQuantity=draft?.q||row?.q||1;
 const meal=getMeal(r,m), selected=c?'menu':(draft?.side||row?.side||'small');
 const mealOptions=c?'<p class="promotion-info">Yan ürün ve içecek dâhil · '+money(c.now)+' <s>'+money(c.was)+'</s></p>':'<fieldset><legend>Tercihin</legend>'+sides.map(([id,name,c])=>'<label class="opt"><input type="radio" name="side" value="'+id+'" '+(selected===id?'checked':'')+'><span>'+name+'</span><strong>'+(c?'+'+money(c):'Dahil')+'</strong></label>').join('')+'</fieldset>';
 openSheet(c?.title||meal[1],'<p>'+meal[2]+'</p>'+mealOptions+'<fieldset><legend>Ekstralar</legend>'+extras.map(([id,name,c])=>'<label class="opt"><input type="checkbox" name="extra" value="'+id+'" '+((draft??row)?.extras?.includes(id)?'checked':'')+'><span>'+name+'</span><strong>+'+money(c)+'</strong></label>').join('')+'</fieldset><div class="sheet-foot">'+qty(modalQuantity,'modal')+'<button class="primary" data-act="add" id="add"></button></div>',o);
 refreshMeal();
}
function modalRow(){return {r:editing.r,m:editing.m,campaign:editing.campaign,side:editing.campaign?'menu':(qs('input[name=side]:checked',mainDialog)?.value||'small'),extras:[...mainDialog.querySelectorAll('input[name=extra]:checked')].map(e=>e.value).sort(),q:modalQuantity}}
function refreshMeal(){const row=modalRow();qs('.qty output',mainDialog).textContent=row.q;qs('[data-act=modal-down]',mainDialog).disabled=row.q<=1;qs('[data-act=modal-up]',mainDialog).disabled=row.q>=20;qs('#add',mainDialog).textContent=(editing.index===null?'Sepete ekle':'Güncelle')+' · '+money(price(row)*row.q)}
function put(row,index){if(index!==null)state.cart[index]=row;else {const match=state.cart.find(x=>x.r===row.r&&x.m===row.m&&x.campaign===row.campaign&&x.side===row.side&&(x.extras||[]).join()===row.extras.join());if(match)match.q=Math.min(20,match.q+row.q);else state.cart.push(row)}save();closeSheet(false);render();tell(index!==null?'Sepet güncellendi':'Sepete eklendi')}
app.addEventListener('input',e=>{if(e.target.id!=='search')return;state.query=e.target.value;qs('.search button').hidden=!state.query;qs('.campaigns').hidden=!!state.query;qs('#results').innerHTML=resultHtml()});
app.addEventListener('change',e=>{if(e.target.matches('[name=payment]')&&payLabel(state.mode,e.target.value))state.payment=e.target.value});
mainDialog.addEventListener('change',e=>{if(e.target.matches('[name=side],[name=extra]')&&editing)refreshMeal()});
mainDialog.addEventListener('click',e=>{if(e.target===mainDialog){const r=mainDialog.getBoundingClientRect();if(e.clientY<r.top||e.clientX<r.left||e.clientX>r.right)closeSheet()}});
document.addEventListener('click',e=>{
 const button=e.target.closest('button[data-act]');if(!button||button.disabled)return;
 const {act,id}=button.dataset;
 switch(act){
  case 'nav': closeSheet(false);if(id==='home'){state.query='';state.cat='all'}nav(id);break;
  case 'rest': if(state.view!=='rest')state.returnFrom=state.view;state.rest=id;nav('rest');break;
  case 'back-rest':nav(state.returnFrom==='favorites'?'favorites':'home');break;
  case 'mode':state.mode=id;state.payment='demo-card';save();render();qs('[data-act=mode][data-id='+id+']').focus({preventScroll:true});break;
  case 'cat':state.cat=id;render();qs('[data-act=cat][data-id='+id+']').focus({preventScroll:true});break;
  case 'clear-search':state.query='';state.cat='all';render();qs('#search')?.focus();break;
  case 'fav':{const on=state.fav.includes(id);state.fav=on?state.fav.filter(x=>x!==id):[...state.fav,id];save();render();qs('.fav[data-id='+id+']')?.focus({preventScroll:true});tell(on?'Favorilerden çıkarıldı':'Favorilere eklendi');break}
  case 'address':openSheet('Bölge seç','<p>Demo için bir bölge seç. Gerçek adres girmene gerek yok.</p>'+addresses.map((a,i)=>'<button class="'+(state.address===i?'primary':'secondary')+'" data-act="pick-address" data-id="'+i+'">'+a+'</button>').join(''),button);break;
  case 'pick-address':state.address=Number(id);save();closeSheet(false);render();qs('.location').focus({preventScroll:true});break;
  case 'campaign-add':{
   if(!Object.hasOwn(campaigns,id))break;
   const c=campaigns[id],row={r:c.rid,m:c.mid,campaign:id,side:'menu',extras:[],q:1};
   if(state.cart.length&&state.cart[0].r!==row.r){
    editing={r:row.r,m:row.m,index:null,campaign:id,pending:row,quick:true};
    openSheet('Yeni sepet açılsın mı?','<p>Bir siparişe tek restoran eklenebilir. Bu ürünü eklemek mevcut sepeti değiştirir.</p><button class="primary" data-act="replace">Sepeti değiştir</button><button class="secondary" data-act="close">Vazgeç</button>',button);
   }else{put(row,null);qs('.campaign-plus[data-id="'+id+'"]')?.focus({preventScroll:true});}
   break;
  }
  case 'meal':editMeal(...id.split(':'),null,button);break;
  case 'edit':{const idx=Number(id),row=state.cart[idx];if(row)editMeal(row.r,row.m,idx,button);break}
  case 'modal-down':case 'modal-up':modalQuantity=Math.max(1,Math.min(20,modalQuantity+(act==='modal-up'?1:-1)));refreshMeal();break;
  case 'add':{const row=modalRow(),idx=editing.index;if(state.cart.length&&state.cart[0].r!==row.r){editing.pending=row;openSheet('Yeni sepet açılsın mı?','<p>Bir siparişe tek restoran eklenebilir. Bu ürünü eklemek mevcut sepeti değiştirir.</p><button class="primary" data-act="replace">Sepeti değiştir</button><button class="secondary" data-act="resume">Geri dön</button>',returnFocus)}else put(row,idx);break}
  case 'replace':{const row=editing.pending,quick=editing.quick;state.cart=[];put(row,null);if(quick)qs('.campaign-plus[data-id="'+row.campaign+'"]')?.focus({preventScroll:true});break}
  case 'resume':{const {r,m,index,campaign,pending}=editing;editMeal(r,m,index,returnFocus,campaign,pending);break}
  case 'cart-down':case 'cart-up':{const n=Number(button.closest('[data-row]').dataset.row),row=state.cart[n];row.q=Math.min(20,row.q+(act==='cart-up'?1:-1));if(!row.q)state.cart.splice(n,1);save();render();qs('[data-row="'+n+'"] [data-act="'+act+'"]')?.focus({preventScroll:true});break}
  case 'repeat':{
    const o=repeatableOrder();if(!o)return;
    const legacy=!Array.isArray(o.rows);
    if(state.cart.length||legacy){
      openSheet('Siparişi tekrarla','<p>'+(state.cart.length?'Mevcut sepetin son siparişin ürünleriyle değişecek. ':'')+(legacy?'Eski demo siparişinde ürün tercihleri ve ekstralar kayıtlı değil. Ürünler varsayılan seçenekleriyle eklenir. ':'')+'Bu işlem yeni sipariş vermez.</p><button class="primary" data-act="repeat-confirm">'+(state.cart.length?'Sepeti değiştir':'Sepete ekle')+'</button><button class="secondary" data-act="close">Vazgeç</button>',button);
    }else repeatCart(o);
    break;
  }
  case 'repeat-confirm': {const o=repeatableOrder();if(o)repeatCart(o);break}
  case 'place':{if(!state.cart.length)return;const id='CG-'+Date.now().toString(36).slice(-6).toUpperCase();const c=costs();state.orders.unshift({id,rest:state.cart[0].r,mode:state.mode,total:c.total,payment:state.payment,rows:state.cart.map(x=>({...x,extras:[...(x.extras||[])]})),names:state.cart.map(x=>x.q+' × '+lineName(x)),step:0});state.orders=state.orders.slice(0,12);state.cart=[];save();nav('orders');tell('Demo siparişi oluşturuldu');break}
  case 'next':{const row=state.orders.find(x=>x.id===id);if(row&&row.step<3){row.step++;save();render();qs('[data-act=next][data-id="'+id+'"]')?.focus({preventScroll:true});if(row.step===3)tell('Demo siparişi tamamlandı')}break}
  case 'close':closeSheet();break;
 }
});
render();

