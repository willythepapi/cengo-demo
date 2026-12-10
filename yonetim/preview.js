(()=>{
'use strict';
const copy=x=>structuredClone(x);
const newId=()=>crypto.randomUUID();
const yesterday=(d,h=12)=>{const a=new Date();a.setUTCDate(a.getUTCDate()-d);a.setUTCHours(h,12,0,0);return a.toISOString()};
const places=[
{id:'burger',name:'Köşe Burger',category:'burger',tags:'Burger · Amerikan',open:'11:00',close:'23:00',fee:29,eta:[20,30],photo:'./media/burger.jpg',active:true,meals:[{id:'smash',name:'Klasik Smash',description:'Çift smash köfte, cheddar ve ev sosu.',price:245,active:true},{id:'crispy',name:'Çıtır Tavuk Burger',description:'Çıtır tavuk ve sarımsaklı mayo.',price:215,active:true}]},
{id:'pizza',name:'Taş Fırın Pizza',category:'pizza',tags:'Pizza · İtalyan',open:'12:00',close:'22:30',fee:19,eta:[25,35],photo:'./media/pizza.jpg',active:true,meals:[{id:'marg',name:'Margherita',description:'Mozzarella ve taze fesleğen.',price:225,active:true},{id:'pepper',name:'Pepperoni Pizza',description:'Pepperoni ve ince hamur.',price:285,active:true}]}
];
const promos=[{id:'smash-offer',rid:'burger',mid:'smash',title:'Smash Menü',was:320,now:269,active:true},{id:'pizza-offer',rid:'pizza',mid:'marg',title:'Margherita Menü',was:300,now:249,active:true}];
const users=[{id:'demo-burger',email:'kose-burger@example.test',role:'owner',restaurantIds:['burger']},{id:'demo-pizza',email:'tas-firin@example.test',role:'owner',restaurantIds:['pizza']}];
const orders=[], history=new Map();
const add=(id,r,mid,total,status,days=0)=>{
 const place=places.find(x=>x.id===r), meal=place.meals.find(x=>x.id===mid), at=days?yesterday(days):new Date(Date.now()-(status==='pending'?12:6)*60000).toISOString();
 orders.push({id,rid:r,restaurantName:place.name,status,total,deliveryFee:place.fee,address:'Gölcük · Örnek Mahalle, No: 12',note:'Demo siparişi',createdAt:at,updatedAt:at,deliveredAt:status==='delivered'?at:null,mode:'delivery',payment:'door-cash',lines:[{mid,name:meal.name,quantity:1,unitPrice:total-place.fee,total:total-place.fee,side:'small',extras:[]}]});
};
add('CG-1048','burger','smash',298,'pending');
add('CG-1047','pizza','marg',268,'preparing');
add('CG-1046','burger','crispy',244,'on_the_way');
[1,1,2,2,5,8,12,21,56,62,70].forEach((days,i)=>add('CG-'+(1045-i),i%3?'burger':'pizza',i%3?'smash':'marg',i%3?274:244,'delivered',days));
let role='admin';try{if(sessionStorage.getItem('cengo-preview-role')==='owner')role='owner'}catch{}
const me=()=>role==='admin'?{id:'admin-demo',email:'Ana yönetici · Demo',role,restaurantIds:[]}:users[0];
const images=new Map();
const allow=r=>role==='admin'||me().restaurantIds.includes(r);
const result=(data,status=200)=>new Response(status===204?null:JSON.stringify(copy(data)),{status,headers:{'Content-Type':'application/json'}});
const fail=(error='İşlem tamamlanamadı.',status=400)=>result({error},status);
const day=x=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(x));
const group=(date,key)=>{if(key==='month')return date.slice(0,7);if(key==='year')return date.slice(0,4);if(key==='week'){const d=new Date(date+'T00:00:00Z');d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);return d.toISOString().slice(0,10)}return date};
function report(q){
 const from=q.get('from')||'0000-01-01', to=q.get('to')||'9999-12-31', rid=q.get('rid');
 const delivered=orders.filter(o=>o.deliveredAt&&o.status==='delivered'&&allow(o.rid)&&(!rid||o.rid===rid)&&day(o.deliveredAt)>=from&&day(o.deliveredAt)<=to);
 const bs=new Map(),rs=new Map(),products=new Map();
 for(const o of delivered){
  const key=group(day(o.deliveredAt),q.get('group'));const b=bs.get(key)||{label:key,period:key,key,count:0,total:0};b.count++;b.total+=o.total;bs.set(key,b);
  const r=rs.get(o.rid)||{id:o.rid,rid:o.rid,name:o.restaurantName,count:0,total:0};r.count++;r.total+=o.total;rs.set(o.rid,r);
  for(const l of o.lines){const k=o.rid+':'+l.mid,p=products.get(k)||{id:l.mid,rid:o.rid,name:l.name,restaurantName:o.restaurantName,quantity:0,total:0};p.quantity+=l.quantity;p.total+=l.total;products.set(k,p)}
 }
 return {total:delivered.reduce((v,o)=>v+o.total,0),count:delivered.length,buckets:[...bs.values()].sort((a,b)=>a.key.localeCompare(b.key)),restaurants:[...rs.values()],products:[...products.values()]};
}
window.cengoPreviewPhoto=name=>images.get(name);
window.cengoPreviewFetch=async(path,{method='GET',body}={})=>{
 const u=new URL(path,'https://panel.invalid'), bits=u.pathname.split('/').slice(1).map(decodeURIComponent), [name,id,,mid]=bits, b=body||{}, q=u.searchParams;
 if(name==='session')return result({user:me(),csrf:'preview-only'});
 if(name==='photos'&&method==='POST'){
  if(role!=='admin'&&(!b.rid||!allow(b.rid)))return fail('Bu restorana erişim yok.',403);
  if(typeof b.data!=='string'||b.data.length>2_800_000||!/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(b.data))return fail('JPG, PNG veya WebP seçin.');
  const p='preview-'+newId();images.set(p,b.data);return result({url:'/photos/'+p},201);
 }
 if(name==='restaurants'){
  if(method==='GET')return result(places.filter(x=>allow(x.id)));
  if(!id&&role==='admin'&&method==='POST'){const r={...b,id:newId(),meals:[]};places.push(r);return result(r,201)}
  const r=places.find(x=>x.id===id);if(!r||!allow(id))return fail('Bu restorana erişim yok.',403);
  if(bits[2]==='meals'){
   const m=r.meals.find(x=>x.id===mid);
   if(!mid&&method==='POST'){const v={...b,id:newId()};r.meals.push(v);return result(v,201)}
   if(!m)return fail('Ürün bulunamadı.',404);
   if(method==='DELETE'){m.active=false;return result({ok:true})}
   if(method==='PATCH'){Object.assign(m,b);return result(m)}
  }
  if(method==='PATCH'&&(role==='admin'||Object.keys(b).every(k=>k==='photo'))){Object.assign(r,b);return result(r)}
 }
 if(name==='campaigns'||name==='users'){
  if(role!=='admin')return fail('Yalnız ana yöneticiye açık.',403);
  const list=name==='campaigns'?promos:users;
  if(method==='GET')return result(list);
  const safe={...b};delete safe.password;
  if(method==='POST'){const x={...safe,id:newId(),role:name==='users'?'owner':undefined};list.push(x);return result(x,201)}
  const x=list.find(z=>z.id===id);if(!x)return fail('Kayıt bulunamadı.',404);
  if(method==='DELETE'){x.active=false;return result({ok:true})}
  if(method==='PATCH'){Object.assign(x,safe);return result(x)}
 }
 if(name==='orders'){
  if(id&&method==='GET'&&bits[2]==='audit'){
   const o=orders.find(z=>z.id===id);if(!o||!allow(o.rid))return fail('Sipariş bulunamadı.',404);
   return result(history.get(id)||[]);
  }
  if(method==='GET'){
   const rid=q.get('rid'),history=q.get('scope')==='history';
   return result(orders.filter(o=>allow(o.rid)&&(!rid||o.rid===rid)&&history===['delivered','cancelled'].includes(o.status)).slice(Number(q.get('offset'))||0,(Number(q.get('offset'))||0)+200));
  }
  const o=orders.find(z=>z.id===id);if(!o||!allow(o.rid))return fail('Sipariş bulunamadı.',404);
  if(method==='PATCH'){
   if(['delivered','cancelled'].includes(o.status))return fail('Sipariş kapatılmış.',409);
   if(b.ifUpdatedAt&&b.ifUpdatedAt!==o.updatedAt)return fail('Sipariş değişti. Güncelleyip tekrar deneyin.',409);
   if(role!=='admin'&&('address'in b||'note'in b))return fail('Yalnız ana yönetici düzenleyebilir.',403);
   const at=new Date().toISOString();const value=Object.fromEntries(['status','address','note','cancelReason'].filter(k=>Object.hasOwn(b,k)&&o[k]!==b[k]).map(k=>[k,b[k]]));if(b.status==='delivered')value.deliveredAt=at;
   const changes=Object.fromEntries(Object.keys(value).map(k=>[k,{from:o[k],to:value[k]}]));if(Object.keys(changes).length){const entries=history.get(id)||[];entries.push({orderId:id,at,actorRole:role==='admin'?'admin':'restaurant',changes});history.set(id,entries);Object.assign(o,value,{updatedAt:at})}return result(o);
  }
  if(method==='GET')return result([]);
 }
 if(name==='reports')return result(report(q));
 return fail('Önizlemede bu işlem desteklenmiyor.',404);
};
document.addEventListener('DOMContentLoaded',()=>{
 const bar=document.querySelector('#preview-bar'), button=bar.querySelector('button');
 button.textContent=role==='admin'?'Restoran görünümüne geç':'Ana yönetim görünümüne geç';
 button.addEventListener('click',()=>{try{sessionStorage.setItem('cengo-preview-role',role==='admin'?'owner':'admin')}catch{};location.reload()});
});
})();