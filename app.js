'use strict';
const glyphs={
 layers:'<path d="M12 3 2 8l10 5 10-5zM2 12l10 5 10-5M2 16l10 5 10-5"/>',
 move:'<path d="M12 2v20m-3-17 3-3 3 3M9 19l3 3 3-3M2 12h20M5 9l-3 3 3 3M19 9l3 3-3 3"/>',
 search:'<circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.6"/>',plus:'<path d="M5 12h14M12 5v14"/>',minus:'<path d="M5 12h14"/>',fit:'<path d="M3 9V4h5m8 0h5v5m0 6v5h-5M8 20H3v-5"/><circle cx="12" cy="12" r="3.5"/>',
 places:'<path d="M4 18 10 4h1l6 14M7 13h7M18 9h3m-3 4h3m-1 4h1"/>',
 share:'<path d="M12 15V3M7 8l5-5 5 5M5 12H3v9h18v-9h-2"/>',
 arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',jump:'<path d="M5 19 19 5M7 5h12v12"/>',
 close:'<path d="m5 5 14 14M19 5 5 19"/>',menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',down:'<path d="m5 9 7 7 7-7"/>'
};
const icon=s=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+glyphs[s]+'</svg>';
const nameOf=i=>layers[i].title[lang],group=i=>i<5?i:i<13?1:i<21?2:i<29?3:4;
const short=i=>[T('Overall','総合'),T('Social','社会'),T('Economic','経済'),T('Housing & Infra.','住宅・インフラ'),T('Community','地域協働')][i];
const grade=k=>[T('Very low','最下位水準'),T('Low','下位水準'),T('Moderate','中央水準'),T('High','上位水準'),T('Very high','最上位水準')][k-1];
const unit=()=>lang?({'per 10,000':'／万人','per 1,000 households':'戸／千世帯','per km':'箇所／km','cars/household':'台／世帯','¥1,000':'千円'}[layers[layer].unit]||layers[layer].unit):layers[layer].unit;
const num=(x,n=3)=>x.toLocaleString('en-US',{maximumFractionDigits:n});
const val=(x,i=layer)=>{
 const u=i===layer?unit():'';
 // For S3, keep a fourth decimal when three digits would look like a class break.
 const nearCut=layers[i].id==='S3' && layers[i].bounds.some(b=>Math.round(x*1000)===b*1000);
 return num(x,i<5||i===28||nearCut?4:3)+(u==='%'?'%':u?' '+u:'');
};
const dot=k=>'<i class="dot" style="--color:'+palette[k-1]+'"></i>';
const cls=(k,i=layer)=>lang?layers[i].labels[layers[i].rev?5-k:k-1]:grade(k)+(i>4?' resilience':'');
const cross='<button class="close" aria-label="Close" data-close>'+icon('close')+'</button>';
let timer,results=[],pointer=-1;
const popCodes=Object.keys(data).sort((a,b)=>data[b].pop-data[a].pop);
function toast(s){const o=$('toast');o.textContent=s;o.hidden=false;clearTimeout(timer);timer=setTimeout(()=>o.hidden=true,3200)}
function hideTip(){if(hot){hot='';paint()}$('tip').hidden=true}
function hover(code,x,y){
 if(!code||activePanel||!data[code]){canvas.style.cursor='grab';hideTip();return}
 canvas.style.cursor='pointer';const d=data[code],q=$('tip'),k=d.c[layer];
 if(hot!==code){hot=code;paint();q.innerHTML='<strong>'+city(code)+'</strong><span>'+pref(code)+' · '+code+'</span><div class="row">'+dot(k)+val(d.v[layer])+' · '+cls(k)+'</div>'}
 q.hidden=false;q.style.left=Math.max(3,x+q.offsetWidth+24>W?x-q.offsetWidth-12:x+15)+'px';q.style.top=Math.max(4,Math.min(y+10,H-q.offsetHeight-8))+'px'
}
function writeURL(full=false){
 const u=new URL(location.href);u.hash='map='+layers[layer].id+(selected?'&area='+selected:'')+(lang?'&lang=ja':'');
 if(full){
  if(!selected&&viewSet)u.hash+='&view='+[X,Y,S/homeScale].map(x=>x.toFixed(5)).join(',');
  if(filter)u.hash+='&class='+filter;
  if(!withNames)u.hash+='&labels=off';
 }
 try{history.replaceState(null,'',u)}catch{}
}
function deselect(){selected='';$('detail').hidden=true;$('legend').hidden=false;legend();writeURL();paint()}
function selectCity(code){
 if(!data[code])return;closePanel();hideTip();selected=code;filter=0;preview=0;showDetail();center(code);writeURL();
}
function showDetail(){
 const o=$('detail');o.hidden=!selected;$('legend').hidden=!!selected;
 if(!selected)return;
 const d=data[selected],k=d.c[layer];
 o.innerHTML='<div class="headrow"><div class="label">'+pref(selected)+' &nbsp; / &nbsp; '+selected+'</div><button class="close" onclick="deselect()" aria-label="Close">'+icon('close')+'</button></div>'+
 '<h2>'+city(selected)+'</h2><small>'+city(selected,1-lang)+' · '+T('Pop. ','人口 ')+num(d.pop)+'</small>'+
 '<div class="result"><div class="label">'+nameOf(layer)+'</div><div class="hline"><b>'+val(d.v[layer])+'</b>'+dot(k)+'</div><div class="faint">'+cls(k)+'　·　'+T('National mean ','全国平均 ')+val(layers[layer].mean)+'</div></div>'+
 [0,1,2,3,4].filter(i=>i!==layer).map(i=>'<button class="rank" data-layer="'+i+'">'+dot(d.c[i])+'<span>'+short(i)+'</span><span>'+d.v[i].toFixed(3)+'</span></button>').join('')+
 '<div class="actions"><button data-open="browse">'+T('Indicators','指標一覧')+icon('down')+'</button><button onclick="share()">'+T('Share','共有')+icon('share')+'</button></div>';
}
// Labels only. The original QGIS breaks, class assignments and counts stay in data.js.
// A QGIS upper limit just below a cut (or between two observations) is not
// the threshold to print. Restore only the cuts checked against the source tables.
const printedCuts={
 S1:[10,15,20,30], S2:[50,55,60,65], S5:[70,75,85,90], S6:[93,95,97,98],
 H2:[16.700687,33.142026], // Tied quantiles at the published data precision.
 H6:[0], H8:{3:100}, C2:{2:56.71}, C3:[0]
};
function legendCuts(m){
 return m.bounds.map((cut,i)=>printedCuts[m.id]?.[i] ?? cut);
}
// Boundary ownership is defined in ascending order of the measured value.
// A reversed palette changes the color order only.
function classRange(m,cuts,i){
 const {id}=m;
 const zeroClass=id==='H6'||id==='C3';
 if(zeroClass&&i===0)return 'x = 0';
 if(id==='H8'&&i===4)return 'x = 100%';
 const leftOwns=j=>id.endsWith('0')||id==='S3'||id==='S7'||(id==='S8'&&j===3)||
   (id==='E1'&&j<3)||(zeroClass&&j===0);
 const value=j=>id==='S3'?cuts[j].toFixed(1):String(cuts[j])+(m.unit==='%'?'%':'');
 if(i===0)return 'x '+(leftOwns(0)?'≤':'&lt;')+' '+value(0);
 if(i===4)return 'x '+(leftOwns(3)?'&gt;':'≥')+' '+value(3);
 return value(i-1)+(leftOwns(i-1)?' &lt; ':' ≤ ')+'x'+(leftOwns(i)?' ≤ ':' &lt; ')+value(i);
}
function legend(){
 const m=layers[layer],digits=layer<=4||m.id==='E2'||m.id==='E5'?3:2;
 const bounds=legendCuts(m).map(x=>m.id==='S3'?x.toFixed(1):x.toLocaleString('en-US',{maximumFractionDigits:digits,useGrouping:false}));
 $('legend').innerHTML='<div class="legendtop"><span class="label">'+(layer<5?T('Resilience score','レジリエンス得点'):T('Indicator value','指標値'))+(unit()?' · '+unit():'')+'</span><button data-open="info">'+T('Map key','凡例')+icon('info')+'</button></div>'+
 '<div id="swatches">'+[0,1,2,3,4].map(i=>{const k=m.rev?5-i:i+1;return '<button aria-label="'+cls(k)+'" aria-pressed="'+(filter===k)+'" data-level="'+k+'" style="--color:'+palette[k-1]+'" class="'+(filter===k?'active':filter?'dim':'')+'"></button>'}).join('')+
 '</div><div class="ticks">'+bounds.map((x,i)=>'<span style="left:'+20*(i+1)+'%">'+x+'</span>').join('')+'</div><div class="ends" id="ends"></div>';
 ends(filter);
 document.querySelectorAll('[data-level]').forEach(e=>{
 const k=+e.dataset.level;e.onpointerenter=ev=>{if(ev.pointerType==='mouse'){preview=k;ends(k);paint()}};e.onpointerleave=()=>{preview=0;ends(filter);paint()};e.onclick=()=>{preview=0;filter=filter===k?0:k;legend();paint()}
 })
}
function ends(k){
 let m=layers[layer];$('ends').innerHTML=k?'<span>'+cls(k)+' · '+num(m.counts[k-1])+T(' areas','地域')+'</span>'+(filter&&k==filter?'<button onclick="filter=0;legend();paint()">'+T('Clear ×','解除 ×')+'</button>':''):'<span>'+T(m.rev?'Higher resilience':'Lower resilience',m.rev?'得点が高い':'得点が低い')+'</span><span>'+T(m.rev?'Lower resilience':'Higher resilience',m.rev?'得点が低い':'得点が高い')+'</span>'
}
function refresh(){
 document.documentElement.lang=lang?'ja':'en';
 $('guide').textContent=T('How to use','使い方');
 $('about').textContent=T('About J-BRIC','J-BRICとは');$('browse').textContent=T('Subindices & indicators','分野と個別指標');
 $('search').innerHTML='<span>'+T('Search','検索')+'</span>'+icon('search');
 $('language').textContent=innerWidth<=800?T('EN','JA'):T('ENGLISH','日本語');
 $('mobile').innerHTML=icon('menu');
 $('current').innerHTML='<span><small>'+T('Resilience maps','レジリエンスマップ')+'　/　2020</small>'+nameOf(layer)+'</span><i class="triangle"></i>';
 $('tabs').innerHTML=[0,1,2,3,4].map(i=>'<button class="'+(group(layer)===i?'active':'')+'" data-layer="'+i+'" aria-pressed="'+(group(layer)===i)+'">'+short(i)+'</button>').join('');
 for(const [id,t] of Object.entries({plus:T('Zoom in','拡大'),minus:T('Zoom out','縮小'),fit:T('Reset map','日本全体'),places:T('Toggle map labels','地名の表示切替'),share:T('Share this map','共有'),info:T('About this layer','指標の説明')})){
  $(id).title=t;$(id).setAttribute('aria-label',t);$(id).innerHTML=icon(id)
 }
 $('islands').lastElementChild.innerHTML=T('Okinawa','沖縄')+icon('jump');$('credits').innerHTML=T('Data & sources','データ・出典')+icon('info');
 legend();showDetail();paint()
}
function changeLayer(i){layer=i;filter=preview=0;hideTip();closePanel();refresh();writeURL()}
function closePanel(){activePanel='';$('shade').hidden=$('panel').hidden=true;document.querySelectorAll('[aria-expanded]').forEach(e=>e.setAttribute('aria-expanded','false'))}
function panel(id){
 if(id===activePanel){closePanel();return}
 closePanel();hideTip();activePanel=id;
 const q=$('panel');q.hidden=$('shade').hidden=false;q.scrollTop=0;
 document.querySelectorAll('[data-open="'+id+'"]').forEach(e=>e.setAttribute('aria-expanded','true'));
 let s='',m=layers[layer];
 if(id==='browse'){
  s='<div class="mega"><div class="intro"><p style="word-break:auto-phrase;overflow-wrap:anywhere;text-wrap:balance">'+T('Explore the 29 indicators used to measure disaster resilience in Japan.','日本の災害レジリエンスを構成する29の指標')+'</p><button data-layer="0" class="pill">'+T('Overall resilience','総合レジリエンス')+icon('arrow')+'</button></div>';
  for(let g=1;g<=4;g++){
   s+='<div><h3>'+g+'. '+(g==3?T('Housing & infrastructure','住宅・インフラ'):short(g))+'</h3>';
   [g,...layers.map((_,i)=>i).filter(i=>i>=5&&group(i)==g)].forEach((i,j)=>s+='<button class="item '+(layer===i?'active':'')+'" data-layer="'+i+'"><b>'+g+'.'+j+'</b><span>'+(j?nameOf(i):T('Subindex','分野別総合'))+'</span></button>');
   s+='</div>'
  }s+='</div>'
 }else if(id==='about'){
  s='<div class="about"><div class="intro"><p>'+T('About J-BRIC','J-BRICとは')+'</p><button class="pill" data-open="browse">'+T('Explore the indicators','指標を見る')+icon('arrow')+'</button></div><div><h3>01　'+T('The index','指標の概要')+'</h3><p>'+T('J-BRIC maps the resources communities in Japan can draw on to prepare for and recover from disasters. The 2020 edition covers 1,889 municipalities and wards.','J-BRICは、日本の地域が災害への備えや復旧・復興に活用できる資源を可視化します。2020年版は全国1,889市区町村を対象としています。')+'</p><p>'+T('This research map does not show hazard exposure, current conditions or evacuation routes.','災害の危険度、現在の状況、避難経路を示す地図ではありません。')+'</p></div><div><h3>02　'+T('Reading the map','地図の見方')+'</h3><p>'+T('Choose a layer, then select a place to see its score. Green indicates a higher resilience class and purple a lower one. Gray areas are outside the study.','指標を選び、地域をクリックすると数値を確認できます。緑ほど高く、紫ほど低い階級です。灰色は対象外です。')+'</p><p>'+T('Each subindex averages its normalized indicators. The four subindices are added to form the overall score.','正規化した各指標の平均が分野別得点です。4分野の得点を足すと総合得点になります。')+'</p><button class="pill" data-open="credits">'+T('Methods & sources','方法・出典')+icon('arrow')+'</button></div></div>'
 }else if(id==='guide'){
  const instructions=[
   ['layers',T('Choose a map','地図を選ぶ'),T('Use the tabs to switch between the overall score and four subindices. Open Subindices & indicators to explore all 29 indicators.','上のタブで総合と4分野を切り替えます。「分野と個別指標」から29の指標を選べます。'),'browse',T('Explore indicators','指標を選ぶ')],
   ['search',T('Find a place','地域を探す'),T('Select a municipality on the map or search by name in English or Japanese, prefecture, or five-digit code. Compare its value with the national mean.','地図を押すか、日本語・英語の地名や5桁の市区町村コードで検索します。選んだ地域の数値と全国平均を比較できます。'),'search',T('Search the map','地名を検索')],
   ['info',T('Read the legend','凡例を読む'),T('Green means higher resilience, purple means lower resilience, and gray marks areas outside the study. Select a color to highlight that class. Select it again to clear.','緑はレジリエンスが高い地域、紫は低い地域、灰色は対象外です。凡例の色を押すと該当する地域が強調され、もう一度押すと元に戻ります。'),'info',T('See class breaks','階級の境界を見る')]
  ];
  s='<div class="guide"><h2>'+T('How to use the map','地図の使い方')+'</h2><div class="steps">'+instructions.map(([symbol,title,copy,dest,link])=>
   '<section><h3>'+icon(symbol)+title+'</h3><p>'+copy+'</p><button data-open="'+dest+'">'+link+icon('arrow')+'</button></section>'
  ).join('')+'</div><div class="moves">'+[
   ['move',T('Drag to pan. Scroll, pinch or use + and − to zoom.','ドラッグで移動。スクロール、ピンチ、＋／−で拡大・縮小できます。')],
   ['fit',T('Reset the view to see Japan. Select the Okinawa inset to zoom in.','全国表示に戻します。沖縄の小窓を押すと沖縄周辺を拡大できます。')],
   ['places',T('Show or hide place names.','地名の表示を切り替えます。')],
   ['share',T('Copy a link to this view on the published site.','現在の表示を共有するリンクをコピーします。')]
  ].map(([symbol,label])=>'<div>'+icon(symbol)+'<span>'+label+'</span></div>').join('')+'</div></div>'
 }else if(id==='info'){
  s='<div class="narrow"><span class="label">'+m.id+'　/　2020</span><h2>'+nameOf(layer)+'</h2><p>'+m.desc[lang]+'</p><p>'+T('National mean','全国平均')+' <b>'+val(m.mean)+'</b>　'+T('Median','中央値')+' <b>'+val(m.median)+'</b></p>';
  if(m.rev)s+='<p>'+T('Lower values correspond to a higher resilience class for this indicator.','この指標では原値が小さいほど得点が高くなります。')+'</p>';
  s+='<div class="headrow label" style="display:flex"><span>'+T('Resilience class · value','階級・値')+'</span><span>'+T('Areas','地域数')+'</span></div>';
  const cuts=legendCuts(m);
  for(let i=0;i<5;i++){
   const k=m.rev?5-i:i+1;
   const range=classRange(m,cuts,i);
   s+='<div class="rank">'+dot(k)+cls(k)+'<span style="font:12px var(--font)">'+range+'</span><span>'+num(m.counts[k-1])+'</span></div>'
  }
  s+='<p class="faint">'+T('The map key shows rounded values. Select a color to highlight that class.','地図の目盛りは表示用に丸めています。凡例の色を選ぶと、その階級の地域を強調表示できます。')+'</p><button class="pill" data-open="credits">'+T('Methods & sources','方法・出典')+icon('arrow')+'</button></div>'
 }else if(id==='credits'){
  s='<div class="narrow"><h2>'+T('Methods & sources','方法・出典')+'</h2><p>'+T('J-BRIC · 2020 edition. Scores and class breaks come from the five J-BRIC QGIS projects. The reference population is from 2020. Some indicators use other years, estimates or shared city-level values. The results describe baseline resources and do not guarantee recovery outcomes.','J-BRIC 2020年版。研究用の5つのQGISプロジェクトと元データを使用。基準人口は2020年。一部の指標は別年次、推定値、市単位の共通値を含みます。得点は実際の復旧・復興を保証しません。')+'</p><p>'+T('Overall, social, economic and housing scores use the mean ±0.5 and ±1.5 standard deviations. The community subindex uses the corresponding percentiles (about 6.68, 30.85, 69.15 and 93.32). Individual indicators have their own cutoffs. Each area has equal weight.','総合・社会・経済・住宅は平均±0.5σ・±1.5σ、地域協働はこれに対応する分位点（約6.68、30.85、69.15、93.32パーセンタイル）を使用。個別指標は各指標の区分を適用。1地域を等しく扱います。')+'</p><p>'+T('Seven municipalities in Fukushima were excluded from the analysis following displacement after the nuclear accident.','原発事故後の避難の影響を考慮し福島県内の指定7町村を除外しています。')+'</p><p>'+T('Boundaries adapted and simplified from ','市区町村の境界は、')+'<a href="https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-v2_4.html" rel="noopener" target="_blank">'+T('National Land Numerical Information, Administrative Areas (N03, 2020), Ministry of Land, Infrastructure, Transport and Tourism, Japan','国土交通省の「国土数値情報（行政区域データ、2020年）」')+'</a>'+T('.','を加工・簡略化して作成しました。')+'</p><p class="faint">Ubuntu · Ubuntu Font Licence 1.0<br>Noto Sans JP · SIL Open Font License 1.1</p></div>'
 }else if(id==='search'){
  s='<div class="narrow"><label class="hstack lookup">'+icon('search')+'<input id="query" type="search" autocomplete="off" aria-label="'+T('Search for a municipality','市区町村の検索')+'" placeholder="'+T('Municipality, prefecture or code','市区町村・都道府県・5桁コード')+'"></label><div id="matches"></div></div>'
 }else if(id==='mobile'){
  s=['about','browse','guide','search','credits'].map(a=>'<button class="opt" data-open="'+a+'">'+$(a).textContent+icon('arrow')+'</button>').join('')
 }else if(id==='language')s='<div class="narrow"><button class="opt" data-lang="0">English '+(!lang?'✓':'')+'</button><button class="opt" data-lang="1">日本語 '+(lang?'✓':'')+'</button></div>';
 q.innerHTML=cross+s;
 if(id==='search'){
  const f=$('query');f.oninput=match;f.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&results.length)selectCity(results[Math.max(0,pointer)]);if(results.length&&['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();pointer=Math.max(0,Math.min(results.length-1,pointer+(e.key==='ArrowDown'?1:-1)));showMatches();q.querySelector('.focus')?.scrollIntoView({block:'nearest'})}};
  match();f.focus()
 }
}
function norm(s){return s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f\s,‘’'\-]/g,'').replace(/檮/g,'梼')}
const index=Object.fromEntries(popCodes.map(c=>[c,norm([c,city(c,0),pref(c,0),pref(c,1),city(c,1),city(c,0).split(', ').reverse().join(' '),pref(c,1)+city(c,1),city(c,1).replace('市','')].join('|'))]));
function matchRank(c,q){
 const names=[norm(city(c,0)),norm(city(c,1)),norm(city(c,0).split(', ')[0].replace(/ (Town|City|Village|Ward)$/,''))];
 return names.includes(q)||c===q?4:names.some(n=>n.startsWith(q))?3:index[c].includes('|'+q)?2:1
}
function match(){
 const q=norm($('query').value);pointer=-1;
 results=q?popCodes.filter(c=>index[c].includes(q)).sort((a,b)=>matchRank(b,q)-matchRank(a,q)).slice(0,120):[];showMatches()
}
function showMatches(){
 if(!norm($('query').value)){$('matches').replaceChildren();return}
 $('matches').innerHTML=results.length?results.map((c,i)=>'<button class="opt '+(pointer==i?'focus':'')+'" data-code="'+c+'"><div>'+city(c)+' <span>'+pref(c)+'</span></div><span>'+city(c,1-lang)+' · '+c+'</span></button>').join(''):'<p>'+T('No matches. Try a shorter name or a five-digit code.','該当なし。短い地名か5桁のコードを入力してください。')+'</p>'
}
async function share(){
 writeURL(true);
 if(location.protocol==='file:'){toast(T('Share links become available on GitHub Pages.','リンク共有はGitHub Pages公開後に利用できます。'));return}
 try{await navigator.clipboard.writeText(location.href);toast(T('Link copied','リンクをコピーしました'))}catch{prompt(T('Copy this link','リンクをコピー'),location.href)}
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset;if('close' in d)closePanel();else if(d.open)panel(d.open);else if(d.layer!=null)changeLayer(+d.layer);else if(d.code)selectCity(d.code);else if(d.lang!=null){lang=+d.lang;closePanel();refresh();writeURL()}
});
$('shade').onclick=closePanel;
$('plus').onclick=()=>zoom(1.65);$('minus').onclick=()=>zoom(1/1.65);
function reset(){deselect();filter=preview=0;legend();fly(...home(),true)}
$('fit').onclick=reset;$('share').onclick=share;$('places').onclick=()=>{withNames=!withNames;$('places').classList.toggle('on',!withNames);paint()};
$('home').onclick=()=>{changeLayer(0);reset()};
$('islands').onclick=()=>{
 const mobile=W<=800&&innerHeight>545;
 const width=mobile?W:W-Math.min(W*.38,415);
 const ns=Math.min(width/6.95,(H-(mobile?175:35))/5.45);
 fly(mx(126.5)-(W-width)*.47/ns,my(26.28)-(mobile?60:0)/ns,ns);
};
window.onkeydown=e=>{if(e.key==='Escape'){if(activePanel)closePanel();else if(selected)deselect();else{filter=0;legend();paint()}}if(e.key==='/'&&!activePanel){e.preventDefault();panel('search')}};
window.onresize=()=>{resize();$('language').textContent=innerWidth<=800?T('EN','JA'):T('ENGLISH','日本語')};
function init(){
 const s=new URLSearchParams(location.hash.slice(1));lang=s.get('lang')==='ja'?1:0;layer=Math.max(0,layers.findIndex(m=>m.id===s.get('map')));
 initMap();resize();refresh();draw();$('loading').hidden=true;
 if(s.get('labels')==='off'){withNames=false;$('places').classList.add('on')}
 if(data[s.get('area')])selectCity(s.get('area'));
 else{
  const v=(s.get('view')||'').split(',').map(Number);
  if(v.length===3&&v.every(Number.isFinite)){viewSet=true;setView(v[0],v[1],v[2]*homeScale)}
  if(/^[1-5]$/.test(s.get('class'))){filter=Number(s.get('class'));legend()}
 }
 // Redraw canvas labels after the Japanese and Latin fonts become available.
 document.fonts.addEventListener('loadingdone',paint);
 document.fonts.ready.then(paint)
}
init()
