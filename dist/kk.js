const $=id=>document.getElementById(id),names=['PM2.5','PM10','CO'],keys=['pm25','pm10','co'],models=['Базалық','Random Forest','Gradient Boosting','XGBoost','LSTM'],fmt=n=>(+n).toFixed(2),stamp=t=>new Date(t+18e6).toISOString().slice(0,16).replace('T',' ');
let data,metrics,a,p=0,points=[];
async function csv(n){return (await (await fetch(n+'.csv')).text()).trim().split('\n').slice(1).map(s=>s.trim().split(','))}
function options(id,arr){$(id).replaceChildren(...arr.map(v=>new Option(v,v)))}
const series=new Map(),positions=new Map();
function initStations(rows){
 for(const row of rows){
   if(!series.has(row[1]))series.set(row[1],[]);
   series.get(row[1]).push(row);
 }
 for(const [id,items] of series){
   items.sort((x,y)=>x.t-y.t);
   positions.set(id,items.length-1)
 }
}
function reading(id){return series.get(id)[positions.get(id)]}
function choose(){
 const id=$('station').value;
 a=series.get(id);
 $('slider').max=a.length-1;
 $('slider').value=positions.get(id);
 draw()
}
function selectP(j){p=j;$('model').selectedIndex=p?2:4;draw()}
function draw(){hideTip();
if(!a)return;
let k=+$('slider').value,r=a[k],end=r.t,start=end-(+$('range').value-1)*36e5,m=$('model').selectedIndex;
$('date').textContent=stamp(end)+' · Алматы уақыты · мкг/м³';
positions.set(r[1],k);render(r,k);if($('pred').hidden)return;
$('cards').innerHTML=names.map((s,j)=>'<button onclick="selectP('+j+')" class="'+(p==j?'on':'')+'">'+s+'<strong>'+fmt(r[6+5*j+(j?2:4)])+'</strong><small>мкг/м³</small></button>').join('');
$('title').textContent=names[p]+' · мкг/м³';
let c=$('plot'),w=c.clientWidth,g=c.getContext('2d');c.width=w*2;c.height=568;g.scale(2,2);
points=a.slice(0,k+1).filter(v=>v.t>=start).map(v=>[40+(w-62)*(v.t-start)/(end-start),v.t,+v[2+p],+v[6+p*5+m]]);
let top=Math.max(1,...points.flatMap(v=>v.slice($('fact').checked?2:3)))*1.12;
g.font='12px Arial';g.fillStyle=getComputedStyle(document.querySelector('small')).color;g.strokeStyle='#859ab438';
for(let i=0;i<=4;i++){let y=245-i*55;g.fillText(+(top*i/4).toFixed(1),1,y+4);g.beginPath();g.moveTo(40,y);g.lineTo(w-20,y);g.stroke()}
let n=w>600?5:2;g.textAlign='center';for(let i=0;i<=n;i++){let s=stamp(start+Math.round(i*(end-start)/n/36e5)*36e5);g.fillText(s.slice(8,10)+'.'+s.slice(5,7)+' '+s.slice(11),43+(w-86)*i/n,270)}
for(let j of ($('fact').checked?[2,3]:[3])){g.strokeStyle=g.fillStyle=j==3?getComputedStyle($('pred').querySelector('b')).color:'#ed9144';g.lineWidth=j==3?3:2;g.setLineDash(j==3?[]:[6,4]);let prev;for(let v of points){let x=v[0],y=245-220*v[j]/top;if(prev&&v[1]-prev[1]==36e5){g.beginPath();g.moveTo(prev[0],prev[1]);g.lineTo(x,y);g.stroke()}g.beginPath();g.arc(x,y,points.length<50?3.6:1.6,0,7);g.fill();prev=[x,y,v[1]]}}
for(const v of points){v.forecastY=245-220*v[3]/top;v.actualY=245-220*v[2]/top}show(points.at(-1))}
function show(v){$('info').textContent=stamp(v[1])+' · '+names[p]+'   Болжам '+fmt(v[3])+' мкг/м³'+($('fact').checked?'   •   Өлшем '+fmt(v[2])+' мкг/м³':'')}
function hideTip(){
 $('tip').hidden=$('dot').hidden=true;
 if(points.length)show(points.at(-1))
}
function inspectPoint(e){
 if(!points.length)return;
 const plot=$('plot'),box=plot.getBoundingClientRect(),x=e.clientX-box.left,y=e.clientY-box.top;
 const actual=$('fact').checked,tip=$('tip'),dot=$('dot');
 let best=Infinity,v,py,isActual;
 for(const point of points){
  for(const obs of (actual?[false,true]:[false])){
   const yy=obs?point.actualY:point.forecastY;
   const distance=Math.hypot(point[0]-x,yy-y);
   if(distance<best){best=distance;v=point;py=yy;isActual=obs}
  }
 }
 if(best>(e.pointerType==='touch'?34:19))return hideTip();
 show(v);
 tip.innerHTML='<span>'+stamp(v[1])+' · Алматы</span><b>'+names[p]+' · '+fmt(v[3])+' мкг/м³</b><span>24 сағат бұрынғы болжам</span>'+(actual?'<em>Нақты мән '+fmt(v[2])+' мкг/м³</em>':'');
 dot.hidden=tip.hidden=false;
 dot.style.left=v[0]+'px';dot.style.top=py+'px';dot.style.background=isActual?'#ed9144':'#159f90';
 const w=tip.offsetWidth,h=tip.offsetHeight;
 tip.style.left=Math.max(4,Math.min(box.width-w-4,v[0]-w/2))+'px';
 tip.style.top=(py>h+16?py-h-13:py+13)+'px'
}
$('plot').onpointermove=$('plot').onpointerdown=inspectPoint;
$('plot').onpointerleave=e=>{if(e.pointerType!=='touch')hideTip()};
$('plot').onpointercancel=hideTip;
document.addEventListener('pointerdown',e=>{if(e.target!==$('plot'))hideTip()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')hideTip()});
Promise.all([csv('data'),fetch('weather.json').then(x=>x.json())]).then(([d,w])=>{weather=w;let counts={};for(let r of d){let id=r[1];counts[id]=(counts[id]||0)+1;r.v=[...r.slice(2,5).map(Number),...w[id][3][counts[id]-1]]}options('layer',labels);$('layer').onchange=draw;data=d;for(let r of d)r.t=Date.parse(r[5].replace(' ','T'));initStations(d);options('station',[...series.keys()]);options('model',models);$('model').selectedIndex=4;$('station').onchange=choose;for(let id of ['slider','model','range','fact'])$(id).oninput=draw;window.onresize=window.onhashchange=draw;choose()}).catch(e=>{$('date').textContent='Жүктеу қатесі '+e})
let weather,labels=['PM2.5','PM10','CO','Температура','Ылғалдылық','Жел жылдамдығы'],units=['мкг/м³','мкг/м³','мкг/м³','°C','%','м/с'];
function render(r,k){
const titles={overview:'Ауа сапасы',forecast:'Бір тәулікке болжам',stations:'Станциялар картасы',about:'Деректер туралы'};
const slug=location.hash.slice(1),page=Object.hasOwn(titles,slug)?slug:'overview',pred=page==='forecast',about=page==='about';
document.body.classList.toggle('stations',page==='stations');
$('home').hidden=pred||about;$('pred').hidden=!pred;$('aboutPanel').hidden=!about;
$('switch').hidden=about;$('station').closest('label').hidden=about;$('date').hidden=about;
document.querySelectorAll('nav div a').forEach(link=>{
 const active=link.hash==='#'+page;
 link.classList.toggle('active',active);
 if(active)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
});
document.querySelector('h1').textContent=titles[page];
$('daily').hidden=page!=='overview';
$('compare').hidden=page!=='stations';
if(page==='stations')compareStations(r);
$('advice').hidden=about||pred;
if(about)return;
if(!pred)advice(r);
$('issue').textContent='Болжам жасалған уақыт '+stamp(r.t-864e5)+' → '+stamp(r.t)+'. Әр болжам көрсетілген уақыттан бір тәулік бұрын жасалған. Затты таңдаңыз.';
if(pred)return;
let last=a.slice(Math.max(0,k-23),k+1).filter(q=>r.t-q.t<864e5);
if(page==='overview')dailySummary(r,last);
$('board').innerHTML=labels.map((l,i)=>{
let c=['#64e5cd','#92bcff','#c5a5ff','#ffba7d','#65d5ff','#b7dd8c'][i],v=last.map(q=>q.v[i]),lo=Math.min(...v),span=Math.max(.1,Math.max(...v)-lo);
let line=last.map((q,j)=>(j&&q.t-last[j-1].t===36e5?'L':'M')+(260-(r.t-q.t)/36e5*11)+','+(36-32*(v[j]-lo)/span)).join(' ');
return '<div class=tile style="--c:'+c+'"><b>'+l+'</b><strong>'+Number(r.v[i].toFixed(2))+' <small>'+units[i]+'</small></strong><svg viewBox="0 0 264 40" preserveAspectRatio="none"><path d="'+line+'" stroke="'+c+'" stroke-width="2" fill="none"/><circle cx="260" cy="'+(36-32*(r.v[i]-lo)/span)+'" r="3" fill="'+c+'"/></svg></div>'}).join('');
let i=$('layer').selectedIndex,map=$('map'),width=map.clientWidth,scale=Math.min(1,width/340),size=256*scale;
let X=x=>(x-76.93)/360*2048*size+width/2,Y=y=>(Math.asinh(Math.tan(43.27*Math.PI/180))-Math.asinh(Math.tan(y*Math.PI/180)))*1024/Math.PI*size+214;
if(map.dataset.w!=width){map.dataset.w=width;map.innerHTML='';let x=X(-180),y=Y(85.05112878);
for(let u=Math.floor(-x/size);x+u*size<width;u++)for(let v=Math.floor(-y/size);y+v*size<428;v++){let img=new Image();img.alt='';img.style.cssText='left:'+(x+u*size)+'px;top:'+(y+v*size)+'px;width:'+Math.ceil(size)+'px;height:'+Math.ceil(size)+'px';img.src='https://tile.openstreetmap.org/11/'+u+'/'+v+'.png';map.append(img)}
map.insertAdjacentHTML('beforeend','<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a>')}
map.querySelectorAll('button').forEach(b=>b.remove());$('list').replaceChildren();
$('mapnote').textContent=labels[i]+' · '+units[i]+' · Әр станцияның уақыты бөлек көрсетілген. Әдепкіде соңғы қолжетімді жазбалар берілген.';
for(let id of Object.keys(weather)){
let [lat,lon,name]=weather[id],q=reading(id),value=Number(q.v[i].toFixed(2));
for(let pin of [true,false]){let b=document.createElement('button');b.title=id+' · '+name+' · '+stamp(q.t)+' · '+value+' '+units[i];b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',String(id===r[1]));b.className=pin?'pin'+(id==r[1]?' current':''):id==r[1]?'on':'';
if(pin){b.style.left=X(lon)+'px';b.style.top=Y(lat)+'px';b.textContent=value}else b.innerHTML='<span>'+id+'<small>'+stamp(q.t)+'</small></span><b>'+value+'</b>';
b.onclick=()=>{$('station').value=id;choose()};(pin?map:$('list')).append(b)}
}
}
const byHour=new Map();
function stationHours(id){
 if(!byHour.has(id))byHour.set(id,new Map(series.get(id).map(row=>[row.t,row])));
 return byHour.get(id)
}
function dailySummary(r,last){
 $('coverage').textContent=stamp(r.t-23*36e5)+' — '+stamp(r.t)+' · Дерек бар сағат саны: '+last.length+'/24';
 $('dailyGrid').innerHTML=names.map((name,i)=>{
 const peak=last.reduce((best,v)=>v.v[i]>best.v[i]?v:best);
 const avg=last.reduce((sum,v)=>sum+v.v[i],0)/last.length;
 return '<article><b>'+name+' · '+units[i]+'</b><strong>'+fmt(avg)+'</strong><small>Дерек бар сағаттар бойынша орташа мән</small><small>Ең жоғары мән '+fmt(peak.v[i])+' · '+stamp(peak.t).slice(11)+'</small></article>'
 }).join('')
}
let primary;
function compareStations(r){
 const id=r[1],peer=$('peer');
 if(primary!==id){
  const old=peer.value,others=[...series.keys()].filter(s=>s!==id);
  options('peer',others);
  const overlaps=others.filter(s=>series.get(id).some(v=>stationHours(s).has(v.t)));
  peer.value=overlaps.includes(old)?old:overlaps.find(s=>stationHours(s).has(r.t))||overlaps[0]||others[0];
  primary=id;peer.onchange=draw
 }
 const other=peer.value,hours=stationHours(other);
 const rows=series.get(id).filter(v=>hours.has(v.t));
 const x=rows.findLast(v=>v.t<=r.t)||rows[0];
 if(!x){$('common').textContent='Бұл станцияларда ортақ сағат жоқ. Басқа станцияны таңдаңыз.';$('pairGrid').innerHTML='';return}
 const y=hours.get(x.t);
 $('common').textContent=(x.t===r.t?'Таңдалған сағат сәйкес келеді':x.t<r.t?'Таңдалған уақытқа дейінгі соңғы ортақ сағат':'Таңдалған уақыттан кейінгі алғашқы ортақ сағат')+' · '+stamp(x.t);
 $('pairGrid').innerHTML='<table><thead><tr><th>Көрсеткіш</th><th>'+id+'</th><th>'+other+'</th></tr></thead><tbody>'+labels.map((name,i)=>{
 const max=Math.max(x.v[i],y.v[i],0.0001);
 return '<tr><td>'+name+'<small>'+units[i]+'</small></td>'+[x,y].map(v=>'<td>'+fmt(v.v[i])+(i===3?'':'<i style="width:'+100*v.v[i]/max+'%"></i>')+'</td>').join('')+'</tr>'
 }).join('')+'</tbody></table>'
}

function advice(r){
 const higher=[];
 $('where').textContent=r[1]+' · '+stamp(r.t);
 $('changes').innerHTML=names.map((name,j)=>{
 const prev=+r[6+j*5],now=+r[2+j],diff=+(now-prev).toFixed(2);
 if(diff>0)higher.push(j);
 return '<article>'+name+' · '+units[j]+'<strong style="color:'+(diff>0?'#ffbb82':diff<0?'#69e6cf':'#e4eafa')+'">'+(diff>0?'↑ +':diff<0?'↓ ':'')+fmt(diff)+'</strong><small>Бір тәулік бұрын · '+fmt(prev)+'</small><small>Таңдалған сағат · '+fmt(now)+'</small></article>'
 }).join('');
 $('suggestion').textContent=higher.length?'Өскен көрсеткіштер · '+higher.map(j=>names[j]).join(', ')+'. Өсімнің қысқа мерзімді болғанын тексеру үшін 48 сағаттық графикті қараңыз.':'Ешбір көрсеткіш өскен жоқ. Үрдістің сақталуын тексеру үшін апталық графикті қараңыз.';
 const j=higher[0]??0;
 $('explore').textContent='Графикті ашу · '+names[j];
 $('explore').onclick=()=>{p=j;$('model').selectedIndex=p?2:4;$('fact').checked=true;$('range').value=higher.length?'48':'168';location.hash='forecast';draw();$('chartBox').scrollIntoView({block:'center'})}
}
const lang=document.documentElement.lang;
$('language').value=lang;
$('language').onchange=()=>{
 const code=$('language').value;
 try{localStorage.setItem('aqLanguage',code)}catch{}
 const state=new URLSearchParams({s:$('station').value,t:a?.[+$('slider').value]?.t||0,p,f:+$('fact').checked,range:$('range').value,l:$('layer').selectedIndex});
 location.href=(code==='ru'?'./':'./'+code+'.html')+'?'+state+location.hash
}
