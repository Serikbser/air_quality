from pathlib import Path
import re
h=Path('src/index.html').read_text().replace('</nav>', '''<select id="language" aria-label="Язык"><option value="ru">Русский</option><option value="kk">Қазақша</option><option value="en">English</option></select></nav>''').replace('</style>', '''
#language{padding:7px 9px;font-size:13px}
#advice h2{margin:0}#changes{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:18px 0}
#changes article{background:#ffffff0c;border:1px solid #ffffff1f;border-radius:12px;padding:15px}
#changes strong{font-size:21px;margin:6px 0}#changes small{display:block}
#advice button{border:1px solid #66e7ce;color:#75ead4;font-weight:650;padding:11px 16px}
@media(max-width:940px){nav{display:grid;grid-template-columns:1fr auto auto}nav div{grid-column:1/-1;grid-row:2;justify-content:space-between}nav span{font-size:13px}#language{max-width:95px}}
@media(max-width:650px){#changes{grid-template-columns:1fr}nav span{font-size:12px}nav>a{font-size:12px}nav{gap:10px 6px}}
</style>''').replace('</main>', '''<section id=advice hidden><div class=row><h2>Рекомендации</h2><small id=where></small></div><p>Сравнение с тем же часом предыдущего дня на этой станции. Это архивные данные, а не оценка безопасности воздуха сейчас.</p><div id=changes></div><div id=suggestion></div><br><button id=explore>Открыть график</button></section></main>''')
js=Path('src/app.js').read_text().replace("if(about)return;", """$('advice').hidden=about||pred;
if(about)return;
if(!pred)advice(r);""").replace('window.onresize=window.onhashchange=draw;choose();',"""window.onresize=window.onhashchange=draw;
const state=new URLSearchParams(location.search);
if(series.has(state.get('s'))){
 $('station').value=state.get('s');const id=state.get('s');
 const k=series.get(id).findIndex(v=>v.t===Number(state.get('t')));
 if(k>=0)positions.set(id,k);
 p=Number(state.get('p'))||0;if(![0,1,2].includes(p))p=0;
 $('model').selectedIndex=p?2:4;
 $('fact').checked=state.get('f')==='1';
 if(['24','48','168','720'].includes(state.get('range')))$('range').value=state.get('range');
 $('layer').selectedIndex=Number(state.get('l'))||0;
}
choose();""")
js+="""
function advice(r){
 const higher=[];
 $('where').textContent=r[1]+' · '+stamp(r.t);
 $('changes').innerHTML=names.map((name,j)=>{
 const prev=+r[6+j*5],now=+r[2+j],diff=+(now-prev).toFixed(2);
 if(diff>0)higher.push(j);
 return '<article>'+name+' · '+units[j]+'<strong style="color:'+(diff>0?'#ffbb82':diff<0?'#69e6cf':'#e4eafa')+'">'+(diff>0?'↑ +':diff<0?'↓ ':'')+fmt(diff)+'</strong><small>Сутки назад · '+fmt(prev)+'</small><small>Выбранный час · '+fmt(now)+'</small></article>'
 }).join('');
 $('suggestion').textContent=higher.length?'Выросли показатели · '+higher.map(j=>names[j]).join(', ')+'. Посмотрите график за 48 часов, чтобы проверить, был ли рост кратковременным.':'Ни один показатель не вырос. Проверьте недельный график, чтобы понять, сохраняется ли тенденция.';
 const j=higher[0]??0;
 $('explore').textContent='Открыть график · '+names[j];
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
"""
h=h.replace('<title>',"""<script>try{const c=localStorage.getItem('aqLanguage');if(!location.search&&document.documentElement.lang==='ru'&&['en','kk'].includes(c))location.replace('./'+c+'.html'+location.hash)}catch{}</script><title>""")
d={r[0]:r for r in (l.split('|') for l in Path('src/translations.txt').read_text().splitlines())}
pattern=re.compile('|'.join(map(re.escape,sorted(d,key=len,reverse=True))))
for i,code in enumerate(['ru','kk','en']):
 def tr(t):return pattern.sub(lambda m:d[m[0]][i],t)
 name='app.js' if not i else code+'.js'
 Path('dist/'+name).write_text(tr(js))
 Path('dist/'+('index' if not i else code)+'.html').write_text(tr(h).replace('lang=ru','lang='+code).replace('src="app.js"','src="'+name+'"'))
