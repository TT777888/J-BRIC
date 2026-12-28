'use strict';
const $=id=>document.getElementById(id);
let lang=0,layer=0,selected='',filter=0,withNames=true,activePanel='',hot='',preview=0;
const T=(en,ja)=>lang?ja:en, palette=['#d24bdd','#e8c0ea','#f2dd91','#a6ee8c','#098500'];
const prefs='Hokkaido Aomori Iwate Miyagi Akita Yamagata Fukushima Ibaraki Tochigi Gunma Saitama Chiba Tokyo Kanagawa Niigata Toyama Ishikawa Fukui Yamanashi Nagano Gifu Shizuoka Aichi Mie Shiga Kyoto Osaka Hyogo Nara Wakayama Tottori Shimane Okayama Hiroshima Yamaguchi Tokushima Kagawa Ehime Kochi Fukuoka Saga Nagasaki Kumamoto Oita Miyazaki Kagoshima Okinawa'.split(' ');
const jpPrefs='北海道 青森県 岩手県 宮城県 秋田県 山形県 福島県 茨城県 栃木県 群馬県 埼玉県 千葉県 東京都 神奈川県 新潟県 富山県 石川県 福井県 山梨県 長野県 岐阜県 静岡県 愛知県 三重県 滋賀県 京都府 大阪府 兵庫県 奈良県 和歌山県 鳥取県 島根県 岡山県 広島県 山口県 徳島県 香川県 愛媛県 高知県 福岡県 佐賀県 長崎県 熊本県 大分県 宮崎県 鹿児島県 沖縄県'.split(' ');
const pref=(code,l=lang)=>(l?jpPrefs:prefs)[Number(code.slice(0,2))-1];
const city=(code,l=lang)=>data[code][l?'jp':'en'];
const canvas=$('map'),ctx=canvas.getContext('2d'),inset=$('inset');
let W,H,dpr,homeScale,S,X,Y,enabled=true,viewSet=false,drawId=0,anim=0;
const geo=new Map(), outlines=new Path2D(), coast=new Path2D(), cities=[];
const mx=x=>(x-137)*.84,my=y=>38-y;
function initMap(){
 const {translate:t,scale:s}=japan.transform,own=[];
 const arcs=japan.arcs.map(a=>{let x=0,y=0;return a.map(([u,v])=>[mx((x+=u)*s[0]+t[0]),my((y+=v)*s[1]+t[1])])});
 for(const g of japan.objects.municipalities.geometries){
  const code=g.properties.N03_007, path=new Path2D(),ps=g.type=='Polygon'?[g.arcs]:g.arcs;
  let l=Infinity,r=-l,u=l,b=-l,big=-1,focus;
  for(const poly of ps){
   for(const ring of poly){
    let a=Infinity,z=-a,h=a,k=-a,start=true;
    for(const id of ring){
     const ix=id<0?~id:id,arc=arcs[ix];(own[ix]??=[]).push(code.slice(0,2));
     for(let i=0;i<arc.length;i++){
      const [x,y]=arc[id<0?arc.length-1-i:i];
      if(start)path.moveTo(x,y);else path.lineTo(x,y);start=false;
      a=Math.min(a,x);z=Math.max(z,x);h=Math.min(h,y);k=Math.max(k,y);
     }
    }
    path.closePath();l=Math.min(l,a);r=Math.max(r,z);u=Math.min(u,h);b=Math.max(b,k);
    const area=(z-a)*(k-h);
    if(area>big){big=area;focus=[(a+z)/2,(h+k)/2,Math.max(z-a,k-h)]}
   }
  }
  geo.set(code,{code,path,l,r,u,b,focus});
 }
 own.forEach((list,i)=>{if(list.length>1&&list[0]===list[1])return;const p=list.length===1?coast:outlines;arcs[i].forEach(([x,y],n)=>n?p.lineTo(x,y):p.moveTo(x,y))});
 for(const [code,o] of Object.entries(data)){
  if(!geo.has(code))throw Error('Missing region '+code);
  const [x,y]=geo.get(code).focus;cities.push([o.en.replace(/ (Town|City|Village)$/,'').split(',')[0],o.jp,x,y,o.pop,code])
 }
 cities.sort((a,b)=>b[4]-a[4]);
 japan.arcs=null;
}
const major=[
 ['Tokyo','東京',139.76,35.68,1,1],['Osaka','大阪',135.5,34.69,-1,1],['Sapporo','札幌',141.35,43.06,1,1],['Fukuoka','福岡',130.4,33.59,-1,1],['Sendai','仙台',140.87,38.27,1,1],['Hiroshima','広島',132.46,34.39,1,1],['Nagoya','名古屋',136.91,35.18,1,1],['Niigata','新潟',139.04,37.91,-1,1],['Aomori','青森',140.74,40.82,-1,1],['Kagoshima','鹿児島',130.56,31.6,1,1],['Kanazawa','金沢',136.66,36.56,-1,1],['Kochi','高知',133.53,33.56,1,1],['Naha','那覇',127.68,26.21,1,1],['Kushiro','釧路',144.38,42.98,1,1.15],['Asahikawa','旭川',142.36,43.77,1,1.2],['Akita','秋田',140.1,39.72,-1,1.3],['Morioka','盛岡',141.15,39.7,1,1.3],['Nagano','長野',138.18,36.65,1,1.6],['Kyoto','京都',135.77,35.01,-1,1.5],['Kobe','神戸',135.19,34.69,-1,2.6],['Yokohama','横浜',139.64,35.44,1,2],['Takamatsu','高松',134.05,34.34,1,1.65],['Matsue','松江',133.05,35.47,-1,1.35],['Nagasaki','長崎',129.87,32.75,-1,1.5],['Kumamoto','熊本',130.7,32.8,1,1.7],['Shizuoka','静岡',138.38,34.98,1,1.5],['Hakodate','函館',140.73,41.77,1,1.4]];
function base(c,w,h,x,y,s,insetMode=false){
 const left=x-w/(2*s),top=y-h/(2*s),right=x+w/(2*s),bot=y+h/(2*s);
 c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);
 if(!insetMode){
  let step=s<90?5:s<220?2:s<480?1:s<1400?.5:s<3000?.2:.1;
  c.strokeStyle='rgba(128,154,163,.16)';c.lineWidth=.7;c.beginPath();
  for(let a=mx(0)+Math.ceil((left-mx(0))/(.84*step))*.84*step;a<right;a+=.84*step){let p=(a-left)*s;c.moveTo(p,0);c.lineTo(p,h)}
  for(let a=Math.ceil(top/step)*step;a<bot;a+=step){let q=(a-top)*s;c.moveTo(0,q);c.lineTo(w,q)}
  c.stroke();
 }
 c.save();c.translate(-left*s,-top*s);c.scale(s,s);c.lineJoin='round';
 const prominent=preview||filter;
 c.lineWidth=Math.min(1.1,.21+Math.max(0,Math.log2(s/45))*.16)/s;
 for(const [code,o] of geo){
  if(o.r<left||o.b<top||o.l>right||o.u>bot)continue;
  const k=data[code]?.c[layer];
  c.fillStyle=k?prominent&&k!==prominent?'#d4d6d2':palette[k-1]:'#a2a8ad';
  c.fill(o.path,'evenodd');c.strokeStyle='rgba(70,48,71,.46)';c.stroke(o.path)
 }
 c.strokeStyle='rgba(42,31,45,.48)';c.lineWidth=(insetMode?.38:Math.min(1.4,.65+.1*Math.log2(s/40)))/s;c.stroke(outlines);
 c.strokeStyle='#4b465975';c.lineWidth=(insetMode?.28:.47)/s;c.stroke(coast);
 if(!insetMode)for(let id of [selected,hot]){
  if(!id||!geo.has(id))continue;
  const o=geo.get(id);
  c.strokeStyle='white';c.lineWidth=4/s;c.stroke(o.path);
  c.strokeStyle='#291932';c.lineWidth=2/s;c.stroke(o.path);
 }
 c.restore();
}
// Keep the canvas labels in the same typeface as the rest of the map.
const labelFace=getComputedStyle(document.body).fontFamily;
function labelMap(){
 const k=S/homeScale,sm=W<720;
 const coords=(a,b)=>[(a-X)*S+W/2,(b-Y)*S+H/2];
 const occupied=[],top=canvas.getBoundingClientRect().top;
 for(const id of ['controls','islands','legend','detail']){
  const r=$(id).getBoundingClientRect();
  if(r.width)occupied.push([r.left-5,r.top-top-4,r.right+4,r.bottom-top+5]);
 }
 function label(txt,a,b,side,font,majorCity){
  const [x,y]=coords(a,b);if(x<0||y<0||x>W||y>H)return;
  ctx.font=font;const tw=ctx.measureText(txt).width,off=majorCity?6:3;
  const p=side>0?x+off:x-tw-off;
  const rect=[Math.min(x,p)-3,y-10,Math.max(x,p+tw)+3,y+10];
  if(p<2||p+tw>W-2||rect[1]<0||rect[3]>H||occupied.some(r=>rect[0]<r[2]&&rect[2]>r[0]&&rect[1]<r[3]&&rect[3]>r[1]))return;
  occupied.push(rect);
  ctx.textBaseline='middle';ctx.textAlign='left';ctx.lineJoin='round';ctx.strokeStyle='rgba(255,255,255,.94)';ctx.lineWidth=3;
  ctx.strokeText(txt,p,y);ctx.fillStyle='#2b2330';ctx.fillText(txt,p,y);
  if(majorCity){ctx.beginPath();ctx.arc(x,y,2.6,0,2*Math.PI);ctx.lineWidth=1.4;ctx.fill();ctx.stroke()}
 }
 if(!withNames)return;
 if(k<3.5){
  const txts=[['Sea of Japan','日本海',134.3,38.9],['Pacific Ocean','太平洋',143.25,32.65],['Sea of Okhotsk','オホーツク海',147.25,46.4],['East China Sea','東シナ海',125.5,29.8]];
  ctx.font='400 '+(sm?10:13)+'px '+labelFace;ctx.fillStyle='#738e99';ctx.textAlign='center';ctx.textBaseline='middle';
  for(const e of txts){
   let [x,y]=coords(mx(e[2]),my(e[3]));let t=e[lang].toUpperCase().split('').join(lang?'  ':' ');
   if(sm&&k<1.5)t=e[lang];
   const half=ctx.measureText(t).width/2;
   if(occupied.some(r=>x-half<r[2]&&x+half>r[0]&&y-10<r[3]&&y+10>r[1]))continue;
   if(y>20&&y<H-30&&half+12<Math.min(x,W-x))ctx.fillText(t,x,y)
  }
 }
 if(k<15)for(const [en,ja,a,b,side,z] of major){
  if(k+.001<z||sm&&k<1.2&&['Kochi','Kanazawa','Nagoya','Kagoshima'].includes(en))continue;
  const fs=(en=='Tokyo'?16:13)+(sm?-2:0);
  label(lang?ja:en,mx(a),my(b),side,'600 '+fs+'px '+labelFace,true)
 }
 if(k>2.8)for(const [en,ja,x,y,p,code] of cities){
  if(!lang&&k<15&&(en.endsWith(' Ward')||major.some(v=>v[0]==en)))continue;
  if(p<90000&&k<4.5||p<30000&&k<7||p<10000&&k<10)continue;
  label(lang?ja:en,x,y,1,'500 12px '+labelFace,false)
 }
}
function draw(){
 drawId=0;base(ctx,W,H,X,Y,S);
 const el=$('islands');el.hidden=S>homeScale*1.15||!!selected;labelMap();
 if(!el.hidden){
  const w=inset.clientWidth,h=inset.clientHeight;
  inset.width=Math.round(w*dpr);inset.height=Math.round(h*dpr);
  base(inset.getContext('2d'),w,h,mx(126.6),my(25.8),Math.min(w/6.8,h/4.2),true)
 }
 const km=111.195*Math.cos((38-Y)*Math.PI/180)/(.84*S),limit=km*(W<600?65:86);
 const len=[.1,.2,.25,.5,1,2,2.5,5,10,20,25,50,100,200,250,500,1000,2000].filter(q=>q<limit).pop()||.1;
 $('scale').style.width=len/km+'px';$('scale').textContent=len<1?len*1000+' m':len+' km';
}
function paint(){if(!drawId)drawId=requestAnimationFrame(draw)}
function home(){
 const mobile=W<=800&&innerHeight>545;
 const dx=mobile?-homeScale*.42:-Math.max(0,9.2*homeScale+80-W/2);
 const drop=mobile?(W>=620?40:62):-6;
 return [mx(137.55)-dx/homeScale,my(38.07)-drop/homeScale,homeScale]
}
function resize(){
 W=canvas.clientWidth;H=canvas.clientHeight;dpr=Math.min(2,window.devicePixelRatio||1);
 canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);
 cancelAnimationFrame(anim);
 const mobile=W<=800&&innerHeight>545;
 const old=homeScale;homeScale=Math.max(5,Math.min((W-(mobile?18:158))/16.6,(H-(mobile?(W>=620?154:188):38))/15.6));
 if(viewSet&&selected&&old){center(selected);return}
 if(!viewSet||!old)[X,Y,S]=home();else S=Math.max(S*homeScale/old,homeScale*.59);
 paint()
}
function setView(x,y,s){
 S=Math.min(homeScale*170,Math.max(homeScale*.59,s));
 X=Math.min(mx(154),Math.max(mx(122),x));Y=Math.max(my(46),Math.min(my(20),y));paint()
}
function fly(x,y,s,reset=false){
 cancelAnimationFrame(anim);hot='';$('tip').hidden=true;viewSet=!reset;
 const a=X,b=Y,c=S,t0=performance.now();
 function frame(t){
  const pct=matchMedia('(prefers-reduced-motion:reduce)').matches?1:Math.min(1,(t-t0)/360),q=1-(1-pct)**3;
  setView(a+q*(x-a),b+q*(y-b),c*(s/c)**q);if(pct<1)anim=requestAnimationFrame(frame)
 }
 anim=requestAnimationFrame(frame)
}
function zoom(f,x=W/2,y=H/2,instant=false){
 const ns=Math.min(homeScale*170,Math.max(homeScale*.59,S*f));
 const a=X+(x-W/2)*(1/S-1/ns),b=Y+(y-H/2)*(1/S-1/ns);
 if(instant){cancelAnimationFrame(anim);viewSet=true;setView(a,b,ns)}else fly(a,b,ns)
}
function center(code){
 const [x,y,w]=geo.get(code).focus,mobile=W<=800&&innerHeight>545;
 const ns=Math.min(homeScale*95,Math.max(3.6*homeScale,Math.min(W*(mobile?.55:.32),H*(mobile?.26:.48))/w));
 fly(x-(mobile?0:165)/ns,y+(mobile?H*.206:0)/ns,ns)
}
const test=document.createElement('canvas').getContext('2d');
function hit(x,y){
 const a=X+(x-W/2)/S,b=Y+(y-H/2)/S;
 for(const [code,o] of geo)if(o.l<=a&&a<=o.r&&o.u<=b&&b<=o.b&&test.isPointInPath(o.path,a,b,'evenodd'))return code;
 return ''
}
const points=new Map();let start=null,moved=false;
function local(e){const r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
const dist=([a,b])=>Math.hypot(a[0]-b[0],a[1]-b[1]);
canvas.addEventListener('pointerdown',e=>{
 cancelAnimationFrame(anim);canvas.setPointerCapture(e.pointerId);
 start=local(e);points.set(e.pointerId,start);moved=points.size>1;canvas.style.cursor='grabbing';hideTip()
});
canvas.addEventListener('pointermove',e=>{
 const [x,y]=local(e);
 if(!points.has(e.pointerId)){if(e.pointerType!=='touch')hover(hit(x,y),x,y);return}
 const last=points.get(e.pointerId),before=[...points.values()];points.set(e.pointerId,[x,y]);
 if(!moved&&dist([start,[x,y]])<4)return;
 moved=true;viewSet=true;
 if(points.size===2){
  const after=[...points.values()];let w=dist(before);if(w>0)zoom(dist(after)/w,(after[0][0]+after[1][0])/2,(after[0][1]+after[1][1])/2,true)
 }
 setView(X-(x-last[0])/S/points.size,Y-(y-last[1])/S/points.size,S)
});
canvas.onpointerleave=()=>hideTip();
canvas.onpointercancel=e=>{points.delete(e.pointerId);moved=true};
canvas.onpointerup=e=>{
 points.delete(e.pointerId);canvas.style.cursor='grab';
 if(!moved&&points.size===0){const code=hit(...local(e));if(code&&data[code])selectCity(code);else{deselect();if(code)toast(T('Outside the study area','分析対象外'))}}
};
canvas.addEventListener('wheel',e=>{e.preventDefault();hideTip();zoom(Math.exp(-Math.max(-240,Math.min(240,e.deltaY*(e.deltaMode?17:1)))*.0025),...local(e),true)},{passive:false});
canvas.addEventListener('keydown',e=>{
 const move={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
 if(move){e.preventDefault();viewSet=true;setView(X+move[0]*75/S,Y+move[1]*75/S,S)}
 if(['+','='].includes(e.key))zoom(1.5);if(e.key==='-')zoom(1/1.5)
});
