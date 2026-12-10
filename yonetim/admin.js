'use strict';
const app=document.querySelector('#app'), dialog=document.querySelector('#dialog'), notice=document.querySelector('#notice');
const e=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const enc=encodeURIComponent;
const money=x=>new Intl.NumberFormat('tr-TR',{currency:'TRY',style:'currency'}).format(Number(x)||0);
const amount=x=>new Intl.NumberFormat('tr-TR').format(Number(x)||0);
const displayTime=x=>{const t=new Date(x);return x&&!Number.isNaN(+t)?new Intl.DateTimeFormat('tr-TR',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Istanbul'}).format(t):'—'};
const businessDay=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const shiftDays=(date,delta)=>{const t=new Date(date+'T00:00:00Z');t.setUTCDate(t.getUTCDate()+delta);return t.toISOString().slice(0,10)};
const initDates=()=>({from:shiftDays(businessDay(),-29),to:businessDay(),group:'day',rid:''});
const groupLabels={day:'Günlük',week:'Haftalık',month:'Aylık',year:'Yıllık'};
const labels={pending:'Yeni',preparing:'Hazırlanıyor',ready:'Hazır',on_the_way:'Yolda',delivered:'Teslim edildi',cancelled:'İptal edildi'};
const paymentLabels={'demo-card':'Kart (demo)','door-cash':'Kapıda nakit','door-card':'Kapıda kart','pickup-cash':'Teslim alırken nakit','pickup-card':'Teslim alırken kart'};
const icons={orders:'<path d="M5 8h14l2 13H3zm4 0V6a3 3 0 0 1 6 0v2"/>',restaurants:'<path d="M3 9h18l-2-5H5L3 9Zm1 0v11h16V9M9 20v-6h6v6"/>',campaigns:'<path d="M20 14l-6 6a2 2 0 0 1-3 0L3 12V4h8l9 8a2 2 0 0 1 0 2Z"/><circle cx="7.5" cy="8" r="1"/>',reports:'<path d="M5 20v-4m5 4V9m5 11v-7m5 7V4"/>',users:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2m1-15a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 4v2"/>'};
const svg=k=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${icons[k]}</svg>`;
const brand=`<a class="logo" href="./" aria-label="CenGO Yönetim Paneli"><img alt="" src="../icon.svg"><span><b>CenGO</b><small>Yönetim Paneli</small></span></a>`;
const state={user:null,csrf:'',view:'orders',scope:'live',orderOffset:0,rid:'',restaurants:[],orders:[],campaigns:[],users:[],report:null,reportFilter:initDates(),tick:0,polling:false,updating:false};
const isAdmin=()=>state.user?.role==='admin';
const statusTag=(status,label)=>`<span class="tag ${e(status)}">${e(label??labels[status]??status)}</span>`;
const toggle=x=>x!==false&&x!==0;
const activeTag=x=>toggle(x)?statusTag('active','Aktif'):statusTag('inactive','Pasif');
const btn=(action,label,{id='',rid='',look='secondary compact'}={})=>`<button type="button" class="btn ${look}" data-act="${action}" data-id="${e(id)}" data-rid="${e(rid)}">${e(label)}</button>`;
const option=(value,label,current)=>`<option value="${e(value)}"${String(value)===String(current)?' selected':''}>${e(label)}</option>`;
const restOptions=(id,all=false,filter=()=>true)=>(all?option('','Tüm restoranlar',id):'')+state.restaurants.filter(filter).map(r=>option(r.id,r.name,id)).join('');
const check=(name,label,checked)=>`<label class="checkline"><input type="checkbox" name="${name}"${checked?' checked':''}> ${e(label)}</label>`;
const field=(label,content,help='')=>`<label class="field">${e(label)}${content}${help?'<small class="help">'+e(help)+'</small>':''}</label>`;
const input=(name,value='',attr='')=>`<input name="${name}" value="${e(value)}" ${attr}>`;
const errBox='<p class="error" role="alert" hidden></p>';
const empty=(title,body,action='')=>`<section class="empty"><h2>${e(title)}</h2><p>${e(body)}</p>${action}</section>`;
const page=(title,sub,actions='')=>`<header class="page-head"><div><p class="eyebrow">${isAdmin()?'Merkez yönetim':'Restoran yönetimi'}</p><h1>${e(title)}</h1><p>${e(sub)}</p></div>${actions&&'<div class="actions">'+actions+'</div>'}</header>`;
const table=(heads,rows)=>`<div class="table-wrap" tabindex="0"><table class="table"><thead><tr>${heads.map(h=>'<th scope="col">'+e(h)+'</th>').join('')}</tr></thead><tbody>${rows.map(cols=>'<tr>'+cols.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`;
const section=(title,body,sub='')=>`<section class="panel"><div class="panel-head"><div><h2>${e(title)}</h2>${sub&&'<p>'+e(sub)+'</p>'}</div></div>${body}</section>`;
const dateField=(name,value,req=false)=>field(name==='from'?'Başlangıç':'Bitiş',input(name,value,'type="date" '+(req?'required':'')));
const photoUrl=x=>typeof x==='string'?(x.startsWith('/photos/')?window.cengoPreviewPhoto(x.slice(8)):/^(?:\.\/|\/)?media\/[a-z0-9._-]+$/i.test(x)?'../'+x.replace(/^(?:\.\/|\/)/,''):null):null;
const photo=(x,cls)=>{const url=photoUrl(x);return url?`<img loading="lazy" decoding="async" class="${cls}" src="${e(url)}" alt="">`:`<span class="${cls}" aria-hidden="true"></span>`};
function toast(text){notice.textContent=text;notice.classList.add('notice');clearTimeout(state.tick);state.tick=setTimeout(()=>{notice.classList.remove('notice');notice.textContent=''},4000)}
function showErr(el,message){const p=el.querySelector('.error');if(!p)return;p.textContent=message;p.hidden=!message}
async function request(path,{method='GET',body}={}){
 const headers={Accept:'application/json'};if(body!==undefined)headers['Content-Type']='application/json';if(method!=='GET'&&state.csrf)headers['x-csrf-token']=state.csrf;
 let response;try{response=await window.cengoPreviewFetch(path,{method,body})}catch{throw new Error('Yönetim sunucusuna ulaşılamıyor. Bağlantıyı kontrol edip tekrar deneyin.')}
 const data=await response.json().catch(()=>null);
 if(!response.ok){if(response.status===401&&path!=='/login'&&state.user){reset();renderLogin('Oturumunuz sona erdi. Tekrar giriş yapın.')}const error=new Error(data?.error||'İşlem tamamlanamadı. Tekrar deneyin.');error.status=response.status;throw error}
 if(data===null&&response.status!==204)throw new Error('Sunucudan beklenen veri alınamadı.');
 return data;
}
function reset(){for(const key of Object.keys(filters))delete filters[key];Object.assign(state,{id:null,user:null,csrf:'',rid:'',view:'orders',scope:'live',orderOffset:0,restaurants:[],orders:[],campaigns:[],users:[],report:null,reportFilter:initDates()});if(dialog.open)dialog.close()}
const roleTitle=()=>isAdmin()?'Ana yönetici':'Restoran yöneticisi';
function renderLogin(error=''){
 app.innerHTML=`<main class="login" id="content"><section class="panel">${brand}<h1>Panele giriş</h1><p class="muted">Restoranları ve siparişleri yönetin.</p><form id="login" class="form-fields">${errBox}${field('Örnek e-posta',input('email','','type="email" autocomplete="username" required autofocus maxlength="180"'))}${field('Parola',input('password','','type="password" autocomplete="current-password" required maxlength="200"'))}<button class="btn primary">Giriş yap</button></form></section></main>`;
 showErr(app,error);
}
const navTitles={orders:'Siparişler',restaurants:'Restoranlar',campaigns:'Kampanyalar',reports:'Raporlar',users:'Yetkiler'};
const navGroups=[['Operasyon',['orders','restaurants']],['Büyüme',['campaigns','reports']],['Yönetim',['users']]];
const filters=Object.create(null);
const filterState=key=>filters[key]??=( {query:'',status:''} );
const clean=value=>String(value??'').toLocaleLowerCase('tr-TR').normalize('NFD').replace(/\p{M}/gu,'').replace(/ı/g,'i').trim();
function shell(){
 if(!state.user)return;
 const allowed=isAdmin()?Object.keys(navTitles):['orders','restaurants','reports'];
 const nav=navGroups.map(([label,keys])=>{const visible=keys.filter(k=>allowed.includes(k));return visible.length?'<div class="nav-group"><p class="nav-label">'+label+'</p>'+visible.map(k=>'<button type="button" data-nav="'+k+'"'+(k===state.view?' aria-current="page"':'')+'>'+svg(k)+'<span class="nav-text">'+(k==='restaurants'&&!isAdmin()?'Menüler':navTitles[k])+'</span></button>').join('')+'</div>':''}).join('');
 app.innerHTML=`<div class="layout"><aside class="rail">${brand}<div class="nav-wrap"><p class="eyebrow">Çalışma alanı</p><nav class="nav" aria-label="Yönetim">${nav}</nav></div><div class="account"><div class="account-details"><small>${e(roleTitle())}</small><br><strong>${e(state.user.email)}</strong></div>${btn('logout','Çıkış yap')}</div></aside><main class="main" id="content" tabindex="-1"></main></div>`;
}
function filterBar(key,placeholder,states=[]){
 const f=filterState(key);
 return '<div class="quick-filter" data-filter="'+key+'"><label class="field">Hızlı ara<input class="quick-search" type="search" autocomplete="off" placeholder="'+e(placeholder)+'" value="'+e(f.query)+'"></label>'+(states.length?field('Durum','<select class="quick-status">'+option('','Tüm durumlar',f.status)+states.map(([v,l])=>option(v,l,f.status)).join('')+'</select>'):'')+'<output class="filter-count" aria-live="polite"></output></div>';
}
function syncFilter(){
 const bar=app.querySelector('.quick-filter');if(!bar)return;
 const k=bar.dataset.filter,f=filterState(k),q=clean(f.query);
 const host=app.querySelector('#order-list')||app.querySelector('.main');
 const rows=[...host.querySelectorAll(k==='restaurants'?'.grid .card':'.table tbody tr')];
 let found=0;
 for(const row of rows){const tag=row.querySelector('.tag');const match=(!q||clean(row.textContent).includes(q))&&(!f.status||tag?.classList.contains(f.status));row.hidden=!match;if(match)found++}
 const label=k==='orders-history'?'Bu sayfada ':'';
 bar.querySelector('output').textContent=label+found+' / '+rows.length+' kayıt';
 const old=host.querySelector('.filter-empty');if(rows.length&&!found){if(!old){const p=document.createElement('p');p.className='filter-empty';p.textContent='Filtreye uyan kayıt yok. Aramayı veya durum filtresini değiştir.';if(k==='orders-history'||k==='orders-live')host.append(p);else bar.after(p)}}else old?.remove();
}
function renderScreen(message=''){
 const main=app.querySelector('.main');if(!main)return;
 if(message){main.innerHTML=page(navTitles[state.view],'')+empty('Veriler yüklenemedi',message,btn('refresh','Tekrar dene'));return}
 main.innerHTML=({orders:ordersPage,restaurants:restaurantsPage,campaigns:campaignsPage,reports:reportsPage,users:usersPage}[state.view]||ordersPage)();syncFilter();
}
const restaurantBy=x=>state.restaurants.find(r=>String(r.id)===String(x));
const getMeal=(rid,mid)=>restaurantBy(rid)?.meals.find(m=>String(m.id)===String(mid));
async function showView({focus=false}={}){
 if(!state.user)return;
 const view=state.view;
 if(focus){shell();const main=app.querySelector('.main');main.innerHTML='<p class="muted" role="status">Yükleniyor…</p>';main.focus()}
 try{
  if(view==='orders'){const rows=await request('/orders?'+new URLSearchParams({scope:state.scope,rid:state.rid,offset:String(state.scope==='history'?state.orderOffset:0)}));if(view!==state.view)return;state.orders=rows}
  if(view==='campaigns'){const rows=await request('/campaigns');if(view!==state.view)return;state.campaigns=rows}
  if(view==='users'){const rows=await request('/users');if(view!==state.view)return;state.users=rows}
  if(view==='reports'){const rows=await request('/reports?'+new URLSearchParams(state.reportFilter));if(view!==state.view)return;state.report=rows;state.reportApplied={...state.reportFilter}}
  if(view===state.view)renderScreen();
 }catch(error){if(view===state.view&&state.user)renderScreen(error.message)}
}
async function enter(session){
 state.user=session.user;state.csrf=session.csrf;state.restaurants=await request('/restaurants');shell();await showView();
}


const nextOrderStatus=o=>({pending:'preparing',preparing:'ready',ready:o.mode==='pickup'?'delivered':'on_the_way',on_the_way:'delivered'})[o.status];
const nextOrderLabel=(o,next=nextOrderStatus(o))=>({preparing:'Hazırlamaya al',ready:'Hazır işaretle',on_the_way:'Yola çıkar',delivered:o.mode==='pickup'?'Teslim alındı':'Teslim edildi'})[next];
const waitingMinutes=(o,now=Date.now())=>Math.max(0,Math.floor((now-Date.parse(o.createdAt))/60000))||0;
const needsAttention=o=>o.status==='pending'&&waitingMinutes(o)>=10;
function waitLabel(o){
 if(state.scope!=='live')return '';
 const n=waitingMinutes(o);const label=n<60?n+' dk':Math.floor(n/60)+' sa '+n%60+' dk';
 return '<small class="order-age'+(needsAttention(o)?' is-waiting':'')+'">'+label+(needsAttention(o)?' · Yanıt bekliyor':'')+'</small>';
}
function quickButtons(o){
 const next=nextOrderStatus(o);
 return '<div class="actions order-quick">'+(next?btn('order-advance',nextOrderLabel(o,next),{id:o.id,look:o.status==='pending'?'primary compact':'secondary compact'}):'')+btn('order','Aç',{id:o.id})+'</div>';
}
async function advanceOrder(id,button){
 const o=state.orders.find(x=>x.id===id), next=o&&nextOrderStatus(o);if(!next||state.updating)return;
 const advance=()=>request('/orders/'+enc(id),{method:'PATCH',body:{status:next,ifUpdatedAt:o.updatedAt}});
 if(next==='delivered'){modal('Teslimatı tamamla','<p>Bu sipariş teslim edildi olarak geçmişe ve ciroya eklenir.</p>',advance,nextOrderLabel(o,next));return;}
 state.updating=true;button.disabled=true;
 try{await advance();await showView();toast('Sipariş: '+labels[next]);}
 catch(err){if(err.status===409){await showView();toast('Sipariş başka bir oturumda değişti. Güncel durum gösteriliyor.')}else toast(err.message);}
 finally{state.updating=false;if(button.isConnected)button.disabled=false;}
}
function ordersList(){
 const rows=state.orders;
 if(!rows.length)return empty(state.scope==='live'?'Henüz canlı sipariş yok':'Sipariş geçmişi boş',state.scope==='live'?'Yeni siparişler otomatik olarak burada görünür.':'Teslim edilen ve iptal edilen siparişler burada saklanır.');
 return section(state.scope==='live'?'Aktif siparişler':'Tamamlanan siparişler',table(['Sipariş','Restoran','Durum','Saat','Tutar',''],rows.map(o=>[
  '№ '+e(String(o.id).slice(0,8).toUpperCase()),'<strong>'+e(o.restaurantName)+'</strong><small>'+e(o.mode==='pickup'?'Gel al':'Teslimat')+'</small>',statusTag(o.status),e(displayTime(o.createdAt))+waitLabel(o),'<span class="numeric">'+money(o.total)+'</span>',quickButtons(o)])));
}
function orderPaging(){
 if(state.scope!=='history'||(!state.orderOffset&&state.orders.length<200))return '';
 return '<div class="actions history-paging">'+(state.orderOffset?btn('orders-page','Önceki',{id:String(Math.max(0,state.orderOffset-200))}):'')+'<small>Sayfa '+(state.orderOffset/200+1)+'</small>'+(state.orders.length>=200?btn('orders-page','Sonraki',{id:String(state.orderOffset+200)}):'')+'</div>';
}
function queueSummary(){
 if(state.scope!=='live')return '';
 const groups=[['Yeni',o=>o.status==='pending'],['Hazırlanıyor',o=>o.status==='preparing'],['Hazır veya yolda',o=>['ready','on_the_way'].includes(o.status)],['10 dk+ yanıt bekleyen',needsAttention]];
 return '<div id="queue-summary" class="queue-summary">'+groups.map(([label,match],i)=>'<div class="queue-metric'+(i===3&&state.orders.some(match)?' is-waiting':'')+'"><small>'+label+'</small><strong>'+state.orders.filter(match).length+'</strong></div>').join('')+'</div>';
}
function ordersPage(){
 return page('Siparişler','Yeni siparişlerden teslimata kadar tüm sipariş akışını yönetin.',btn('refresh','Yenile'))+queueSummary()+
 `<div class="filters"><div class="tabset" aria-label="Sipariş görünümü"><button type="button" data-scope="live" aria-pressed="${state.scope==='live'}">Canlı</button><button type="button" data-scope="history" aria-pressed="${state.scope==='history'}">Geçmiş</button></div>${field('Restoran',`<select name="orders-rid" id="orders-rid">${restOptions(state.rid,true)}</select>`)}${state.scope==='live'?'<small><span class="refresh-dot"></span>15 saniyede bir yenilenir</small>':''}</div>${filterBar('orders-'+state.scope,'Sipariş no veya restoran',Object.entries(labels).filter(([k])=>state.scope==='history'?['delivered','cancelled'].includes(k):!['delivered','cancelled'].includes(k)))}<div id="order-list">${ordersList()}${orderPaging()}</div>`;
}
function restaurantsPage(){
 const rid=state.menuRid;
 const current=restaurantBy(rid);
 if(current){
  const meals=current.meals??[];
  const tableHtml=meals.length?table(['Ürün','Fiyat','Durum','İşlem'],meals.map(m=>[
   `<div class="menu-name">${photo(m.photo,'thumb')}<div><strong>${e(m.name)}</strong><small>${e(m.description??'')}</small></div></div>`,money(m.price),activeTag(m.active),
   `<div class="actions">${btn('meal-edit','Düzenle',{id:m.id,rid})}${toggle(m.active)?btn('meal-archive','Kaldır',{id:m.id,rid,look:'danger compact'}):''}</div>`])):empty('Menü boş','İlk ürününüzü fiyat, açıklama ve fotoğrafla ekleyin.');
  return page(current.name,'Fiyatları, ürünleri ve ürün fotoğraflarını ayrı ayrı yönetin.',btn('restaurant-back','Restoranlara dön')+btn('restaurant-cover','Profil fotoğrafını değiştir',{id:rid})+btn('meal-new','Ürün ekle',{rid,look:'primary'}))+
    filterBar('menu','Ürün adı veya açıklaması',[['active','Aktif'],['inactive','Pasif']])+section('Menü ürünleri',tableHtml);
 }
 const rows=state.restaurants;
 return page(isAdmin()?'Restoranlar':'Menüler',isAdmin()?'Restoran bilgilerini, açılış saatlerini ve menüleri yönetin.':'Yetkili olduğunuz restoranların ürünlerini ve fotoğraflarını yönetin.',isAdmin()?btn('restaurant-new','Restoran oluştur',{look:'primary'}):'')+
  filterBar('restaurants','Restoran, mutfak veya kategori',[['active','Aktif'],['inactive','Pasif']])+(rows.length?'<div class="grid">'+rows.map(r=>`<article class="card">${photo(r.photo,'cover')}<div class="card-body"><div class="card-title"><h2>${e(r.name)}</h2>${activeTag(r.active)}</div><p class="dim">${e(r.tags||r.category)} · ${e(r.open)}–${e(r.close)}</p><p class="dim">${(r.meals||[]).filter(m=>toggle(m.active)).length} aktif ürün</p><div class="actions">${btn('restaurant-menu','Menüyü yönet',{id:r.id,look:'primary compact'})}${isAdmin()?btn('restaurant-edit','Düzenle',{id:r.id}):btn('restaurant-cover','Profil fotoğrafını değiştir',{id:r.id})}</div></div></article>`).join('')+'</div>':empty('Restoran bulunamadı',isAdmin()?'İlk restoranınızı ekledikten sonra menü ve yetki tanımlayabilirsiniz.':'Bu hesaba henüz bir restoran atanmadı. Ana yöneticiyle görüşün.'));
}
function campaignState(c,now=Date.now()){
 if(!toggle(c.active))return ['inactive','Pasif'];
 if(c.endAt&&Date.parse(c.endAt)<=now)return ['ended','Süresi doldu'];
 if(c.startAt&&Date.parse(c.startAt)>now)return ['scheduled','Planlandı'];
 return ['active','Yayında'];
}
function campaignsPage(){
 const rows=state.campaigns;
 return page('Kampanyalar','Kampanyalı fiyat, geçerlilik tarihleri ve görünürlüğü ayarlayın.',btn('campaign-new','Kampanya oluştur',{look:'primary'}))+
 filterBar('campaigns','Kampanya, restoran veya ürün',[['active','Yayında'],['scheduled','Planlandı'],['ended','Süresi doldu'],['inactive','Pasif']])+(rows.length?section('Tüm kampanyalar',table(['Kampanya','Restoran ve ürün','Fiyat','Geçerlilik','Durum','İşlem'],rows.map(c=>[
  '<strong>'+e(c.title)+'</strong>',e(restaurantBy(c.rid)?.name??'—')+'<br><small>'+e(getMeal(c.rid,c.mid)?.name??'Kaldırılmış ürün')+'</small>',`<strong>${money(c.now)}</strong><small><s>${money(c.was)}</s></small>`,
  e(c.startAt?displayTime(c.startAt):'Hemen')+'<br><small>'+e(c.endAt?displayTime(c.endAt):'Bitiş yok')+'</small>',statusTag(...campaignState(c)),
  `<div class="actions">${btn('campaign-edit','Düzenle',{id:c.id})}${btn('campaign-remove','Kaldır',{id:c.id,look:'danger compact'})}</div>`
 ]))):empty('Henüz kampanya yok','Bir restoran ve menü ürünü seçerek ilk kampanyanızı oluşturun.'));
}
function usersPage(){
 const rows=state.users;
 return page('Restoran yetkileri','Restoran yöneticisi hesabı oluşturun, restoran atayın veya erişimi kaldırın.',btn('user-new','Yönetici oluştur',{look:'primary'}))+
 filterBar('users','E-posta veya restoran')+(rows.length?section('Yönetici hesapları',table(['Hesap','Rol','Restoran erişimi','İşlem'],rows.map(u=>[
  '<strong>'+e(u.email)+'</strong>',e(u.role==='admin'?'Ana yönetici':'Restoran yöneticisi'),
  u.role==='admin'?'Tüm restoranlar':e(u.restaurantIds.map(id=>restaurantBy(id)?.name).filter(Boolean).join(', ')||'Erişim yok'),
  u.role==='admin'?'—':btn('user-edit','Yetkileri düzenle',{id:u.id})
 ]))):empty('Hesap bulunamadı','Yeni bir restoran yöneticisi oluşturarak başlayın.'));
}
function exportReport(){
 const r=state.report,f=state.reportApplied||state.reportFilter;if(!r||!r.count)return;
 const quote=x=>{let s=String(x??'');if(/^[\s]*[=+\-@]|^[\t\r\n]/u.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};
 const cash=n=>Number(n||0).toFixed(2).replace('.',',');
 const data=[['CenGO ciro raporu',f.from,f.to,groupLabels[f.group]],['Restoran',restaurantBy(f.rid)?.name||'Tüm yetkili restoranlar'],['Toplam teslim edilen',r.count],['Toplam ciro (TL)',cash(r.total)],[],['Dönem','Sipariş','Ciro (TL)'],...(r.buckets||[]).map(x=>[x.label,x.count,cash(x.total)]),[],['Restoran','Sipariş','Ciro (TL)'],...(r.restaurants||[]).map(x=>[x.name,x.count,cash(x.total)]),[],['Ürün','Restoran','Adet','Ürün cirosu (TL)'],...(r.products||[]).map(x=>[x.name,x.restaurantName,x.quantity,cash(x.total)])];
 const url=URL.createObjectURL(new Blob(['\uFEFF',data.map(row=>row.map(quote).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download='CenGO-ciro-'+f.from+'_'+f.to+'.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
 toast('Ciro raporu indirildi.');
}
function reportsPage(){
 const report=state.report||{total:0,count:0,buckets:[],restaurants:[],products:[]}, f=state.reportFilter;
 const restaurants=[...(report.restaurants||[])].sort((a,b)=>b.count-a.count);
 const products=[...(report.products||[])].sort((a,b)=>b.quantity-a.quantity);
 const intervals=report.buckets||[];
 const max=Math.max(1,...intervals.map(x=>Number(x.total)||0));
 const buckets=intervals.length?table(['Dönem','Sipariş','Ciro'],intervals.map(x=>[e(x.label),amount(x.count),`<strong class="numeric">${money(x.total)}</strong><meter class="meter" min="0" max="${max}" value="${Number(x.total)||0}" aria-label="Dönem cirosu">${money(x.total)}</meter>`])):'<p class="panel-body muted">Bu tarihlerde teslim edilmiş sipariş bulunamadı.</p>';
 return page('Ciro ve trafik','Tarih aralığı seçin ve teslim edilen siparişleri gün, hafta, ay veya yıl bazında inceleyin.',report.count?btn('report-export','CSV indir'):'')+
 `<div class="filters"><form id="report-form" class="filter-form">${dateField('from',f.from,true)}${dateField('to',f.to,true)}${field('Dönem','<select name="group">'+Object.entries(groupLabels).map(([v,l])=>option(v,l,f.group)).join('')+'</select>')}${field('Restoran','<select name="rid">'+restOptions(f.rid,true)+'</select>')}<button class="btn primary">Raporla</button><div class="actions">${btn('range','Bugün',{id:'1'})}${btn('range','Son 7 gün',{id:'7'})}${btn('range','Son 30 gün',{id:'30'})}${btn('range','Son 12 ay',{id:'365'})}</div>${errBox}</form></div>
 <div class="summary"><article class="stat primary-metric"><small>Toplam ciro</small><strong>${money(report.total)}</strong></article><article class="stat"><small>Teslim edilen</small><strong>${amount(report.count)}</strong></article><article class="stat"><small>Ortalama sepet</small><strong>${money(report.count?report.total/report.count:0)}</strong></article></div>
 <div class="stack">${section('Dönemlere göre ciro',buckets,'Türkiye saati · İptal edilen ve devam eden siparişler dahil değildir.')}
 <div class="split">${section('Restoran trafiği',restaurants.length?table(['Restoran','Sipariş','Ciro'],restaurants.map(r=>[e(r.name),amount(r.count),money(r.total)])):'<p class="panel-body muted">Kayıt yok.</p>')}
 ${section('En çok sipariş edilen ürünler',products.length?table(['Ürün','Adet','Ciro'],products.map(p=>['<strong>'+e(p.name)+'</strong><small>'+e(p.restaurantName)+'</small>',amount(p.quantity),money(p.total)])):'<p class="panel-body muted">Kayıt yok.</p>')}</div></div>`;
}


let submitDialog=null, dialogOrigin=null;
function modal(title,body,save,saveLabel='Kaydet',danger=false){
 if(!dialog.open)dialogOrigin=document.activeElement;
 submitDialog=save;
 dialog.innerHTML=`<div class="dialog-head"><h2 id="dialog-title">${e(title)}</h2>${btn('close','Kapat')}</div><div class="dialog-body"><form id="dialog-form" class="form-fields">${errBox}${body}${save?`<div class="dialog-foot">${btn('close','Vazgeç')}<button class="btn ${danger?'danger':'primary'}" type="submit">${e(saveLabel)}</button></div>`:''}</form></div>`;
 if(!dialog.open)dialog.showModal();
 (dialog.querySelector('[autofocus]')||dialog.querySelector('.dialog-body input:not([type=hidden]),.dialog-body select,.dialog-body textarea')||dialog.querySelector('button')).focus();
}
dialog.addEventListener('close',()=>{submitDialog=null;const origin=dialogOrigin;dialogOrigin=null;if(origin?.isConnected)origin.focus()});
const formVal=(data,key)=>String(data.get(key)??'').trim();
const bool=(data,key)=>data.has(key);
const number=(data,key)=>Number(data.get(key));
function photoFields(current){
 return `<div class="photo-controls">${current?photo(current,'photo-preview'):''}${field('Fotoğraf',input('photoFile','','type="file" accept="image/png,image/jpeg,image/webp"'),'PNG, JPEG veya WebP; en fazla 2 MB.')}${current?check('removePhoto','Mevcut fotoğrafı kaldır',false):''}</div>`;
}
async function savePhoto(data,rid,current){
 const file=data.get('photoFile');if(!(file instanceof File)||!file.size)return bool(data,'removePhoto')?'':(current||'');
 if(file.size>2*1024*1024||!['image/png','image/jpeg','image/webp'].includes(file.type))throw new Error('Fotoğraf PNG, JPEG veya WebP olmalı ve 2 MB’ı geçmemeli.');
 const encoded=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(new Error('Fotoğraf okunamadı.'));reader.readAsDataURL(file)});
 return (await request('/photos',{method:'POST',body:{...rid&&{rid},data:encoded}})).url;
}
const categoryLabels={burger:'Burger',pizza:'Pizza',kebab:'Kebap',bowl:'Bowls',other:'Diğer'};
const priceAttr='type="number" min="0" max="99999" step="0.01" required';
function restaurantForm(id){
 const r=restaurantBy(id)||{}, current=r.category||'other';
 modal(id?'Restoranı düzenle':'Restoran oluştur',
  field('Restoran adı',input('name',r.name,'required maxlength="100"'))+
  `<div class="form-grid">${field('Kategori','<select name="category">'+Object.entries(categoryLabels).map(([v,l])=>option(v,l,current)).join('')+'</select>')}${field('Teslimat ücreti (₺)',input('fee',r.fee??0,priceAttr))}
  ${field('Açılış',input('open',r.open||'11:00','type="time" required'))}${field('Kapanış',input('close',r.close||'23:00','type="time" required'))}</div>`+
  field('Mutfak / etiket',input('tags',r.tags,'maxlength="140" placeholder="Örn. Türk mutfağı · Izgara"'))+photoFields(r.photo)+check('active','Müşteri uygulamasında göster',toggle(r.active)),
  async data=>{
   const body={name:formVal(data,'name'),tags:formVal(data,'tags'),category:formVal(data,'category'),fee:number(data,'fee'),open:formVal(data,'open'),close:formVal(data,'close'),photo:await savePhoto(data,id,r.photo),active:bool(data,'active')};
   await request('/restaurants'+(id?'/'+enc(id):''),{method:id?'PATCH':'POST',body});
  },id?'Kaydet':'Restoran oluştur');
}
function coverForm(id){
 const r=restaurantBy(id);if(!r)return;
 modal('Restoran profil fotoğrafı','<p class="dim"><strong>'+e(r.name)+'</strong> · Bu fotoğraf müşteri uygulamasındaki restoran kartında görünür.</p>'+photoFields(r.photo)+'<img class="photo-preview" data-new-profile-photo hidden alt="Yeni profil fotoğrafı önizlemesi">',async data=>{
  const photo=await savePhoto(data,id,r.photo);
  if(photo!==(r.photo||''))await request('/restaurants/'+enc(id),{method:'PATCH',body:{photo}});
 },'Fotoğrafı kaydet');
 const picker=dialog.querySelector('[name=photoFile]'), preview=dialog.querySelector('[data-new-profile-photo]'), old=dialog.querySelector('.photo-controls .photo-preview');
 const remove=dialog.querySelector('[name=removePhoto]');
 let selection=0;
 picker.addEventListener('change',()=>{
  const version=++selection,file=picker.files[0];preview.hidden=true;preview.removeAttribute('src');if(old)old.hidden=false;
  if(!file||!file.size||file.size>2*1024*1024||!['image/png','image/jpeg','image/webp'].includes(file.type))return;
  if(remove)remove.checked=false;
  const reader=new FileReader();reader.onload=()=>{if(version!==selection||!preview.isConnected)return;preview.src=reader.result;preview.hidden=false;if(old)old.hidden=true};reader.readAsDataURL(file);
 });
}
function mealForm(rid,id){
 const r=restaurantBy(rid), m=getMeal(rid,id)||{};if(!r)return;
 modal(id?'Ürünü düzenle':'Menüye ürün ekle',
  field('Ürün adı',input('name',m.name,'required maxlength="100"'))+field('Açıklama','<textarea name="description" maxlength="800">'+e(m.description)+'</textarea>')+
  field('Fiyat (₺)',input('price',m.price??'',priceAttr))+photoFields(m.photo)+check('active','Müşteri menüsünde göster',toggle(m.active)),
  async data=>{const body={name:formVal(data,'name'),description:formVal(data,'description'),price:number(data,'price'),photo:await savePhoto(data,rid,m.photo),active:bool(data,'active')};await request('/restaurants/'+enc(rid)+'/meals'+(id?'/'+enc(id):''),{method:id?'PATCH':'POST',body})},id?'Kaydet':'Ürünü ekle');
}
function confirmMeal(rid,mid){
 const m=getMeal(rid,mid);if(!m)return;
 modal('Ürünü menüden kaldır',`<p><b>${e(m.name)}</b> müşterilere artık gösterilmeyecek. Geçmiş siparişler korunur.</p>`,()=>request('/restaurants/'+enc(rid)+'/meals/'+enc(mid),{method:'DELETE'}),'Menüden kaldır',true);
}
function inputTRTime(value){
 if(!value)return '';
 const parts=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(value));return parts.replace(' ','T');
}
function dateTimeTR(value){return value?new Date(value+'+03:00').toISOString():null}
function campaignForm(id){
 const c=state.campaigns.find(x=>String(x.id)===String(id))||{};
 const rid=c.rid??state.restaurants.find(r=>r.meals?.some(m=>toggle(m.active)))?.id??'';
 if(!rid){modal('Kampanya oluştur','<p>Kampanya eklemeden önce bir restorana aktif menü ürünü ekleyin.</p>');return}
 const options=(restId,mid)=>(restaurantBy(restId)?.meals||[]).filter(m=>toggle(m.active)||String(mid)===String(m.id)).map(m=>option(m.id,m.name,mid)).join('');
 modal(id?'Kampanyayı düzenle':'Kampanya oluştur',
  field('Başlık',input('title',c.title,'required maxlength="110"'))+
  `<div class="form-grid">${field('Restoran','<select id="campaign-rid" name="rid" required>'+restOptions(rid,false,r=>r.meals?.some(m=>toggle(m.active))||String(r.id)===String(c.rid))+'</select>')}
  ${field('Menü ürünü','<select id="campaign-mid" name="mid" required>'+options(rid,c.mid)+'</select>')}
  ${field('Normal fiyat (₺)',input('was',c.was??'',priceAttr))}${field('Kampanya fiyatı (₺)',input('now',c.now??'',priceAttr))}
  ${field('Başlangıç',input('startAt',inputTRTime(c.startAt),'type="datetime-local"'),'Boşsa hemen başlar.')}${field('Bitiş',input('endAt',inputTRTime(c.endAt),'type="datetime-local"'),'Boşsa bitiş tarihi yoktur.')}</div>`+
  check('active','Kampanyayı etkinleştir',toggle(c.active)),
  async data=>{
   const now=number(data,'now'),was=number(data,'was');
   if(now>=was)throw new Error('Kampanya fiyatı normal fiyattan düşük olmalı.');
   const startAt=dateTimeTR(formVal(data,'startAt')),endAt=dateTimeTR(formVal(data,'endAt'));
   if(startAt&&endAt&&startAt>=endAt)throw new Error('Bitiş, başlangıçtan sonra olmalı.');
   await request('/campaigns'+(id?'/'+enc(id):''),{method:id?'PATCH':'POST',body:{rid:formVal(data,'rid'),mid:formVal(data,'mid'),title:formVal(data,'title'),was,now,active:bool(data,'active'),startAt,endAt}});
  },id?'Kaydet':'Kampanya oluştur');
 dialog.querySelector('#campaign-rid').addEventListener('change',ev=>{dialog.querySelector('#campaign-mid').innerHTML=options(ev.target.value,'')});
}
function userForm(id){
 const u=state.users.find(x=>String(x.id)===String(id));
 const access=`<fieldset><legend>Restoran erişimi</legend>${state.restaurants.length?state.restaurants.map(r=>`<label class="checkline"><input type="checkbox" name="restaurantIds" value="${e(r.id)}"${u?.restaurantIds.some(x=>String(x)===String(r.id))?' checked':''}> ${e(r.name)}</label>`).join(''):'<p class="muted">Önce bir restoran oluşturun.</p>'}</fieldset>`;
 modal(u?'Restoran yetkilerini düzenle':'Restoran yöneticisi oluştur',
  (u?`<p><b>${e(u.email)}</b></p>`:field('E-posta',input('email','','type="email" required maxlength="180"'))+
   field('Geçici parola',input('password','','type="password" required minlength="12" maxlength="200" autocomplete="new-password"'),'En az 12 karakter. Parolayı hesap sahibine güvenli biçimde iletin.'))+access+
  '<p class="muted">İşareti kaldırmak restoran erişimini sonlandırır. Hiçbir restoran işaretli değilse hesap restoran verilerini göremez.</p>',
  async data=>{
   const restaurantIds=data.getAll('restaurantIds');const body=u?{restaurantIds}:{email:formVal(data,'email'),password:String(data.get('password')||''),restaurantIds};
   await request('/users'+(u?'/'+enc(u.id):''),{method:u?'PATCH':'POST',body});
  },u?'Yetkileri kaydet':'Hesabı oluştur');
}


const auditLabels={status:'Durum',address:'Teslimat adresi',note:'Sipariş açıklaması',cancelReason:'İptal nedeni',deliveredAt:'Teslim saati'};
function auditValue(key,value){
 if(value==null||value==='')return '—';
 return key==='status'?(labels[value]||value):key==='deliveredAt'?displayTime(value):String(value);
}
async function loadOrderAudit(id){
 const panel=dialog.querySelector('[data-order-audit]');if(!panel)return;
 try{
  const log=await request('/orders/'+enc(id)+'/audit');if(!panel.isConnected)return;
  if(!Array.isArray(log)||!log.length){panel.textContent='Bu siparişte henüz bir değişiklik kaydı yok.';return;}
  panel.innerHTML='<ol class="audit-list">'+log.slice(-80).reverse().map(x=>{
   const who=x.actorRole==='admin'?'Ana yönetici':x.actorRole==='restaurant'?'Restoran yöneticisi':'Önceki kayıt';
   const entries=Object.entries(x.changes||{}).filter(([k])=>Object.hasOwn(auditLabels,k));
   return '<li><header><strong>'+e(who)+'</strong><time>'+e(displayTime(x.at))+'</time></header>'+entries.map(([key,d])=>'<p><b>'+e(auditLabels[key])+'</b><span>'+e(auditValue(key,d?.from))+' → '+e(auditValue(key,d?.to))+'</span></p>').join('')+'</li>';
  }).join('')+'</ol>';
 }catch(error){if(panel.isConnected)panel.textContent='Değişiklik geçmişi alınamadı.'}
}
function orderDetails(id){
 const o=state.orders.find(x=>String(x.id)===String(id));if(!o)return;
 const next=nextOrderStatus(o);
 const live=Boolean(next);
 const lines=(o.lines||[]).map(x=>`<li><div><strong>${amount(x.quantity)} × ${e(x.name)}</strong>${x.side==='menu'||x.extras?.length?`<br><small>${e([...(x.side==='menu'?['Menü']:[]),...(Array.isArray(x.extras)?x.extras.map(v=>({drink:'Ek içecek',sauce:'Ek sos'})[v]??v):[])].join(' · '))}</small>`:''}</div><span class="numeric">${money(x.total)}</span></li>`).join('');
 const shipping=o.mode==='pickup'?'Gel al':'Teslimat';
 const readonly=!isAdmin()||!live;
 const details=`<div class="actions">${statusTag(o.status)} <small>${e(displayTime(o.createdAt))}</small></div><p><strong>${e(o.restaurantName)}</strong> · ${shipping} · ${e(paymentLabels[o.payment]||'Ödeme belirtilmemiş')}</p><ul class="order-rows">${lines}</ul><p class="numeric"><strong>Toplam: ${money(o.total)}</strong></p>${o.cancelReason?`<div class="error"><strong>İptal nedeni:</strong> ${e(o.cancelReason)}</div>`:''}`;
 const orderFields=readonly?`<dl class="order-meta">${o.address?`<div><dt>Adres</dt><dd>${e(o.address)}</dd></div>`:''}${o.note?`<div><dt>Sipariş açıklaması</dt><dd>${e(o.note)}</dd></div>`:''}</dl>`:
  (o.mode==='pickup'?'<p class="muted">Gel al siparişinde teslimat adresi bulunmaz.</p>':field('Teslimat adresi','<textarea name="address" maxlength="400" required>'+e(o.address)+'</textarea>'))+field('Sipariş açıklaması','<textarea name="note" maxlength="800">'+e(o.note)+'</textarea>');
 const transition=live?field('Sipariş durumu','<select name="status" required>'+option(o.status,labels[o.status],o.status)+option(next,labels[next],o.status)+'</select>'):'';
 const canSubmit=live;
 modal('Sipariş '+String(o.id).slice(0,8).toUpperCase(),details+orderFields+transition+(live?'<div>'+btn('order-cancel','Siparişi iptal et',{id,look:'danger compact'})+'</div>':'')+'<section class="order-audit"><h3>Değişiklik geçmişi</h3><div data-order-audit aria-live="polite">Yükleniyor…</div></section>',
  canSubmit?async data=>{
   const body={};const status=formVal(data,'status');if(status!==o.status)body.status=status;
   if(isAdmin()){if(data.has('address')&&formVal(data,'address')!==(o.address||''))body.address=formVal(data,'address');if(formVal(data,'note')!==(o.note||''))body.note=formVal(data,'note')}
   if(!Object.keys(body).length)throw new Error('Kaydetmeden önce bir değişiklik yapın.');
   await request('/orders/'+enc(id),{method:'PATCH',body:{...body,ifUpdatedAt:o.updatedAt}});
  }:null);void loadOrderAudit(id);
}
function cancelOrder(id){
 const o=state.orders.find(x=>x.id===id);if(!o)return;
 modal('Siparişi iptal et','<p>İptal edilen sipariş geçmişe taşınır ve ciroya eklenmez.</p>'+field('İptal nedeni','<textarea name="cancelReason" maxlength="400" required autofocus></textarea>'),
  async data=>{
   const reason=formVal(data,'cancelReason');if(!reason)throw new Error('İptal nedenini yazın.');
   await request('/orders/'+enc(id),{method:'PATCH',body:{status:'cancelled',cancelReason:reason,ifUpdatedAt:o.updatedAt}});
  },'Siparişi iptal et',true);
}
async function busy(form,operation){
 const buttons=form.querySelectorAll('button[type="submit"],button:not([type])');buttons.forEach(b=>b.disabled=true);showErr(form,'');
 try{await operation()}catch(error){showErr(form,error.message)}finally{buttons.forEach(b=>b.disabled=false)}
}
document.addEventListener('submit',async ev=>{
 const f=ev.target;if(!['login','dialog-form','report-form'].includes(f.id))return;ev.preventDefault();
 const data=new FormData(f);
 if(f.id==='login'){
  await busy(f,async()=>{const result=await request('/login',{method:'POST',body:{email:formVal(data,'email'),password:String(data.get('password')||'')}});await enter(result)});return;
 }
 if(f.id==='dialog-form'&&submitDialog&&!state.updating){
  await busy(f,async()=>{state.updating=true;try{const save=submitDialog;await save(data);if(dialog.open)dialog.close();toast('Değişiklik kaydedildi.');if(state.user&&['restaurants','campaigns','users'].includes(state.view))state.restaurants=await request('/restaurants');await showView()}finally{state.updating=false}});return;
 }
 if(f.id==='report-form'){
  const from=formVal(data,'from'), to=formVal(data,'to');
  if(from>to){showErr(f,'Başlangıç tarihi bitişten sonra olamaz.');return}
  state.reportFilter={from,to,group:formVal(data,'group'),rid:formVal(data,'rid')};await showView();
 }
});
document.addEventListener('input',ev=>{
 const t=ev.target;if(!t.matches('.quick-search'))return;filterState(t.closest('.quick-filter').dataset.filter).query=t.value;syncFilter();
});
document.addEventListener('keydown',ev=>{
 if(ev.key!=='/'||ev.altKey||ev.ctrlKey||ev.metaKey||dialog.open||ev.target.closest('input,textarea,select,[contenteditable]'))return;
 const f=app.querySelector('.quick-search');if(f){ev.preventDefault();f.focus();}
});
document.addEventListener('change',ev=>{
 const t=ev.target;if(t.matches('.quick-status')){filterState(t.closest('.quick-filter').dataset.filter).status=t.value;syncFilter();return;}
 if(ev.target.id==='orders-rid'){state.rid=ev.target.value;state.orderOffset=0;void showView()}
});
document.addEventListener('click',async ev=>{
 const b=ev.target.closest('button[data-act],button[data-nav],button[data-scope]');if(!b)return;
 const {act,id,rid,nav,scope}=b.dataset;
 if(act==='close'){if(!state.updating)dialog.close();return}
 if(!state.user)return;
 try{
  if(nav){if(nav==='restaurants')state.menuRid=null; state.view=nav; await showView({focus:true});return}
  if(scope){state.scope=scope;state.orderOffset=0;await showView();return}
  switch(act){
   case 'logout':b.disabled=true;await request('/logout',{method:'POST',body:{}});reset();state.menuRid=null;renderLogin();break;
   case 'refresh':if(state.view==='restaurants')state.restaurants=await request('/restaurants');await showView();break;
   case 'orders-page':state.orderOffset=Number(id);await showView();break;
   case 'order':orderDetails(id);break;
   case 'order-advance':await advanceOrder(id,b);break;
   case 'report-export':exportReport();break;
   case 'order-cancel':cancelOrder(id);break;
   case 'restaurant-back':state.menuRid=null;renderScreen();break;
   case 'restaurant-menu':state.menuRid=id;renderScreen();break;
   case 'meal-new':mealForm(rid,'');break;
   case 'meal-edit':mealForm(rid,id);break;
   case 'meal-archive':confirmMeal(rid,id);break;
   case 'restaurant-cover':coverForm(id);break;
   case 'restaurant-new':if(isAdmin())restaurantForm('');break;
   case 'restaurant-edit':if(isAdmin())restaurantForm(id);break;
   case 'campaign-new':if(isAdmin())campaignForm('');break;
   case 'campaign-edit':if(isAdmin())campaignForm(id);break;
   case 'campaign-remove':if(isAdmin()){const c=state.campaigns.find(x=>String(x.id)===String(id));if(c)modal('Kampanyayı kaldır',`<p><b>${e(c.title)}</b> artık müşteri uygulamasında görünmez.</p>`,()=>request('/campaigns/'+enc(id),{method:'DELETE'}),'Kampanyayı kaldır',true)}break;
   case 'user-new':if(isAdmin())userForm('');break;
   case 'user-edit':if(isAdmin())userForm(id);break;
   case 'range':{const today=businessDay();state.reportFilter={...state.reportFilter,from:shiftDays(today,1-Number(id)),to:today,group:id==='365'?'month':'day'};await showView();break}
  }
 }catch(error){b.disabled=false;toast(error.message)}
});
async function pollOrders(){
 if(document.hidden||state.polling||state.updating||!state.user||state.view!=='orders'||state.scope!=='live'||dialog.open)return;
 const container=document.querySelector('#order-list');if(!container||container.contains(document.activeElement))return;
 const rid=state.rid;state.polling=true;
 try{
  const fresh=await request('/orders?'+new URLSearchParams({scope:'live',rid}));
  if(state.view==='orders'&&state.scope==='live'&&state.rid===rid&&!dialog.open&&!state.updating&&container.isConnected&&!container.contains(document.activeElement)){
   if(JSON.stringify(fresh)!==JSON.stringify(state.orders)){state.orders=fresh;container.innerHTML=ordersList();syncFilter();}else{for(const [i,n] of [...container.querySelectorAll('.order-age')].entries()){const o=state.orders[i];if(o&&n.outerHTML!==waitLabel(o))n.outerHTML=waitLabel(o)}}const summary=app.querySelector('#queue-summary');const nextSummary=queueSummary();if(summary&&summary.outerHTML!==nextSummary)summary.outerHTML=nextSummary;
  }
 }catch(error){if(state.user&&state.view==='orders')toast('Canlı siparişler yenilenemedi. Yenile düğmesiyle tekrar deneyin.')}
 finally{state.polling=false}
}
setInterval(pollOrders,15000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)void pollOrders()});
(async()=>{
 try{await enter(await request('/session'))}
 catch(error){reset();renderLogin(error.status===401?'':error.message)}
})();

