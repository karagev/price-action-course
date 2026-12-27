/* CourseLab: responsive, dependency-free, inline experiments for price-action lessons. */
(()=>{
"use strict";
const E=x=>String(x??'').replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]));
const N=x=>Number.isFinite(x)?Number(x.toFixed(2)).toString():'—';
const pct=x=>Number.isFinite(x)?(x*100).toFixed(1)+'%':'—';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const minmax=(v)=>[Math.min(...v),Math.max(...v)];
const barsFromPath=pts=>[pts[0],Math.max(...pts),Math.min(...pts),pts.at(-1)];
const isBar=b=>Array.isArray(b)&&b.length===4;
const stat=(name,value,detail='')=>'<div class="lab-stat"><span>'+E(name)+'</span><strong>'+E(value)+'</strong>'+(detail?'<small>'+E(detail)+'</small>':'')+'</div>';
const svg=(label,body,h=255)=>'<svg class="lab-svg" viewBox="0 0 440 '+h+'" role="img" aria-label="'+E(label)+'" xmlns="http://www.w3.org/2000/svg">'+body+'</svg>';
function scale(values,levels=[],fixed=null,height=255){
 const v=values.concat(levels.flatMap(l=>Array.isArray(l)?l.slice(0,2):[l.price??l]));
 let [low,high]=fixed||minmax(v.length?v:[0,1]);
 if(high===low){high+=1;low-=1}
 const margin=(high-low)*.12;
 if(!fixed){low-=margin;high+=margin}
 const top=24,bottom=height-33;
 const y=p=>bottom-(p-low)/(high-low)*(bottom-top);
 let grid='';
 const raw=(high-low)/4, base=10**Math.floor(Math.log10(raw)),interval=[1,2,2.5,5,10].map(x=>x*base).find(x=>x>=raw*.78)||base*10;
 const tickStart=Math.ceil((low-interval*1e-8)/interval)*interval;
 for(let p=tickStart;p<=high+interval*1e-8;p+=interval){
  const py=y(p);
  grid+='<line x1="52" y1="'+py+'" x2="422" y2="'+py+'" class="lab-grid"/><text x="45" y="'+(py+4)+'" text-anchor="end" class="lab-axis">'+E(N(p))+'</text>';
 }
 return {y,grid,low,high,top,bottom};
}
function bands(levels,y){
 return (levels||[]).map(l=>{
  if(Array.isArray(l)){
   const a=y(l[1]),b=y(l[0]);return '<rect x="52" y="'+Math.min(a,b)+'" width="370" height="'+Math.max(1,Math.abs(b-a))+'" class="lab-zone"/><line x1="52" x2="422" y1="'+a+'" y2="'+a+'" class="lab-reference"/><line x1="52" x2="422" y1="'+b+'" y2="'+b+'" class="lab-reference"/><text x="419" y="'+Math.max(12,Math.min(a,b)-5)+'" text-anchor="end" class="lab-level-label">'+E(l[2]||N(l[0])+'–'+N(l[1]))+'</text>'
  }
  const p=l.price??l,py=y(p);return '<line x1="52" x2="422" y1="'+py+'" y2="'+py+'" class="lab-reference"/>'+(l.hideLabel?'':'<text x="419" y="'+(py-5)+'" text-anchor="end" class="lab-level-label">'+E(l.label||N(p))+'</text>')
 }).join('');
}
function candleSvg(bars,opt={}){
 const shown=bars.slice(0,opt.count??bars.length);
 const levels=opt.levels||[];
 const values=(opt.scaleBars||shown).flat().concat((opt.lines||[]).flatMap(l=>[l.p1,l.p2]),(opt.rangeBoxes||[]).flatMap(r=>[r.low,r.high]),(opt.overlays||[]).flatMap(o=>o.values));
 const {y,grid}=scale(values,levels,opt.fixed,255);
 let g=grid+bands(levels,y);
 const n=Math.max(shown.length,opt.slots||0,1),step=360/n,w=Math.min(opt.showPrices&&n===1?63:26,step*.58),x=i=>58+(i+.5)*step;
 for(const r of (opt.rangeBoxes||[])){
  const left=x(r.from-1)-step*.45,right=x(Math.min(r.to||shown.length,shown.length)-1)+step*.45,top=y(r.high),bottom=y(r.low);
  if(right>left)g+='<rect class="lab-zone" x="'+left+'" y="'+top+'" width="'+(right-left)+'" height="'+Math.max(1,bottom-top)+'"/><path d="M '+left+' '+top+' H '+right+' M '+left+' '+bottom+' H '+right+'" class="lab-reference"/><text x="'+clamp((left+right)/2,78,392)+'" y="'+Math.max(12,top-5)+'" text-anchor="middle" class="lab-level-label">'+E(r.label)+'</text>';
 }
 for(const [i,b] of shown.entries()){
  const [o,h,l,c]=b,px=x(i),color=c>o?'lab-bull':c<o?'lab-bear':'lab-neutral';
  const highlight=opt.selected===i?' lab-selected':'';
  g+='<g class="'+color+highlight+'"><line x1="'+px+'" x2="'+px+'" y1="'+y(h)+'" y2="'+y(l)+'" class="lab-wick"/><rect x="'+(px-w/2)+'" y="'+Math.min(y(o),y(c))+'" width="'+w+'" height="'+Math.max(2,Math.abs(y(o)-y(c)))+'" rx="1" class="lab-body"/></g>';
  if(!(opt.showPrices&&n===1)&&(n<(opt.compactLabels?10:14)||(i%2===0&&i<shown.length-2)||i===shown.length-1))g+='<text x="'+px+'" y="244" class="lab-axis" text-anchor="middle">'+(opt.labels?.[i]||String(i+1))+'</text>';
  if(opt.selected===i)g+='<circle cx="'+px+'" cy="'+y(opt.selectedKind==='low'?l:h)+'" r="6" class="lab-point selected"/>';
  if(opt.showPrices&&shown.length===1){
   let labels=[['H',h,px+w/2+15,'start'],['L',l,px+w/2+15,'start'],['O',o,px-w/2-14,'end'],['C',c,px-w/2-14,'end']];
   const sides={'start':[],end:[]};labels.forEach(a=>sides[a[3]].push(a));
   for(const list of Object.values(sides)){
    list.sort((a,b)=>y(a[1])-y(b[1]));
    let last=-100;for(const [tag,p,tx,anchor] of list){let py=Math.max(y(p),last+16);last=py;
     g+='<path d="M '+(anchor==='start'?px+w/2:px-w/2)+' '+y(p)+' L '+tx+' '+py+'" class="lab-leader"/><text x="'+tx+'" y="'+(py+4)+'" text-anchor="'+anchor+'" class="lab-price-label">'+tag+': '+E(N(p))+'</text>'
    }
   }
   const loY=y(l),hiY=y(h),mid=(loY+hiY)/2;
   if(h>l)g+='<path d="M 401 '+hiY+' h 7 V '+loY+' h -7" class="lab-range-bracket"/><text x="395" y="'+(mid+4)+'" text-anchor="end" class="lab-price-label">R='+N(h-l)+'</text>';
  }
 }
 for(const o of opt.overlays||[]){
  g+='<polyline fill="none" class="'+(o.cls||'lab-geometry-secondary')+'" points="'+o.values.map((v,i)=>x(i)+','+y(v)).join(' ')+'"/>';
 }
 for(const l of opt.lines||[]){
  g+='<line x1="'+x(l.i1)+'" y1="'+y(l.p1)+'" x2="'+x(l.i2)+'" y2="'+y(l.p2)+'" class="'+(l.secondary?'lab-geometry-secondary':'lab-geometry-line')+'"/>';
 }
 if(opt.gapMark){
  const a=opt.gapMark,px=x(shown.length-1),gx=px+w/2+4,py=y(a.ema),ey=y(a.extreme);
  g+='<circle cx="'+px+'" cy="'+py+'" r="3.8" class="lab-ema-point"/>';
  if(Math.abs(py-ey)>0.1)g+='<path d="M '+(gx-3)+' '+py+' h 6 M '+gx+' '+py+' V '+ey+' M '+(gx-3)+' '+ey+' h 6" class="lab-geometry-secondary"/>';
 }
 for(const a of opt.marks||[]){
  if(a.index>=shown.length)continue;
  const px=x(a.index),py=y(a.price);
  g+='<circle cx="'+px+'" cy="'+py+'" r="4" class="lab-point"/><text x="'+clamp(px,78,392)+'" y="'+Math.max(12,py-10)+'" class="lab-level-label" text-anchor="middle">'+E(a.label)+'</text>';
 }
 return svg(opt.label||'K线图',g);
}
function pathSvg(path,opt={}){
 const values=opt.domain||path;const levels=opt.levels||[];
 const {y,grid}=scale(values,levels,opt.fixed);
 const n=Math.max(path.length,opt.slots||0,2),x=i=>58+i*360/(n-1);
 let g=grid+bands(levels,y);
 if(path.length){
  g+='<polyline fill="none" class="lab-path" points="'+path.map((p,i)=>x(i)+','+y(p)).join(' ')+'"/>';
  for(const [i,p] of path.entries()){
   g+='<circle cx="'+x(i)+'" cy="'+y(p)+'" r="'+(i===path.length-1?5:3.3)+'" class="lab-point"/>';
   const mark=(opt.marks||[]).find(m=>m.index===i);
   if(mark||path.length<=8||i===0||i===path.length-1)g+='<text x="'+clamp(x(i),72,400)+'" y="'+clamp(y(p)+(mark?.below?19:-9),12,225)+'" text-anchor="middle" class="lab-price-label">'+(mark?E(mark.label)+' '+N(p):N(p))+'</text>';
   if(n<=13||i%2===0)g+='<text x="'+x(i)+'" y="244" text-anchor="middle" class="lab-axis">'+(i+1)+'</text>';
  }
 }
 return svg(opt.label||'价格路径',g);
}
const slider=(key,label,min,max,value,step=1)=>'<label class="lab-slider"><span><span>'+E(label)+'</span><output data-out="'+E(key)+'">'+E(N(value))+'</output></span><input type="range" data-input="'+E(key)+'" aria-label="'+E(label)+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"></label>';
const choices=(items,key,selected=0)=>'<div class="lab-choices" role="group" aria-label="切换观察条件">'+items.map((x,i)=>'<button type="button" class="lab-choice'+(i===selected?' active':'')+'" aria-pressed="'+(i===selected)+'" data-choice="'+E(key)+'" data-num="'+i+'">'+E(x)+'</button>').join('')+'</div>';
function highlights(root,key,num){
 root.querySelectorAll('[data-choice="'+key+'"]').forEach(b=>{let a=+b.dataset.num===num;b.classList.toggle('active',a);b.setAttribute('aria-pressed',String(a))});
}
function textAt(root,s,v){const n=root.querySelector(s);if(n)n.textContent=v;}
function htmlAt(root,s,v){const n=root.querySelector(s);if(n)n.innerHTML=v;}
const bodyStats=([o,h,l,c])=>{const r=h-l,b=Math.abs(c-o);return stat('振幅 Range',N(r),'H − L')+stat('实体长度',N(b),'|C − O|')+stat('实体占比',pct(r?b/r:NaN),'实体 ÷ 振幅')+stat('收盘位置',pct(r?(c-l)/r:NaN),'(C − L) ÷ 振幅')+stat('上影线',N(h-Math.max(o,c)))+stat('下影线',N(Math.min(o,c)-l))};
function candle(root,lab){
 const initial=(lab.bar||[100,103,99,102]).slice(),presets=lab.presets||[];
 const all=[...initial,...presets.flatMap(p=>p.bar),...(lab.bounds||[])];
 const [vmin,vmax]=minmax(all);const span=Math.max(vmax-vmin,1);
 const st=lab.step||((span>8)?1:(span>2?.25:.05));
 const lo=lab.bounds?.[0]??+(vmin-span*.3).toFixed(2),hi=lab.bounds?.[1]??+(vmax+span*.3).toFixed(2);
 let bar=initial.slice(),selected=-1;
 const keys=['o','h','l','c'],names=['开盘价 O','最高价 H','最低价 L','收盘价 C'];
 root.innerHTML=(presets.length?choices(presets.map(p=>p.label),'preset',-1):'')+'<div data-plot></div><div class="lab-sliders">'+keys.map((k,i)=>slider(k,names[i],lo,hi,bar[i],st)).join('')+'</div><div class="lab-stats" data-stats></div><p class="lab-result" data-result aria-live="polite"></p><button type="button" class="lab-reset" data-reset>恢复初始值</button>';
 function display(){
  const [o,h,l,c]=bar;
  for(let i=0;i<4;i++){
   const input=root.querySelector('[data-input="'+keys[i]+'"]');
   input.min=i===1?Math.max(o,c,l):i===0||i===3?l:lo;
   input.max=i===2?Math.min(o,c,h):i===0||i===3?h:hi;
   input.value=bar[i];
   textAt(root,'[data-out="'+keys[i]+'"]',N(bar[i]));
  }
  htmlAt(root,'[data-plot]',candleSvg([bar],{fixed:[lo-(hi-lo)*.08,hi+(hi-lo)*.08],showPrices:true}));
  htmlAt(root,'[data-stats]',bodyStats(bar));
  let message=c>o?'收盘高于开盘：阳线。':c<o?'收盘低于开盘：阴线。':'开收相等：实体长度为零。';
  if(h===l)message+='振幅为零，两个比例没有定义。';
  if(selected>=0&&presets[selected].note)message+=' '+presets[selected].note;
  textAt(root,'[data-result]',message);
 }
 root.addEventListener('input',e=>{const i=keys.indexOf(e.target.dataset.input);if(i<0)return;bar[i]=+e.target.value;selected=-1;highlights(root,'preset',-1);display()});
 root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.choice==='preset'){selected=+b.dataset.num;bar=presets[selected].bar.slice();highlights(root,'preset',selected);display()}else if(b.hasAttribute('data-reset')){bar=initial.slice();selected=-1;highlights(root,'preset',-1);display()}});
 display();
}
function ohlcPath(root,lab){
 const cases=lab.cases||[{label:'路径',points:[100,103,99,102]}];let index=0,n=lab.start??cases[0].points.length;
 const domain=cases.flatMap(c=>c.points);
 root.innerHTML=(cases.length>1?choices(cases.map(c=>c.label),'path'):'')+'<div class="lab-dual"><div><h4>价格经过的路径</h4><div data-path></div></div><div><h4>当前四价汇总</h4><div data-candle></div></div></div>'+slider('count','已观察价格点',1,cases[0].points.length,n)+'<div class="lab-step-buttons"><button type="button" class="lab-choice" data-prev>上一步</button><button type="button" class="lab-choice" data-next>下一步</button><button type="button" class="lab-reset" data-restart>从开盘开始</button></div><div class="lab-stats" data-stats></div><p class="lab-result" data-result aria-live="polite"></p>';
 function display(){
  const c=cases[index],p=c.points.slice(0,n),b=barsFromPath(p);const [mn,mx]=minmax(domain);const margin=Math.max((mx-mn)*.15,.5);
  htmlAt(root,'[data-path]',pathSvg(p,{domain,slots:c.points.length}));
  htmlAt(root,'[data-candle]',candleSvg([b],{fixed:[mn-margin,mx+margin],showPrices:true}));
  const inp=root.querySelector('[data-input="count"]');inp.max=c.points.length;inp.value=n;textAt(root,'[data-out="count"]',n+' / '+c.points.length);
  htmlAt(root,'[data-stats]',stat('O',N(b[0]))+stat('H',N(b[1]))+stat('L',N(b[2]))+stat('C',N(b[3]))+stat('振幅',N(b[1]-b[2]),'H − L'));
  textAt(root,'[data-result]',n===c.points.length?(c.note||'已到收盘，四价确定。'):'当前价格暂作 C；H 与 L 随新极值更新，O 不变。');
  root.querySelector('[data-prev]').disabled=n<=1;root.querySelector('[data-next]').disabled=n>=c.points.length;
 }
 root.addEventListener('input',e=>{if(e.target.dataset.input==='count'){n=+e.target.value;display()}});
 root.addEventListener('click',e=>{let b=e.target.closest('button');if(!b)return;if(b.dataset.choice==='path'){index=+b.dataset.num;n=cases[index].points.length;highlights(root,'path',index)}else if(b.hasAttribute('data-prev'))n=Math.max(1,n-1);else if(b.hasAttribute('data-next'))n=Math.min(cases[index].points.length,n+1);else if(b.hasAttribute('data-restart'))n=1;else return;display()});
 display();
}
function aggregate(root,lab){
 const bars=lab.bars;let n=Math.min(lab.start||bars.length,bars.length);
 root.innerHTML='<div class="lab-dual"><div><h4>连续小周期</h4><div data-left></div></div><div><h4>合并后的大周期</h4><div data-right></div></div></div>'+slider('count','参与聚合的K线数量',1,bars.length,n)+'<div class="lab-stats" data-stats></div><p class="lab-result" data-result></p>';
 function display(){const group=bars.slice(0,n),o=group[0][0],h=Math.max(...group.map(b=>b[1])),l=Math.min(...group.map(b=>b[2])),c=group.at(-1)[3];const b=[o,h,l,c];const [mn,mx]=minmax(bars.flat());const margin=Math.max((mx-mn)*.12,.5);let fixed=[mn-margin,mx+margin];
  htmlAt(root,'[data-left]',candleSvg(group,{fixed,slots:bars.length,labels:group.map((_,i)=>String((i+1)*5)+'分')}));
  htmlAt(root,'[data-right]',candleSvg([b],{fixed,showPrices:true}));
  htmlAt(root,'[data-stats]',stat('首根开盘 O',N(o))+stat('最高 H',N(h))+stat('最低 L',N(l))+stat('末根收盘 C',N(c))+stat('聚合振幅',N(h-l),'H − L'));
  textAt(root,'[data-out="count"]',n+' 根');textAt(root,'[data-result]',n+' 根 5 分钟K线 → '+n*5+' 分钟K线。不是平均四个价格。');
 }
 root.addEventListener('input',e=>{if(e.target.dataset.input==='count'){n=+e.target.value;display()}});display();
}
function book(root,lab){
 const scenarios=lab.books||[{label:'报价档位',asks:lab.asks,bids:lab.bids||[]}];let ix=0,side='buy',q=lab.quantity||150;
 const m=lab.max||Math.max(...scenarios.map(b=>b.asks.reduce((a,x)=>a+x[1],0)));
 root.innerHTML=(scenarios.length>1?choices(scenarios.map(b=>b.label),'book'):'')+(scenarios.some(b=>b.bids?.length)?choices(['主动买入','主动卖出'],'side'):'')+slider('qty','可立即成交的订单数量（股）',0,m,q,lab.step||10)+'<div data-book></div><div class="lab-stats" data-stats></div><p class="lab-result" data-result aria-live="polite"></p>';
 function display(){
  const b=scenarios[ix],levels=side==='buy'?b.asks:[...(b.bids||[])];if(!levels.length){side='buy';return display()}
  let remain=q,total=0,cost=0,last=NaN;const max=Math.max(1,...levels.map(x=>x[1]));
  let rows=levels.map(([p,size])=>{let fill=Math.min(remain,size);remain-=fill;total+=fill;cost+=p*fill;if(fill)last=p;
   return '<tr><td>'+p.toFixed(2)+'</td><td>'+size+'</td><td>'+fill+'</td><td><div class="lab-book-track"><i style="width:'+100*fill/max+'%"></i><b style="width:'+100*(size-fill)/max+'%"></b></div>'+ (size-fill)+'</td></tr>'
  }).join('');
  htmlAt(root,'[data-book]','<table class="lab-book"><thead><tr><th>价格</th><th>原数量</th><th>成交</th><th>剩余</th></tr></thead><tbody>'+rows+'</tbody></table>');
  htmlAt(root,'[data-stats]',stat('已成交数量',N(total)+' 股')+stat('最后成交价',Number.isFinite(last)?last.toFixed(2):'—')+stat('平均成交价',total?(cost/total).toFixed(3):'—')+stat('未成交',N(remain)+' 股')+(b.bids?.length&&b.asks?.length?stat('初始买卖价差',(b.asks[0][0]-b.bids[0][0]).toFixed(2))+stat('初始中间价',((b.asks[0][0]+b.bids[0][0])/2).toFixed(2)):''));textAt(root,'[data-out="qty"]',q+' 股');
  textAt(root,'[data-result]',remain?'可见档位已耗尽；剩余数量暂未匹配。':'成交数量逐档匹配。每一股买入都有对应的一股卖出；价格变化取决于哪些档位被消耗。');
 }
 root.addEventListener('input',e=>{if(e.target.dataset.input==='qty'){q=+e.target.value;display()}});
 root.addEventListener('click',e=>{const b=e.target.closest('button[data-choice]');if(!b)return;const i=+b.dataset.num;if(b.dataset.choice==='book'){ix=i;highlights(root,'book',i);if(!scenarios[i].bids?.length){side='buy';highlights(root,'side',0)}}else if(b.dataset.choice==='side'){side=i?'sell':'buy';highlights(root,'side',i)}display()});
 display();
}
function pair(root,lab){
 const a=lab.first||[100,105,97,103],initial=lab.second||[101,104,99,102],presets=lab.presets||[];let b=initial.slice(),ix=-1;
 const all=[...a,...b,...presets.flatMap(p=>p.bar)];const vmin=Math.min(...all)-2,vmax=Math.max(...all)+2,step=lab.step||.5;
 root.innerHTML=(presets.length?choices(presets.map(p=>p.label),'pair',-1):'')+'<div data-plot></div><div class="lab-sliders">'+['开盘 O','最高 H','最低 L','收盘 C'].map((name,i)=>slider('p'+i,'第二根 · '+name,vmin,vmax,b[i],step)).join('')+'</div><div class="lab-stats" data-stats></div><p class="lab-result" data-result></p>';
 function display(){const [o,h,l,c]=b;const inputs=[...root.querySelectorAll('input')];inputs.forEach((input,i)=>{input.min=i===1?Math.max(o,c,l):i===0||i===3?l:vmin;input.max=i===2?Math.min(o,c,h):i===0||i===3?h:vmax;input.value=b[i];textAt(root,'[data-out="p'+i+'"]',N(b[i]))});
  htmlAt(root,'[data-plot]',candleSvg([a,b],{fixed:[vmin-1,vmax+1],levels:[[a[2],a[1],'第一根振幅']],labels:['第一根','第二根']}));
  const overlap=Math.max(0,Math.min(a[1],h)-Math.max(a[2],l)),relation=h<a[1]&&l>a[2]?'严格内包线':h>a[1]&&l<a[2]?'严格外包线':h===a[1]||l===a[2]?'边界相等：非严格包含关系':'无严格内包或外包';
  htmlAt(root,'[data-stats]',stat('共同振幅交集',N(overlap),'max(0, min(H) − max(L))')+stat('第2根振幅',N(h-l))+stat('收盘位移',N(c-a[3]))+stat('形态判定',relation));
  textAt(root,'[data-result]',relation+'。'+(ix>=0?presets[ix].note||'':'形态先按高低点判定，再结合净方向及市场背景。'));
 }
 root.addEventListener('input',e=>{const k=e.target.dataset.input;if(!k||!k.startsWith('p'))return;b[+k.slice(1)]=+e.target.value;ix=-1;highlights(root,'pair',-1);display()});
 root.addEventListener('click',e=>{const btn=e.target.closest('[data-choice="pair"]');if(!btn)return;ix=+btn.dataset.num;b=presets[ix].bar.slice();highlights(root,'pair',ix);display()}); display();
}
function cases(root,lab){
 const cases=lab.cases;let ix=0,answered=-1,shown=false,count=lab.start||0;
 const all=cases.flatMap(c=>c.bars?c.bars.flat():c.points);
 const levels=lab.levels||[];const allLevels=levels.concat(...cases.map(c=>c.levels||[]));
 const fixed=lab.sameScale===false?null:minmax(all.concat(allLevels.flatMap(l=>Array.isArray(l)?l.slice(0,2):[l.price??l])));
 let domain=fixed?[fixed[0]-Math.max((fixed[1]-fixed[0])*.13,.3),fixed[1]+Math.max((fixed[1]-fixed[0])*.13,.3)]:null;
 root.innerHTML=(cases.length>1?choices(cases.map(c=>c.label),'case'):'')+'<div data-plot></div><div data-controls></div><div class="lab-stats" data-stats></div><div data-question></div><div class="lab-result" data-result aria-live="polite"></div>';
 function display(rebuild=false){
  const c=cases[ix],arr=c.bars||c.points,total=arr.length;let n=count?Math.min(count,total):total;const selected=arr.slice(0,n);
  htmlAt(root,'[data-plot]',c.bars?candleSvg(selected,{fixed:n===total?domain:null,levels:c.levels||levels,slots:n,marks:c.marks||[],labels:c.labels}):pathSvg(selected,{fixed:n===total?domain:null,domain:n===total?arr:selected,levels:c.levels||levels,slots:n,marks:c.marks||[]}));
  if(rebuild)htmlAt(root,'[data-controls]',total>2?slider('count',c.bars?'已显示K线':'已显示价格点',1,total,n):'');
  textAt(root,'[data-out="count"]',n+' / '+total);
  const pts=c.bars?selected.map(b=>b[3]):selected;const pathLen=pts.slice(1).reduce((s,p,i)=>s+Math.abs(p-pts[i]),0);const net=pts.at(-1)-pts[0];
  if(c.bars&&selected.length===1)htmlAt(root,'[data-stats]',bodyStats(selected[0]));
  else htmlAt(root,'[data-stats]',stat(c.bars?'首末收盘净位移':'净位移',N(net))+stat('显示点累计变动',N(pathLen),c.bars?'仅按各根收盘价':'按给出的价格点')+(pts.length>1?stat('平均每步净位移',N(net/(pts.length-1)),'净位移 ÷ 相邻变化次数')+stat('位移效率',pct(pathLen?Math.abs(net)/pathLen:NaN),'|净位移| ÷ 累计变动'):''));
  const q=c.question||lab.question;
  if(rebuild){
   htmlAt(root,'[data-question]',q?'<p class="lab-question">'+E(q.prompt)+'</p>'+choices(q.options,'answer',answered)+'<button class="lab-reset" data-explain type="button">查看解析</button>':'<button type="button" class="lab-reset" data-explain>查看图解判断</button>');
  }
  const ready=n>=(c.questionAt||total);
  root.querySelectorAll('[data-choice="answer"],[data-explain]').forEach(btn=>{btn.disabled=!ready});
  const result=root.querySelector('[data-result]');
  if(answered>=0&&q&&ready){result.textContent=(answered===q.answer?'判断正确。':'再观察一次。')+' '+(q.explanation||c.note||'');result.classList.toggle('wrong',answered!==q.answer);}
  else{result.classList.remove('wrong');result.textContent=shown&&ready?(c.note||q?.explanation||'观察当前图中事实。'):(n<total?'当前只显示前 '+n+' 个观察点，尝试判断后再揭示。':'先观察图形，比较不同选项，再查看解析。');}
 }
 root.addEventListener('input',e=>{if(e.target.dataset.input==='count'){count=+e.target.value;shown=false;answered=-1;highlights(root,'answer',-1);display()}});
 root.addEventListener('click',e=>{let b=e.target.closest('button');if(!b)return;
  if(b.dataset.choice==='case'){ix=+b.dataset.num;count=lab.start||0;shown=false;answered=-1;highlights(root,'case',ix);display(true)}
  else if(b.dataset.choice==='answer'){answered=+b.dataset.num;highlights(root,'answer',answered);display()}
  else if(b.hasAttribute('data-explain')){shown=true;display()}
 });
 display(true);
}
function replay(root,lab){
 const sc=lab.scenario,steps=sc.steps,bars=sc.bars;let idx=0,visible=steps[0].upto,show=false;
 root.innerHTML='<div data-plot></div>'+slider('reveal','逐根揭示K线',1,bars.length,visible)+'<div class="lab-step-buttons"><button class="lab-choice" type="button" data-prev>上一个阶段</button><button class="lab-choice" type="button" data-next>下一阶段</button><label class="lab-toggle"><input type="checkbox" data-marks> 显示标注</label></div><p class="lab-result" data-result aria-live="polite"></p>';
 function display(){
  const at=steps.findIndex(s=>s.upto===visible);
  let marks=show?(sc.marks||[]).filter(m=>m.index<visible):[];
  htmlAt(root,'[data-plot]',candleSvg(bars,{count:visible,slots:visible,scaleBars:bars.slice(0,visible),marks}));
  root.querySelector('[data-input="reveal"]').value=visible;textAt(root,'[data-out="reveal"]',visible+' / '+bars.length);
  textAt(root,'[data-result]',at>=0?steps[at].note:'当前只使用前 '+visible+' 根已形成的K线。思考下一阶段会加强还是削弱当前解释。');
  root.querySelector('[data-prev]').disabled=visible<=steps[0].upto;root.querySelector('[data-next]').disabled=visible>=steps.at(-1).upto;
 }
 root.addEventListener('input',e=>{if(e.target.dataset.input==='reveal'){visible=+e.target.value;display()}});
 root.addEventListener('change',e=>{if(e.target.hasAttribute('data-marks')){show=e.target.checked;display()}});
 root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-prev'))visible=[...steps].reverse().find(s=>s.upto<visible)?.upto||steps[0].upto;else if(b.hasAttribute('data-next'))visible=steps.find(s=>s.upto>visible)?.upto||steps.at(-1).upto;else return;display()});display();
}
function pivot(root,lab){
 const bars=lab.bars,windowSize=lab.window||2;let count=lab.start||Math.min(5,bars.length),kind=lab.kind||'high',selected=Math.max(0,(lab.pick||3)-1);
 root.innerHTML='<div data-plot></div>'+slider('count','已完成K线根数',1,bars.length,count)+choices(['找波段高点','找波段低点'],'kind',kind==='high'?0:1)+'<label class="lab-slider"><span>检查第几根K线 <output data-out="pick"></output></span><input type="range" data-input="pick" aria-label="选择要检查的K线" min="1" max="'+bars.length+'" value="'+(selected+1)+'" step="1"></label><div class="lab-stats" data-stats></div><p class="lab-result" data-result aria-live="polite"></p>';
 function display(){
  selected=clamp(selected,0,count-1);let inp=root.querySelector('[data-input="pick"]');inp.max=count;inp.value=selected+1;
  const shown=bars.slice(0,count),k=kind==='high'?1:2,v=bars[selected][k],left=shown.slice(Math.max(0,selected-windowSize),selected),right=shown.slice(selected+1,selected+1+windowSize);
  const test=b=>kind==='high'?v>b[k]:v<b[k];
  let outcome=left.length<windowSize?'左侧样本不足':!left.every(test)||!right.every(test)?'不是严格转折点':right.length<windowSize?'候选：等待右侧证据':'已确认转折点';
  htmlAt(root,'[data-plot]',candleSvg(shown,{selected,selectedKind:kind}));
  textAt(root,'[data-out="count"]',count+' / '+bars.length);textAt(root,'[data-out="pick"]','第 '+(selected+1)+' 根');
  htmlAt(root,'[data-stats]',stat(kind==='high'?'候选最高价 H':'候选最低价 L',N(v))+stat('右侧已完成',right.length+'/'+windowSize)+stat('判定',outcome));
  textAt(root,'[data-result]','采用左右各 '+windowSize+' 根的严格规则。'+(outcome==='已确认转折点'?'目标极值严格超出两侧对应极值。':outcome==='候选：等待右侧证据'?'尚不能使用未来K线确认。':outcome==='左侧样本不足'?'还没有足够的左侧比较数据。':'至少一根相邻K线使严格比较不成立。'));
 }
 root.addEventListener('input',e=>{if(e.target.dataset.input==='count')count=+e.target.value;else if(e.target.dataset.input==='pick')selected=+e.target.value-1;else return;display()});
 root.addEventListener('click',e=>{const b=e.target.closest('[data-choice="kind"]');if(b){kind=+b.dataset.num?'low':'high';highlights(root,'kind',+b.dataset.num);display()}});display();
}
function zone(root,lab){
 const z=lab.zone||[103.9,104.2],side=lab.side||'resistance',presets=lab.presets||[];
 let i=-1,b=(lab.bar||[103.5,104.35,103.2,103.8]).slice(),low=z[0],high=z[1];
 const all=[...z,...b,...presets.flatMap(x=>x.bar)];const mn=Math.min(...all)-.5,mx=Math.max(...all)+.5,st=lab.step||.05;
 root.innerHTML=(presets.length?choices(presets.map(p=>p.label),'zone',-1):'')+'<div data-plot></div><div class="lab-sliders">'+slider('low','区域下沿',mn,mx,low,st)+slider('high','区域上沿',mn,mx,high,st)+slider('ext',side==='support'?'测试最低价 L':'测试最高价 H',mn,mx,side==='support'?b[2]:b[1],st)+slider('close','收盘价 C',mn,mx,b[3],st)+'</div><div class="lab-stats" data-stats></div><p class="lab-result" data-result aria-live="polite"></p>';
 function display(){
  let sup=side==='support',e=sup?b[2]:b[1],c=b[3];let relation=sup?(e>high?'尚未触及':e>=low?'进入支撑区域':c<low?'收盘至区外下方':c>high?'盘中下穿后收于区域上方':'盘中下穿后收回区域内'):(e<low?'尚未触及':e<=high?'进入阻力区域':c>high?'收盘至区外上方':c<low?'盘中上穿后收于区域下方':'盘中上穿后收回区域内');
  for(let [k,val,a,d] of [['low',low,mn,high],['high',high,low,mx],['ext',e,sup?mn:Math.max(b[0],c),sup?Math.min(b[0],c):mx],['close',c,b[2],b[1]]]){let inp=root.querySelector('[data-input="'+k+'"]');inp.min=a;inp.max=d;inp.value=val;textAt(root,'[data-out="'+k+'"]',N(val))}
  htmlAt(root,'[data-plot]',candleSvg([b],{fixed:[mn-.15,mx+.15],levels:[[low,high,sup?'候选支撑':'候选阻力']],showPrices:true}));
  htmlAt(root,'[data-stats]',stat('区域宽度',N(high-low))+stat('收盘相对区域',c>high?'上方':c<low?'下方':'区内')+stat('测试类型',relation));
  textAt(root,'[data-result]',relation+'。是否形成持续价格接受，还需要后续走势。'+(i>=0?' '+(presets[i].note||''):''));
 }
 root.addEventListener('input',e=>{let k=e.target.dataset.input,v=+e.target.value;if(k==='low')low=v;else if(k==='high')high=v;else if(k==='ext')b[side==='support'?2:1]=v;else if(k==='close')b[3]=v;else return;i=-1;highlights(root,'zone',-1);display()});
 root.addEventListener('click',e=>{let bt=e.target.closest('[data-choice="zone"]');if(bt){i=+bt.dataset.num;b=presets[i].bar.slice();highlights(root,'zone',i);display()}});display();
}
function sample(root,lab){
 let n=100,success=lab.success||60;root.innerHTML=slider('success','满足条件后出现目标结果的次数',0,n,success)+'<div class="lab-sample-grid" data-sample></div><div class="lab-stats" data-stats></div><p class="lab-result">这是这一组样本的频率，并不意味着下一次一定发生；要核对定义、样本独立性与适用环境。</p>';
 function display(){htmlAt(root,'[data-sample]',Array.from({length:n},(_,i)=>'<i class="'+(i<success?'hit':'miss')+'"></i>').join(''));htmlAt(root,'[data-stats]',stat('观察次数',n)+stat('结果发生',success)+stat('样本频率',pct(success/n),'发生次数 ÷ 观察次数'));textAt(root,'[data-out="success"]',success)}
 root.addEventListener('input',e=>{if(e.target.dataset.input==='success'){success=+e.target.value;display()}});display();
}
function retrace(root,lab){
 let start=lab.startPrice??100,end=lab.endPrice??108,ratio=lab.ratio??25;
 const direction=end>=start?1:-1,move=Math.abs(end-start);
 root.innerHTML='<div data-plot></div>'+slider('ratio','回调幅度占上一推动的比例',0,125,ratio,2.5)+'<div class="lab-choices"><button type="button" class="lab-choice" data-ratio="25">25% 回调</button><button type="button" class="lab-choice" data-ratio="50">50% 回调</button><button type="button" class="lab-choice" data-ratio="75">75% 回调</button><button type="button" class="lab-choice" data-ratio="100">100% 回调</button><button type="button" class="lab-choice" data-ratio="'+(lab.ratio??25)+'">课文例子</button></div><div class="lab-stats" data-stats></div><p class="lab-result" data-result aria-live="polite"></p>';
 function display(){
  let depth=move*ratio/100,back=end-direction*depth;
  let pts=[start,start+(end-start)*.5,end,back];
  const low=Math.min(start,end,start-direction*move*.25)-move*.15,high=Math.max(start,end,start-direction*move*.25)+move*.15;
  htmlAt(root,'[data-plot]',pathSvg(pts,{fixed:[low,high],levels:[{price:start,label:'前一推动起点'}],marks:[{index:0,label:'A',below:direction>0},{index:2,label:'B',below:direction<0},{index:3,label:'C',below:direction>0}]}));
  htmlAt(root,'[data-stats]',stat('前一推动幅度',N(move),'|B − A|')+stat('回调幅度',N(depth),'|B − C|')+stat('回调比例',ratio+'%','回调幅度 ÷ 推动幅度')+stat('回调端点 C',N(back)));
  root.querySelector('[data-input="ratio"]').value=ratio;textAt(root,'[data-out="ratio"]',ratio+'%');
  textAt(root,'[data-result]',ratio<100?'回调端点尚未返回前一推动的起点。回调深浅需结合后续结构判断。':ratio===100?'价格已回到推动起点，上一段净推进被完全收回。':'价格越过前一推动起点，原有结构解释需重新检查。');
 }
 root.addEventListener('input',e=>{if(e.target.dataset.input==='ratio'){ratio=+e.target.value;display()}});
 root.addEventListener('click',e=>{const b=e.target.closest('[data-ratio]');if(b){ratio=+b.dataset.ratio;display()}});display();
}
function relative(root,lab){
 const kind=lab.kind||'body',title=kind==='body'?'实体长度':kind==='range'?'振幅':'越界幅度';
 const baselineLabel=kind==='body'?'近期典型实体':'近期常态振幅';
 let baseline=lab.baseline,observed=lab.observed;
 const max=Math.max(5,baseline,observed,...(lab.baselinePresets||[]))*1.2;
 root.innerHTML=(lab.baselinePresets?.length?choices(lab.baselinePresets.map(x=>'近期尺度 '+N(x)),'base',-1):'')+'<div data-plot></div>'+slider('baseline',baselineLabel,.05,max,baseline,.05)+slider('observed','当前'+title,0,max,observed,.05)+'<div class="lab-stats" data-stats></div><p class="lab-result" data-result aria-live="polite"></p>';
 function display(){
  const domain=Math.max(baseline,observed,.2)*1.22, x=v=>66+340*v/domain;
  let g='';
  [0,domain/4,domain/2,domain*3/4,domain].forEach(n=>{g+='<line x1="'+x(n)+'" x2="'+x(n)+'" y1="30" y2="180" class="lab-grid"/><text x="'+x(n)+'" y="198" text-anchor="middle" class="lab-axis">'+N(n)+'</text>'});
  for(const [i,v,label] of [[0,baseline,baselineLabel],[1,observed,'当前'+title]]){
   const y=43+i*84;g+='<text x="66" y="'+(y-6)+'" class="lab-price-label">'+E(label)+'</text><rect x="66" y="'+y+'" width="'+Math.max(0,x(v)-66)+'" height="27" rx="4" class="'+(i?'lab-relative-current':'lab-relative-base')+'"/><text x="'+Math.min(417,x(v)+5)+'" y="'+(y+20)+'" class="lab-price-label">'+N(v)+'</text>';
  }
  htmlAt(root,'[data-plot]',svg('相对尺度对比',g,212));
  htmlAt(root,'[data-stats]',stat(baselineLabel,N(baseline))+stat('当前'+title,N(observed))+stat('相对倍数',N(observed/baseline)+' 倍','当前 ÷ 近期尺度'));
  const b=root.querySelector('[data-input="baseline"]'),o=root.querySelector('[data-input="observed"]');b.value=baseline;o.value=observed;textAt(root,'[data-out="baseline"]',N(baseline));textAt(root,'[data-out="observed"]',N(observed));
  textAt(root,'[data-result]',observed>baseline?'当前数值大于这一近期参照。倍数只是相对尺度的描述，不能自动决定方向。':observed===baseline?'当前数值等于这一参照。':'当前数值小于这一参照。相同绝对金额在不同市场环境中的意义可以不同。');
 }
 root.addEventListener('input',e=>{if(e.target.dataset.input==='baseline')baseline=+e.target.value;else if(e.target.dataset.input==='observed')observed=+e.target.value;else return;highlights(root,'base',-1);display()});
 root.addEventListener('click',e=>{let b=e.target.closest('[data-choice="base"]');if(b){baseline=lab.baselinePresets[+b.dataset.num];highlights(root,'base',+b.dataset.num);display()}});
 display();
}
function trendline(root,lab){
 const bars=lab.bars,channel=!!lab.channel;let count=clamp(lab.start||bars.length,3,bars.length),a=lab.a-1,b=lab.b-1,kind=lab.kind||'low',width=lab.width||4;
 root.innerHTML='<div data-plot></div>'+choices(['连接低点','连接高点'],'kind',kind==='low'?0:1)+slider('count','已显示K线',3,bars.length,count)+slider('a','第一个锚点（K线序号）',1,bars.length-1,a+1)+slider('b','第二个锚点（K线序号）',2,bars.length,b+1)+(channel?slider('width','平行边界距离（价格单位）',.5,lab.maxWidth||12,width,.5):'')+'<div class="lab-stats" data-stats></div><p class="lab-result" data-result aria-live="polite"></p>';
 function display(){
  b=clamp(b,1,count-1);a=clamp(a,0,b-1);
  let ia=root.querySelector('[data-input="a"]'),ib=root.querySelector('[data-input="b"]');ia.max=b;ia.value=a+1;ib.min=a+2;ib.max=count;ib.value=b+1;
  const k=kind==='low'?2:1,p=bars[a][k],q=bars[b][k],m=(q-p)/(b-a),line=i=>p+m*(i-a),last=count-1,price=line(last),opposite=kind==='low'?width:-width,lower=channel?Math.min(price,price+opposite):price,upper=channel?Math.max(price,price+opposite):price;
  const [o,h,l,c]=bars[last],cross=kind==='low'?l<price-1e-8:h>price+1e-8,closeCross=kind==='low'?c<price-1e-8:c>price+1e-8;
  const lines=[{i1:a,p1:p,i2:last,p2:price}];if(channel)lines.push({i1:a,p1:p+opposite,i2:last,p2:price+opposite,secondary:true});
  htmlAt(root,'[data-plot]',candleSvg(bars.slice(0,count),{lines,marks:[{index:a,price:p,label:'A '+N(p)},{index:b,price:q,label:'B '+N(q)}],label:channel?'可调整平行通道':'可调整趋势线'}));
  textAt(root,'[data-out="count"]',count+' / '+bars.length);textAt(root,'[data-out="a"]','第 '+(a+1)+' 根');textAt(root,'[data-out="b"]','第 '+(b+1)+' 根');textAt(root,'[data-out="width"]',N(width));
  htmlAt(root,'[data-stats]',stat('斜率（每根K线）',N(m),'(B价格 − A价格) ÷ 序号差')+stat(channel?'当前下界':'当前线值',N(lower))+(channel?stat('当前上界',N(upper)):'')+stat('当前收盘',N(c))+stat('当前边界判定',last===b?'第二锚点':channel?(c>upper+1e-8?'收在上界外':c<lower-1e-8?'收在下界外':h>upper+1e-8||l<lower-1e-8?'影线越界、收回':'收在两线之间'):(closeCross?'收盘越线':cross?'影线越线、收回':Math.abs((kind==='low'?l:h)-price)<1e-8?'刚好测试':'未越线')));
  textAt(root,'[data-result]',last===b?'当前最后一根就是第二锚点；继续揭示才能独立测试这条线。':channel?'平行边界只是当前选择下的几何参照；更换锚点或宽度会改变测试结果。先固定参照，再观察后续。':(closeCross?'当前收盘越过锚点延伸线，不等于主要结构已经破坏。':cross?'当前影线越过线但收盘未越线；不要把瞬时穿越当作已确认反转。':'当前未向外穿越这条线；并不意味着此后一定维持。')+' 比较固定锚点与重新画线的区别。');
 }
 root.addEventListener('input',e=>{switch(e.target.dataset.input){case 'a':a=+e.target.value-1;break;case 'b':b=+e.target.value-1;break;case 'count':count=+e.target.value;break;case 'width':width=+e.target.value;break;default:return}display()});
 root.addEventListener('click',e=>{const x=e.target.closest('[data-choice="kind"]');if(x){kind=+x.dataset.num?'high':'low';highlights(root,'kind',+x.dataset.num);display()}});display();
}
function microcount(root,lab){
 const bars=lab.bars;let count=lab.start||4,kind=lab.kind||'low';
 root.innerHTML='<div data-plot></div>'+choices(['上行：比较低点','下行：比较高点'],'kind',kind==='low'?0:1)+slider('count','已显示K线',1,bars.length,count)+'<div class="lab-stats" data-stats></div><div class="lab-result" data-result aria-live="polite"></div>';
 function display(){
  const shown=bars.slice(0,count),k=kind==='low'?2:1,sign=kind==='low'?1:-1;let streak=1,best=1,breakAt=0,marks=[];
  for(let i=1;i<shown.length;i++){let ok=sign*(shown[i][k]-shown[i-1][k])>=0;if(ok){streak++;best=Math.max(best,streak)}else{streak=1;breakAt=i+1;marks.push({index:i,price:shown[i][k],label:'首次/再次越过'})}}
  htmlAt(root,'[data-plot]',candleSvg(shown,{marks:marks.slice(-1),label:'逐根比较高低点'}));
  textAt(root,'[data-out="count"]',count+' / '+bars.length);
  htmlAt(root,'[data-stats]',stat('当前连续根数',streak,kind==='low'?'低点不低于前根':'高点不高于前根')+stat('窗口最长连续根数',best)+stat('最近一次反向越过',breakAt?'第 '+breakAt+' 根':'尚未发生'));
  textAt(root,'[data-result]',count===1?'需要至少两根比较。':breakAt?'第 '+breakAt+' 根最近一次打断连续关系；小级别连续关系中断不等于整个趋势反转。':'当前窗口尚未出现反向越过。允许相等，严格版本可要求每次实际抬高或降低。');
 }
 root.addEventListener('input',e=>{if(e.target.dataset.input==='count'){count=+e.target.value;display()}});
 root.addEventListener('click',e=>{const x=e.target.closest('[data-choice="kind"]');if(x){kind=+x.dataset.num?'high':'low';highlights(root,'kind',+x.dataset.num);display()}});display();
}
function ema(root,lab){
 const prices=lab.points;let count=lab.start||prices.length,period=lab.period||20;
 root.innerHTML='<div data-plot></div><div class="lab-ema-legend"><span>━ 收盘价</span><span>┄ EMA</span></div>'+slider('period','EMA 周期（根数）',3,30,period)+(prices.length>2?slider('count','已显示收盘价',2,prices.length,count):'')+'<div class="lab-stats" data-stats></div><p class="lab-result" data-result aria-live="polite"></p>';
 function display(){
  const p=prices.slice(0,count),alpha=2/(period+1),avg=[p[0]];for(let i=1;i<p.length;i++)avg.push(alpha*p[i]+(1-alpha)*avg[i-1]);
  const {y,grid}=scale(p.concat(avg)),x=i=>58+i*360/Math.max(1,count-1),poly=(values,cls)=>'<polyline fill="none" class="'+cls+'" points="'+values.map((v,i)=>x(i)+','+y(v)).join(' ')+'"/>';
  let g=grid+poly(p,'lab-path')+poly(avg,'lab-geometry-secondary');for(let i=0;i<count;i++)if(count<13||i%4===0||i===count-1)g+='<text x="'+x(i)+'" y="244" class="lab-axis" text-anchor="middle">'+(i+1)+'</text>';
  for(const [v,cl] of [[p.at(-1),'lab-point'],[avg.at(-1),'lab-ema-point']])g+='<circle cx="'+x(count-1)+'" cy="'+y(v)+'" r="4" class="'+cl+'"/>';
  htmlAt(root,'[data-plot]',svg('收盘价与指数移动平均线',g));textAt(root,'[data-out="period"]',period);textAt(root,'[data-out="count"]',count+' / '+prices.length);
  const close=p.at(-1),value=avg.at(-1);htmlAt(root,'[data-stats]',stat('平滑系数 α',pct(alpha),'2 ÷ (周期 + 1)')+stat('最新收盘',N(close))+stat('EMA',N(value))+stat('收盘 − EMA',N(close-value),pct((close-value)/value)));
  textAt(root,'[data-result]',(count<=period?'样本还较少，初始值对当前EMA仍可能有明显影响。':'今天的EMA仍由先前EMA递推而来。')+' 此处以第一根收盘为起始值；实际图表的平台初始化与历史数据可能不同。均线是过去价格的平滑，不是未来价格。');
 }
 root.addEventListener('input',e=>{if(e.target.dataset.input==='period')period=+e.target.value;else if(e.target.dataset.input==='count')count=+e.target.value;else return;display()});display();
}
// A measurable observation window, not an automatic classification score.
function strength(root,lab){
 const cs=lab.cases||[{label:'观察样本',bars:lab.bars}];let ix=0,start=lab.from||1,end=lab.start||cs[0].bars.length,dir=lab.direction==='down'?-1:1;
 root.innerHTML=(cs.length>1?choices(cs.map(c=>c.label),'sample'):'')+choices(['比较上行','比较下行'],'dir',dir===1?0:1)+'<div data-plot></div><div data-controls></div><div class="lab-stats" data-stats></div><p class="lab-result" data-result aria-live="polite"></p>';
 function controls(){const max=cs[ix].bars.length;htmlAt(root,'[data-controls]',slider('end','观察到第几根',2,max,end)+slider('start','起始K线',1,end-1,start));}
 function display(){
  const all=cs[ix].bars;end=clamp(end,2,all.length);start=clamp(start,1,end-1);
  const shown=all.slice(start-1,end),pts=shown.map(b=>b[3]),diff=pts.slice(1).map((v,i)=>v-pts[i]),net=pts.at(-1)-pts[0],path=diff.reduce((a,v)=>a+Math.abs(v),0);
  let best=0,run=0,along=0,peak=dir*pts[0],dd=0,overlap=0,overlaps=0;
  for(let i=1;i<shown.length;i++){
   if(dir*diff[i-1]>0){along++;run++;best=Math.max(best,run)}else run=0;
   peak=Math.max(peak,dir*pts[i]);dd=Math.max(dd,peak-dir*pts[i]);
   const a=shown[i-1],b=shown[i],short=Math.min(a[1]-a[2],b[1]-b[2]);if(short>0){overlap+=Math.max(0,Math.min(a[1],b[1])-Math.max(a[2],b[2]))/short;overlaps++}
  }
  htmlAt(root,'[data-plot]',candleSvg(shown,{labels:shown.map((_,i)=>String(start+i)),marks:[{index:0,price:pts[0],label:'起点 '+N(pts[0])},{index:shown.length-1,price:pts.at(-1),label:'末点 '+N(pts.at(-1))}],label:'选定窗口内的K线'}));
  root.querySelector('[data-input="end"]').value=end;const si=root.querySelector('[data-input="start"]');si.max=end-1;si.value=start;textAt(root,'[data-out="start"]','第 '+start+' 根');textAt(root,'[data-out="end"]','第 '+end+' 根');
  htmlAt(root,'[data-stats]',stat('首末收盘净位移',N(net),'末收盘 − 首收盘')+stat('收盘路径长度',N(path),'各相邻收盘差的绝对值之和')+stat('位移效率',pct(path?Math.abs(net)/path:NaN),'|净位移| ÷ 路径长度')+stat('每步净位移',N(net/diff.length),'净位移 ÷ 收盘间隔数')+stat(dir===1?'收盘抬高次数':'收盘降低次数',along+' / '+diff.length,'最长连续 '+best+' 步')+stat('平均振幅重叠',pct(overlaps?overlap/overlaps:NaN),'相邻交集 ÷ 较短振幅，再平均')+stat('最大反向收盘回吐',N(dd),dir===1?'此前最高收盘 − 随后收盘':'随后收盘 − 此前最低收盘'));
  textAt(root,'[data-result]',(end===all.length&&start===1&&cs[ix].note?cs[ix].note+' ':'')+'这些数值只描述所选窗口。效率不带方向；重叠是几何比较，反向回吐以收盘计算，不等于波段高低点最大回撤。没有通用强弱评分。');
 }
 root.addEventListener('input',e=>{if(e.target.dataset.input==='end')end=+e.target.value;else if(e.target.dataset.input==='start')start=+e.target.value;else return;display()});
 root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.choice==='sample'){ix=+b.dataset.num;end=clamp(lab.start||cs[ix].bars.length,2,cs[ix].bars.length);start=clamp(lab.from||1,1,end-1);highlights(root,'sample',ix);controls();display()}else if(b.dataset.choice==='dir'){dir=+b.dataset.num?-1:1;highlights(root,'dir',+b.dataset.num);display()}});
 controls();display();
}
// A range is shown only once its pre-defined observation threshold is reached.
function rangeTrack(root,lab){
 const cs=lab.cases;let ix=0,n=lab.start||4;
 root.innerHTML=(cs.length>1?choices(cs.map(c=>c.label),'sample'):'')+'<div data-plot></div><div data-controls></div><div class="lab-stats" data-stats></div><div data-ranges></div><p class="lab-result" data-result aria-live="polite"></p>';
 function controls(){htmlAt(root,'[data-controls]',slider('count','逐根揭示K线',1,cs[ix].bars.length,n))}
 function display(){
  const c=cs[ix],shown=c.bars.slice(0,n),known=c.zones.filter(z=>z.known<=n),active=known.at(-1),last=shown.at(-1),close=last[3];
  const boxes=known.map((z,j)=>({...z,to:known[j+1]?known[j+1].from-1:n}));
  htmlAt(root,'[data-plot]',candleSvg(shown,{rangeBoxes:boxes,label:'按当前可见信息标定区间'}));textAt(root,'[data-out="count"]',n+' / '+c.bars.length);
  const rel=!active?'尚未标定':close>active.high?'区间上方':close<active.low?'区间下方':last[1]>active.high||last[2]<active.low?'振幅越界，收盘在内':'区间内部';
  htmlAt(root,'[data-stats]',stat('已形成的参考区域',known.length)+stat('当前收盘',N(close))+stat('对最近已有区间',rel));
  htmlAt(root,'[data-ranges]',known.map((z,j)=>'<div class="lab-range-row"><strong>'+E(z.label)+'</strong><span>'+N(z.low)+' – '+N(z.high)+'</span>'+(j?'<small>'+((z.low>known[j-1].high||z.high<known[j-1].low)?'与前区间分开':z.low>known[j-1].low&&z.high>known[j-1].high?'整体上移且有重叠':z.low<known[j-1].low&&z.high<known[j-1].high?'整体下移且有重叠':'与前区间交叠或包含')+'</small>':'')+'</div>').join(''));
  const note=(c.steps||[]).find(s=>s.upto===n)?.note;
  textAt(root,'[data-result]',note||(n===c.bars.length?c.note:'只显示截至第 '+n+' 根已能确定的区间。观察收盘相对最近区间的关系。'));
 }
 root.addEventListener('input',e=>{if(e.target.dataset.input==='count'){n=+e.target.value;display()}});
 root.addEventListener('click',e=>{const b=e.target.closest('[data-choice="sample"]');if(b){ix=+b.dataset.num;n=clamp(lab.start||4,1,cs[ix].bars.length);highlights(root,'sample',ix);controls();display()}});
 n=clamp(n,1,cs[ix].bars.length);controls();display();
}
// Teach relative pullback size and speed as independent axes.
function pullbackProfile(root,lab){
 const from=lab.startPrice,to=lab.endPrice,move=to-from,steps=lab.pushSteps||4;let ratio=lab.ratio,time=lab.pullSteps||3;
 root.innerHTML='<div data-plot></div>'+slider('ratio','回吐比例（%）',0,125,ratio,.1)+slider('time','回调持续间隔数',1,15,time)+'<div class="lab-stats" data-stats></div><p class="lab-result" data-result aria-live="polite"></p>';
 function display(){
  const end=to-move*ratio/100,points=[...Array.from({length:steps+1},(_,i)=>from+move*i/steps),...Array.from({length:time},(_,i)=>to+(end-to)*(i+1)/time)];
  htmlAt(root,'[data-plot]',pathSvg(points,{marks:[{index:0,label:'起点',below:move>0},{index:steps,label:'推动末端',below:move<0},{index:points.length-1,label:'回调末端',below:move>0}],label:'推动与不同时间幅度的回调'}));
  textAt(root,'[data-out="ratio"]',N(ratio)+'%');textAt(root,'[data-out="time"]',time+' 个间隔');
  htmlAt(root,'[data-stats]',stat('推动幅度',N(Math.abs(move)))+stat('回吐幅度',N(Math.abs(to-end)))+stat('回调末端价格',N(end))+stat('推动每步平均位移',N(Math.abs(move)/steps))+stat('回调每步平均位移',N(Math.abs(to-end)/time))+stat('回吐比例',N(ratio)+'%'));
  textAt(root,'[data-result]',ratio>100?'回吐超过原推动起点，不能继续按这一推动的普通内部回调解释。':ratio===100?'回到该推动起点，原推动在此窗口内已全部回吐。':ratio===0?'没有净回吐；这里仍有时间停顿。':'回吐比例不变时，持续时间越长，平均反向速度越小。图中用匀速分段线帮助分离两个因素，实际回调可更曲折。');
 }
 root.addEventListener('input',e=>{if(e.target.dataset.input==='ratio')ratio=+e.target.value;else if(e.target.dataset.input==='time')time=+e.target.value;else return;display()});display();
}
// H/L counts are contextual: the student explicitly chooses the prior pivot.
// First a renewed adverse extreme arms a count, then a strict crossing in the original direction fires it.
function attemptCounter(root,lab){
 const cs=lab.cases;let ix=0,n=lab.start,anchor=lab.anchor;
 root.innerHTML=(cs.length>1?choices(cs.map(c=>c.label),'sample'):'')+'<div data-plot></div><div data-controls></div><div class="lab-stats" data-stats></div><div data-attempts></div><p class="lab-result" data-result aria-live="polite"></p>';
 function controls(){let c=cs[ix];htmlAt(root,'[data-controls]',slider('count','已显示K线',2,c.bars.length,n)+slider('anchor','回调前参考K线（计数起点）',1,n-1,anchor))}
 function display(){
  const c=cs[ix],bars=c.bars.slice(0,n),bull=c.direction!=='down',key=bull?1:2,sign=bull?1:-1,name=bull?'H':'L';
  anchor=clamp(anchor,1,n-1);let armed=false,events=[],lastAction='尚未见到使计数重新准备的反向极值',lastOutside=false;
  for(let i=anchor;i<bars.length;i++){
   const prev=bars[i-1],cur=bars[i],delta=sign*(cur[key]-prev[key]);lastOutside=cur[1]>prev[1]&&cur[2]<prev[2];
   if(delta<0){armed=true;lastAction=bull?'高点降低：准备下一次向上尝试':'低点抬高：准备下一次向下尝试'}
   else if(delta>0&&armed){events.push({index:i,price:cur[key],trigger:prev[key],outside:lastOutside,label:name+(events.length+1)});armed=false;lastAction=events.at(-1).label+'：严格越过前一根'+(bull?'高点':'低点')}
   else if(delta>0){lastAction='顺向极值继续延伸；没有新的反向准备，不增加计数'}
   else{lastAction='相等极值：不是严格越过，也不新触发准备'}
  }
  const last=bars.at(-1),prev=bars.at(-2),latest=events.at(-1),marks=[{index:anchor-1,price:bars[anchor-1][key],label:'计数参照'},...events.map(e=>({index:e.index,price:e.price,label:e.label}))];
  htmlAt(root,'[data-plot]',candleSvg(bars,{marks,label:name+' 计数事件逐根揭示'}));let as=root.querySelector('[data-input="anchor"]');as.max=n-1;as.value=anchor;textAt(root,'[data-out="anchor"]','第 '+anchor+' 根');textAt(root,'[data-out="count"]',n+' / '+c.bars.length);
  htmlAt(root,'[data-stats]',stat('观察类型',bull?'上行回调 · High':'下行回调 · Low')+stat('前根'+(bull?'最高 H':'最低 L'),N(prev[key]))+stat('当前'+(bull?'最高 H':'最低 L'),N(last[key]))+stat('最近计数',latest?latest.label:'尚未触发')+stat('计数准备',armed?'等待下一次严格越过':'未准备'));
  htmlAt(root,'[data-attempts]',events.map(e=>'<div class="lab-range-row"><strong>'+e.label+' · 第 '+(e.index+1)+' 根</strong><span>越过 '+N(e.trigger)+' → '+N(e.price)+'</span>'+(e.outside?'<small>同根外包：OHLC不能确定先后顺序</small>':'')+'</div>').join(''));
  textAt(root,'[data-result]',lastAction+'。'+(lastOutside?' 当前为外包K线，越过两侧但先后未知。':'')+' 此练习采用先有反向极值准备这一清晰规则，首次横向调整等复杂情形仍需要背景判断；恢复要看后续，改变计数起点会影响标签。'+(n===c.bars.length&&c.note?' '+c.note:''));
 }
 root.addEventListener('input',e=>{if(e.target.dataset.input==='count')n=+e.target.value;else if(e.target.dataset.input==='anchor')anchor=+e.target.value;else return;display()});
 root.addEventListener('click',e=>{const b=e.target.closest('[data-choice="sample"]');if(b){ix=+b.dataset.num;n=clamp(lab.start,2,cs[ix].bars.length);anchor=clamp(cs[ix].anchor||lab.anchor,1,n-1);highlights(root,'sample',ix);controls();display()}});controls();display();
}
function emaGap(root,lab){
 const bars=lab.bars;let count=lab.start,period=lab.period||20;
 root.innerHTML='<div data-plot></div><div class="lab-ema-legend"><span>K线 · OHLC</span><span>┄ EMA</span></div>'+slider('count','已完成K线根数',2,bars.length,count)+slider('period','EMA 周期',3,30,period)+'<div class="lab-stats" data-stats></div><p class="lab-result" data-result aria-live="polite"></p>';
 function display(){
  const shown=bars.slice(0,count),alpha=2/(period+1),avg=[shown[0][3]];for(let i=1;i<shown.length;i++)avg.push(alpha*shown[i][3]+(1-alpha)*avg[i-1]);
  let status=[],gaps=[];for(let i=0;i<shown.length;i++){const h=shown[i][1],l=shown[i][2],ema=avg[i];status.push(l>ema+1e-8?'above':h<ema-1e-8?'below':'touch');gaps.push(status[i]==='above'?l-ema:status[i]==='below'?ema-h:0)}
  let last=status.at(-1),run=0;for(let i=status.length-1;i>=0&&status[i]===last;i--)run++;
  const priorUntouched=count>1&&status[count-2]!=='touch'&&last==='touch';let priorRun=0;if(priorUntouched)for(let i=count-2;i>=0&&status[i]===status[count-2];i--)priorRun++;
  let offset=Math.max(0,count-24),visible=shown.slice(offset),now=visible.at(-1),ema=avg.at(-1);
  htmlAt(root,'[data-plot]',candleSvg(visible,{labels:visible.map((_,i)=>String(offset+i+1)),overlays:[{values:avg.slice(offset)}],gapMark:{ema,extreme:last==='above'?now[2]:last==='below'?now[1]:ema},label:'K线与移动平均间的垂直距离'}));
  textAt(root,'[data-out="count"]',count+' / '+bars.length);textAt(root,'[data-out="period"]',period);
  htmlAt(root,'[data-stats]',stat('当前最高 H',N(now[1]))+stat('当前最低 L',N(now[2]))+stat('当前 EMA',N(ema))+stat('整根K线与均线',last==='above'?'完全在上方':last==='below'?'完全在下方':'触及或穿越')+stat('均线间隙',N(gaps.at(-1)),'未触及才有正间隙')+stat('当前同状态连续根数',run,priorUntouched?'此前同侧未触及 '+priorRun+' 根':'含当前根'));
  textAt(root,'[data-result]',(priorUntouched?'这是连续 '+priorRun+' 根同侧未触及之后的本次接触。':last==='above'?'最低价仍高于EMA，整根位于均线上方。':last==='below'?'最高价仍低于EMA，整根位于均线下方。':'EMA落在本根高低区间内，间隙为0。')+' 与相邻K线之间的跳空不同；边界按每根完成后的EMA计算，初值取首根收盘，图中显示最近24根。');
 }
 root.addEventListener('input',e=>{if(e.target.dataset.input==='count')count=+e.target.value;else if(e.target.dataset.input==='period')period=+e.target.value;else return;display()});display();
}
function wickRetrace(root,lab){
 const [o,h,initialLow,initialClose]=lab.bar,ref=lab.reference,push=Math.abs(ref-lab.pushStart),min=lab.lowBound||ref-10;let low=initialLow,close=initialClose;
 root.innerHTML=choices(['低107，收109.5','低107，收107'],'preset',0)+'<div data-plot></div>'+slider('low','当根最低价 L',min,o,low,.1)+slider('close','当根收盘 C',min,h,close,.1)+'<div class="lab-stats" data-stats></div><p class="lab-result" data-result aria-live="polite"></p>';
 function display(){
  low=Math.min(low,o);close=clamp(close,low,h);let lc=root.querySelector('[data-input="close"]');lc.min=low;lc.value=close;root.querySelector('[data-input="low"]').value=low;
  htmlAt(root,'[data-plot]',candleSvg([[o,h,low,close]],{showPrices:true,fixed:[min-.3,h+.6],levels:[{price:ref,label:'前推动高点'}],label:'同一根K线的极值与收盘回吐'}));
  textAt(root,'[data-out="low"]',N(low));textAt(root,'[data-out="close"]',N(close));
  htmlAt(root,'[data-stats]',stat('极值回吐',N(ref-low),'前高 − 当前最低')+stat('收盘回吐',N(ref-close),'前高 − 当前收盘')+stat('极值回吐比例',pct((ref-low)/push),'相对前推动 '+N(push))+stat('收盘回吐比例',pct((ref-close)/push),'相对前推动 '+N(push)));
  textAt(root,'[data-result]',low===close?'收盘就在最低点，两种回吐值相同。':'最低价与收盘价不同，极值回吐与收盘回吐回答不同的问题；比较若干波段时保持计算口径一致。');
 }
 root.addEventListener('input',e=>{if(e.target.dataset.input==='low')low=+e.target.value;else if(e.target.dataset.input==='close')close=+e.target.value;else return;highlights(root,'preset',-1);display()});
 root.addEventListener('click',e=>{const b=e.target.closest('[data-choice="preset"]');if(b){low=107;close=+b.dataset.num?107:109.5;highlights(root,'preset',+b.dataset.num);display()}});display();
}
// A range is a reference, not an automatically discovered signal.
function rangePosition(root,lab){
 let low=lab.low,high=lab.high,price=lab.price;const min=lab.min,max=lab.max,step=lab.step||.5;
 root.innerHTML='<div data-plot></div>'+slider('low','候选下沿',min,max-step,low,step)+slider('high','候选上沿',min+step,max,high,step)+slider('price','当前观察价',min,max,price,step)+'<div class="lab-stats" data-stats></div><p class="lab-result" data-result aria-live="polite"></p>';
 function display(){
  let w=high-low,p=(price-low)/w,m=(low+high)/2,a=low+w/3,b=high-w/3;
  htmlAt(root,'[data-plot]',pathSvg([price],{fixed:[min-(max-min)*.1,max+(max-min)*.1],levels:[[low,a,'下部三分之一'],{price:m,label:'中点 '+N(m)},[b,high,'上部三分之一']],marks:[{index:0,label:'观察价'}],label:'价格相对候选区间的位置'}));
  for(const [key,val,lo,hi] of [['low',low,min,high-step],['high',high,low+step,max],['price',price,min,max]]){const el=root.querySelector('[data-input="'+key+'"]');el.min=lo;el.max=hi;el.value=val;textAt(root,'[data-out="'+key+'"]',N(val))}
  htmlAt(root,'[data-stats]',stat('区间高度',N(w),'上沿 − 下沿')+stat('几何中点',N(m))+stat('相对区间位置',pct(p),'(观察价 − 下沿) ÷ 高度')+stat('到上沿的有符号距离',N(high-price))+stat('到下沿的有符号距离',N(price-low)));
  let desc=p<0?'已在下沿之外':p>1?'已在上沿之外':p<1/3?'下部三分之一':p>2/3?'上部三分之一':'内部中部三分之一';
  textAt(root,'[data-result]',desc+'。这里按几何比例切分，非交易信号或成交量分布；上下沿变动会改变当前位置的含义。');
 }
 root.addEventListener('input',e=>{const k=e.target.dataset.input,v=+e.target.value;if(k==='low')low=Math.min(v,high-step);else if(k==='high')high=Math.max(v,low+step);else if(k==='price')price=v;else return;display()});display();
}
function boundaryLab(root,lab){
 const cs=lab.cases;let ix=0,n=lab.start,low=cs[0].low,high=cs[0].high,tol=lab.tolerance||.5,step=lab.step||.25;
 root.innerHTML=(cs.length>1?choices(cs.map(c=>c.label),'rangeCase'):'')+'<div data-plot></div><div data-controls></div><div class="lab-stats" data-stats></div><p data-result class="lab-result" aria-live="polite"></p>';
 function controls(){const c=cs[ix];htmlAt(root,'[data-controls]',slider('count','已显示K线',1,c.bars.length,n)+slider('low','下沿中心',lab.min,high-step,low,step)+slider('high','上沿中心',low+step,lab.max,high,step)+slider('tol','每侧容许偏差',0,(high-low)/2,tol,step))}
 function display(){
  tol=Math.max(0,Math.min(tol,Math.floor((high-low)/2/step)*step));const c=cs[ix],bars=c.bars.slice(0,n),last=bars.at(-1);
  const up=bars.filter(b=>b[1]>=high-tol&&b[1]<=high+tol).length,down=bars.filter(b=>b[2]>=low-tol&&b[2]<=low+tol).length,above=bars.filter(b=>b[3]>high+tol).length,below=bars.filter(b=>b[3]<low-tol).length;
  htmlAt(root,'[data-plot]',candleSvg(bars,{levels:[[low-tol,low+tol,'下沿区'],[high-tol,high+tol,'上沿区']],label:'根据可见K线调整区间边缘'}));
  for(const [k,value,a,b] of [['count',n,1,c.bars.length],['low',low,lab.min,high-step],['high',high,low+step,lab.max],['tol',tol,0,Math.floor((high-low)/2/step)*step]]){const el=root.querySelector('[data-input="'+k+'"]');el.min=a;el.max=b;el.value=value;textAt(root,'[data-out="'+k+'"]',k==='count'?n+' / '+c.bars.length:N(value))}
  htmlAt(root,'[data-stats]',stat('最高落入上沿带的K线',up)+stat('最低落入下沿带的K线',down)+stat('收在上沿带外',above)+stat('收在下沿带外',below)+stat('当前收盘',N(last[3])));
  textAt(root,'[data-result]',(last[3]>high+tol?'当前收盘高于上沿带。':last[3]<low-tol?'当前收盘低于下沿带。':last[1]>high+tol||last[2]<low-tol?'至少一侧振幅穿过区域之外，但收盘未越过任何外边缘。':'当前收盘仍在两条外边缘之间。')+' 命中统计只算极值落入相应带内的K线，而非独立波段测试；调宽容差会改变统计。');
 }
 root.addEventListener('input',e=>{const k=e.target.dataset.input,v=+e.target.value;if(k==='count')n=v;else if(k==='low')low=Math.min(v,high-step);else if(k==='high')high=Math.max(v,low+step);else if(k==='tol')tol=v;else return;display()});
 root.addEventListener('click',e=>{const b=e.target.closest('[data-choice="rangeCase"]');if(b){ix=+b.dataset.num;n=clamp(lab.start,1,cs[ix].bars.length);low=cs[ix].low;high=cs[ix].high;tol=lab.tolerance||.5;highlights(root,'rangeCase',ix);controls();display()}});controls();display();
}
function widthCompare(root,lab){
 const cs=lab.cases;let ix=0,n=lab.start||cs[0].bars.length;
 root.innerHTML=choices(cs.map(c=>c.label),'widthCase')+'<div data-plot></div><div data-controls></div><div class="lab-stats" data-stats></div><p class="lab-result" data-result aria-live="polite"></p>';
 function controls(){htmlAt(root,'[data-controls]',slider('count','比较的K线根数',2,cs[ix].bars.length,n))}
 function display(){const b=cs[ix].bars.slice(0,n),hi=Math.max(...b.map(x=>x[1])),lo=Math.min(...b.map(x=>x[2])),rs=b.map(x=>x[1]-x[2]).sort((a,b)=>a-b),m=rs.length%2?rs[(rs.length-1)/2]:(rs[rs.length/2-1]+rs[rs.length/2])/2;
  htmlAt(root,'[data-plot]',candleSvg(b,{levels:[{price:hi,label:'窗口高点'},{price:lo,label:'窗口低点'}],label:'窗口的全幅与典型单根振幅'}));textAt(root,'[data-out="count"]',n+' / '+cs[ix].bars.length);
  htmlAt(root,'[data-stats]',stat('窗口最高 − 最低',N(hi-lo))+stat('单根振幅中位数',N(m))+stat('全幅 ÷ 单根振幅中位数',m?N((hi-lo)/m)+' 倍':'—'));
  textAt(root,'[data-result]','尺度倍数描述窗口相对于其中典型单根振幅的空间；没有通用倍数阈值。还需要观察重叠、实际波段和日常波动。'+(n===cs[ix].bars.length&&cs[ix].note?' '+cs[ix].note:''));
 }
 root.addEventListener('input',e=>{if(e.target.dataset.input==='count'){n=+e.target.value;display()}});
 root.addEventListener('click',e=>{const b=e.target.closest('[data-choice="widthCase"]');if(b){ix=+b.dataset.num;n=clamp(lab.start||cs[ix].bars.length,2,cs[ix].bars.length);highlights(root,'widthCase',ix);controls();display()}});controls();display();
}
function triangleGeometry(root,lab){
 let slope=lab.slope;const mid=lab.mid,half=lab.half;
 root.innerHTML='<div data-plot></div>'+slider('slope','每隔一次同侧测试的半宽变化',-1.5,1.5,slope,.25)+choices(['收缩','水平','扩张'],'geom',slope<0?0:slope===0?1:2)+'<div class="lab-stats" data-stats></div><p class="lab-result" data-result aria-live="polite"></p>';
 function display(){
  const points=Array.from({length:6},(_,i)=>mid+(i%2?-1:1)*(half+slope*i/2)),{y,grid}=scale([...points,mid-half,mid+half],[],[mid-half-4,mid+half+4]);const x=i=>58+i*72;
  let g=grid+'<path d="M '+x(0)+' '+y(mid+half)+' L '+x(5)+' '+y(mid+half+slope*2.5)+' M '+x(0)+' '+y(mid-half)+' L '+x(5)+' '+y(mid-half-slope*2.5)+'" class="lab-geometry-secondary"/><polyline points="'+points.map((p,i)=>x(i)+','+y(p)).join(' ')+'" class="lab-path" fill="none"/>'+points.map((p,i)=>'<circle cx="'+x(i)+'" cy="'+y(p)+'" r="4" class="lab-point"/><text x="'+clamp(x(i),77,402)+'" y="'+(y(p)+(i%2?17:-10))+'" text-anchor="middle" class="lab-price-label">'+N(p)+'</text>').join('');
  htmlAt(root,'[data-plot]',svg('收敛或发散的波段边界',g));textAt(root,'[data-out="slope"]',N(slope));htmlAt(root,'[data-stats]',stat('上沿斜率 / 点',N(slope/2))+stat('下沿斜率 / 点',N(-slope/2))+stat('起始边界间距',N(2*half))+stat('第6点时间的边界间距',N(2*(half+2.5*slope))));
  textAt(root,'[data-result]',(slope<0?'高点下降、低点抬高：边界收敛，波段空间变窄。':slope>0?'高点上升、低点下降：边界发散，双向波动扩大。':'两条边界水平，空间未发生趋势性变化。')+' 这些几何关系不能预先确认最终突破方向。');
 }
 root.addEventListener('input',e=>{if(e.target.dataset.input==='slope'){slope=+e.target.value;highlights(root,'geom',slope<0?0:slope===0?1:2);display()}});
 root.addEventListener('click',e=>{const b=e.target.closest('[data-choice="geom"]');if(b){slope=[-1,0,1][+b.dataset.num];root.querySelector('[data-input="slope"]').value=slope;highlights(root,'geom',+b.dataset.num);display()}});display();
}

// M10: explicitly separate a level crossing, completed close, and subsequent acceptance.
function breakoutMeasure(root,lab){
 const cs=lab.cases;let ix=0,ref,bar,base;
 function reset(){const c=cs[ix];ref=c.refPrice;bar=c.bar.slice();base=c.baseline}
 reset();
 root.innerHTML=(cs.length>1?choices(cs.map(c=>c.label),'m10break'):'')+'<div data-plot></div><div data-controls></div><div class="lab-stats" data-stats></div><p class="lab-result" data-result aria-live="polite"></p>';
 function controls(){
  const c=cs[ix],lo=Math.min(...c.bar,c.refPrice,...(c.prior||[]).flat())-3,hi=Math.max(...c.bar,c.refPrice,...(c.prior||[]).flat())+3;
  htmlAt(root,'[data-controls]',slider('ref','比较边界',lo,hi,ref,.05)+slider('o','突破候选开盘 O',lo,hi,bar[0],.05)+slider('h','突破候选最高 H',lo,hi,bar[1],.05)+slider('l','突破候选最低 L',lo,hi,bar[2],.05)+slider('c','突破候选收盘 C',lo,hi,bar[3],.05)+slider('base','近期参照振幅',.1,Math.max(10,base*2),base,.1));
 }
 function display(){
  const c=cs[ix],up=c.direction!=='down',sign=up?1:-1,[o,h,l,close]=bar,r=h-l,b=Math.abs(close-o),ext=up?h:l,through=sign*(ext-ref),settle=sign*(close-ref);
  const data=[...(c.prior||[]),bar];
  const constraints={o:[l,h],h:[Math.max(o,close),Infinity],l:[-Infinity,Math.min(o,close)],c:[l,h]};
  const lo=Math.min(...c.bar,c.refPrice,...(c.prior||[]).flat())-3,hi=Math.max(...c.bar,c.refPrice,...(c.prior||[]).flat())+3;
  Object.entries({ref,o,h,l,c:close,base}).forEach(([k,v])=>{let input=root.querySelector('[data-input="'+k+'"]');if(constraints[k]){input.min=Math.max(lo,constraints[k][0]);input.max=Math.min(hi,constraints[k][1])}input.value=v;textAt(root,'[data-out="'+k+'"]',N(v))});
  htmlAt(root,'[data-plot]',candleSvg(data,{levels:[{price:ref,label:'候选边界 '+N(ref)}],label:'当前候选突破相对边界的极值及收盘',showPrices:data.length===1}));
  htmlAt(root,'[data-stats]',stat('盘中越界幅度',N(Math.max(0,through)),(up?'H − 边界':'边界 − L')+' 的正值')+stat('收盘相对边界',N(settle),'正数为顺突破方向的区外收盘')+stat('实体占振幅',r?pct(b/r):'—')+stat('收盘顺向位置',r?pct(up?(close-l)/r:(h-close)/r):'—')+stat('振幅 / 近期参照',N(r/base)+' 倍'));
  const msg=through<=1e-8?'尚未严格越过所选边界；触及不等于突破。':settle<=1e-8?'盘中越界但收盘未留在边界外；不能算区外收盘。':'盘中越界，且本根收盘在外；尚待后续接受或失败。';
  textAt(root,'[data-result]',msg+' 比例只描述已完成的候选K线，不能推断成功率。');
 }
 root.addEventListener('input',e=>{let k=e.target.dataset.input,v=+e.target.value;if(k==='ref')ref=v;else if(k==='base')base=v;else{const p=['o','h','l','c'].indexOf(k);if(p<0)return;bar[p]=v}display()});
 root.addEventListener('click',e=>{const el=e.target.closest('[data-choice="m10break"]');if(el){ix=+el.dataset.num;reset();highlights(root,'m10break',ix);controls();display()}});controls();display();
}
// For an opening jump, an interval between shadows, and a gap between bodies,
// keep arithmetic and context separate. Show later test only if requested.
function gapMeasure(root,lab){
 const cs=lab.cases;let ix=0,bar,test,show=false;
 function reset(){let c=cs[ix];bar=c.bar.slice();test=c.test?c.test.slice():null;show=false}
 reset();
 root.innerHTML=(cs.length>1?choices(cs.map(c=>c.label),'m10gap'):'')+'<div data-plot></div><div data-controls></div><div data-testcontrol></div><div class="lab-stats" data-stats></div><p class="lab-result" data-result aria-live="polite"></p>';
 function controls(){
  let c=cs[ix],lo=Math.min(...c.first,...c.bar,...(c.test||[]))-3,hi=Math.max(...c.first,...c.bar,...(c.test||[]))+3;
  htmlAt(root,'[data-controls]',['O','H','L','C'].map((k,i)=>slider('p'+i,'第二根 · '+k,lo,hi,bar[i],.1)).join(''));
  htmlAt(root,'[data-testcontrol]',test?'<button type="button" class="lab-choice" data-test>显示后续测试</button><div data-testslider></div>':'');
 }
 function display(){
  const c=cs[ix],a=c.first,up=c.direction!=='down',s=up?1:-1,[o,h,l,cl]=bar;
  const edge=up?a[1]:a[2],inner=up?l:h,w=Math.max(0,s*(inner-edge));const bodyA=up?Math.max(a[0],a[3]):Math.min(a[0],a[3]),bodyB=up?Math.min(o,cl):Math.max(o,cl),bodyW=Math.max(0,s*(bodyB-bodyA));
  const lo=Math.min(...a,...c.bar,...(c.test||[]))-3,hi=Math.max(...a,...c.bar,...(c.test||[]))+3;
  const bounds=[[l,h],[Math.max(o,cl),hi],[lo,Math.min(o,cl)],[l,h]];
  bar.forEach((v,i)=>{let inp=root.querySelector('[data-input="p'+i+'"]');inp.min=bounds[i][0];inp.max=bounds[i][1];inp.value=v;textAt(root,'[data-out="p'+i+'"]',N(v))});
  let shown=show&&test,remaining=w,levels=w>1e-8?[[Math.min(edge,inner),Math.max(edge,inner),'影线间缺口']]:[];
  if(shown){
   const ex=up?test[2]:test[1];remaining=clamp(s*(ex-edge),0,w);
   const tInput=root.querySelector('[data-input="testExt"]');if(!tInput){htmlAt(root,'[data-testslider]',slider('testExt',up?'后续最低 L':'后续最高 H',up?lo:Math.max(test[0],test[3]),up?Math.min(test[0],test[3]):hi,ex,.1))}
   root.querySelector('[data-input="testExt"]').value=ex;textAt(root,'[data-out="testExt"]',N(ex))
  }else if(test)htmlAt(root,'[data-testslider]','');
  if(test)textAt(root,'[data-test]',shown?'隐藏后续测试':'显示后续测试');
  htmlAt(root,'[data-plot]',candleSvg([a,bar,...(shown?[test]:[])],{levels,labels:shown?['参照','第二根','后续测试']:['参照','第二根'],label:'缺口几何与后续极值测试'}));
  htmlAt(root,'[data-stats]',stat('开盘相对参照收盘',N(o-a[3]),'O₂ − C₁；相邻时段才称开盘跳空')+stat('顺向影线间空隙',N(w),'按 H/L 区间')+stat('顺向实体间空隙',N(bodyW),'按两根实体边界')+(shown?stat('仍未被后续极值触及的宽度',N(remaining),'仅按单根后续极值几何测量'):''));
  let msg=w>1e-8?'两根影线价格区间在所选方向完全分离。':bodyW>1e-8?'影线区间无严格缺口，但实体在所选方向分离。':'所选方向没有严格价格区间缺口或实体空隙。';
  if(shown&&w>1e-8)msg+=remaining<=1e-8?' 后续极值已到达另一边界，几何上完整回补。':remaining>=w-1e-8?' 后续极值尚未进入原缺口内部。':' 后续极值进入缺口，尚未到达另一边界。';
  textAt(root,'[data-result]',msg+' 极值到达不代表区间内每个价格实际成交；缺口类型与走势仍要结合背景。');
 }
 root.addEventListener('input',e=>{let k=e.target.dataset.input,v=+e.target.value;if(k==='testExt'){if(test)test[cs[ix].direction==='down'?1:2]=v}else if(k?.startsWith('p'))bar[+k.slice(1)]=v;else return;display()});
 root.addEventListener('click',e=>{const el=e.target.closest('button');if(!el)return;if(el.dataset.choice==='m10gap'){ix=+el.dataset.num;reset();highlights(root,'m10gap',ix);controls();display()}else if(el.hasAttribute('data-test')){show=!show;display()}});controls();display();
}
// Conditional price projection—not a prediction, a time target or an order.
function projection(root,lab){
 const cs=lab.cases;let ix=0,a,b,c;
 function reset(){const x=cs[ix];a=x.a;b=x.b;c=x.c??b}
 reset();
 root.innerHTML=(cs.length>1?choices(cs.map(c=>c.label),'m10proj'):'')+'<div data-plot></div><div data-controls></div><div class="lab-stats" data-stats></div><p class="lab-result" data-result aria-live="polite"></p>';
 function controls(){
  const x=cs[ix],span=Math.max(Math.abs(x.b-x.a),Math.abs((x.c??x.b)-x.a),2),lo=Math.min(x.a,x.b,x.c??x.b)-span,hi=Math.max(x.a,x.b,x.c??x.b)+span;
  let names=x.mode==='leg'?['A · 第一段起点','B · 第一段终点','C · 第二段起点']:x.mode==='range'?['区间下沿 L','区间上沿 U']:['原推动起点 A','缺口中点 M'];
  htmlAt(root,'[data-controls]',names.map((n,i)=>slider(['a','b','c'][i],n,lo,hi,[a,b,c][i],.5)).join(''));
 }
 function display(){
  const x=cs[ix],dir=x.direction==='down'?-1:1,range=x.mode==='range',gap=x.mode==='gap';let target,base,measure,delta;
  if(range){measure=b-a;base=dir>0?b:a;delta=dir*measure;target=base+delta}
  else if(gap){measure=b-a;base=b;delta=measure;target=base+delta}
  else{measure=b-a;base=c;delta=measure;target=base+delta}
  const labels=range?['L','U']:gap?['A','M']:['A','B','C'];
  const vals=range||gap?[a,b]:[a,b,c],domain=vals.concat([target,base]);
  const {y,grid}=scale(domain),x0=105,x1=215,x2=329;
  let g=grid;
  if(range){
   g+='<rect x="66" y="'+y(b)+'" width="190" height="'+(y(a)-y(b))+'" class="lab-zone"/><path d="M66 '+y(a)+' H256 M66 '+y(b)+' H256" class="lab-reference"/><path d="M84 '+y(a)+' L128 '+y(b)+' L171 '+y(a)+' L215 '+y(b)+'" class="lab-path"/>';
   g+='<text x="72" y="'+(y(a)+15)+'" class="lab-price-label">L '+N(a)+'</text><text x="72" y="'+(y(b)-7)+'" class="lab-price-label">U '+N(b)+'</text>';
  }else {
   const pts=gap?[[x0,a],[x1,b]]:[[x0,a],[x1,b],[x2-50,c]];
   g+='<polyline fill="none" class="lab-path" points="'+pts.map(([px,p])=>px+','+y(p)).join(' ')+'"/>';
   pts.forEach(([px,p],i)=>g+='<circle cx="'+px+'" cy="'+y(p)+'" r="4" class="lab-point"/><text x="'+px+'" y="'+Math.max(13,y(p)-9)+'" text-anchor="middle" class="lab-price-label">'+labels[i]+' '+N(p)+'</text>');
   if(gap)g+='<line x1="58" y1="'+y(b)+'" x2="390" y2="'+y(b)+'" class="lab-reference"/>';
  }
  const near=y(base),far=y(target);g+='<path d="M '+(x2-9)+' '+near+' H '+(x2+9)+' M '+x2+' '+near+' V '+far+' M '+(x2-9)+' '+far+' H '+(x2+9)+'" class="lab-geometry-secondary"/><line x1="290" y1="'+far+'" x2="422" y2="'+far+'" class="lab-reference"/><text x="419" y="'+Math.max(12,far-8)+'" text-anchor="end" class="lab-level-label">目标参照 '+N(target)+'</text>';
  htmlAt(root,'[data-plot]',svg('在既有结构上投影相同的价格位移',g));
  for(const [k,v] of Object.entries({a,b,c})){let inp=root.querySelector('[data-input="'+k+'"]');if(!inp)continue;if(range&&k==='a')inp.max=b-.5;if(range&&k==='b')inp.min=a+.5;inp.value=v;textAt(root,'[data-out="'+k+'"]',N(v))}
  htmlAt(root,'[data-stats]',stat(range?'区间高度':gap?'起点至缺口中点的有向距离':'第一段有向位移',N(measure))+stat('投影起点',N(base))+stat('投影价格变化',N(delta))+stat('算术目标参照',N(target),range?(dir>0?'U + (U − L)':'L − (U − L)'):gap?'2 × M − A':'C + (B − A)'));
  textAt(root,'[data-result]',(measure===0?'所选两点没有价格距离，无法给出有意义的幅度投影。':range?'区间高度按当前边界与方向向外镜像。':gap?'假设缺口中点位于整段运动半程，投影相同的有向距离。':'从第二段起点复制第一段有向位移，不规定经过时间。')+' 这只是条件成立时的算术参照，尚需判断结构是否仍有效；目标可能不达或超过。');
 }
 root.addEventListener('input',e=>{let k=e.target.dataset.input,v=+e.target.value;if(k==='a')a=v;else if(k==='b')b=v;else if(k==='c')c=v;else return;display()});
 root.addEventListener('click',e=>{const el=e.target.closest('[data-choice="m10proj"]');if(el){ix=+el.dataset.num;reset();highlights(root,'m10proj',ix);controls();display()}});controls();display();
}

// Multi-timeframe aggregation: derive both panes from the SAME visible data, without future OHLC.
function multiScale(root,lab){
 const cs=lab.cases||[{label:'观察样本',bars:lab.bars}],groups=lab.groups||[3,6];let ix=0,g=groups[0],n=lab.start||cs[0].bars.length;
 root.innerHTML=(cs.length>1?choices(cs.map(c=>c.label),'sample'):'')+
  choices(groups.map(v=>v*5+'分钟'),'group',0)+'<div class="lab-dual"><div><h4>已形成的5分钟K线</h4><div data-small></div></div><div><h4 data-htf>15分钟聚合</h4><div data-big></div></div></div><div data-controls></div><div class="lab-stats" data-stats></div><p class="lab-result" data-result aria-live="polite"></p>';
 function controls(){htmlAt(root,'[data-controls]',slider('count','已完成5分钟K线根数',1,cs[ix].bars.length,n))}
 function display(){
  const c=cs[ix],bars=c.bars.slice(0,n),big=[],labels=[],complete=Math.floor(n/g),rest=n%g;
  for(let j=0;j<n;j+=g){
   let z=bars.slice(j,j+g);big.push([z[0][0],Math.max(...z.map(b=>b[1])),Math.min(...z.map(b=>b[2])),z.at(-1)[3]]);
   labels.push(z.length<g?'形成中':String(j/g+1));
  }
  let [lo,hi]=minmax(bars.flat()),pad=Math.max((hi-lo)*.13,.3),fixed=[lo-pad,hi+pad];
  htmlAt(root,'[data-small]',candleSvg(bars,{fixed,labels:bars.map((_,j)=>String(j+1)),label:'已完成的小周期K线'}));
  htmlAt(root,'[data-big]',candleSvg(big,{fixed,labels,label:'聚合后的大周期K线，末根可能尚未完成'}));
  textAt(root,'[data-htf]',(g*5)+'分钟聚合（'+complete+'根已完成）');textAt(root,'[data-out="count"]',n+' / '+c.bars.length);
  const [o,h,l,close]=big.at(-1);
  htmlAt(root,'[data-stats]',stat('已完成大周期',complete)+stat('末根大周期状态',rest?'形成中 '+rest+'/'+g:'已完成')+stat('末根 O',N(o))+stat('末根 H',N(h))+stat('末根 L',N(l))+stat(rest?'暂时 C':'最终 C',N(close)));
  let step=(c.steps||[]).find(s=>s.upto===n&&(!s.group||s.group===g));
  textAt(root,'[data-result]',(rest?'末根仅聚合当前已形成的 '+rest+' 根小周期，尚不能使用最终大周期收盘。':'当前恰好位于大周期收盘边界。')+' '+(step?.note||(n===c.bars.length?c.note||'':'用相同终止时点分别判断两个尺度的结构。')));
 }
 root.addEventListener('input',e=>{if(e.target.dataset.input==='count'){n=+e.target.value;display()}});
 root.addEventListener('click',e=>{const b=e.target.closest('button[data-choice]');if(!b)return;if(b.dataset.choice==='sample'){ix=+b.dataset.num;n=clamp(lab.start||cs[ix].bars.length,1,cs[ix].bars.length);highlights(root,'sample',ix);controls()}else if(b.dataset.choice==='group'){g=groups[+b.dataset.num];highlights(root,'group',+b.dataset.num)}else return;display()});controls();display();
}
// Auxiliary data: volume without order identity; signed benchmark returns and unsigned TR.
function auxiliary(root,lab){
 const mode=lab.mode;
 if(mode==='volume'){
  const bars=lab.bars,base=lab.baseline;let vol=lab.volume;
  root.innerHTML='<div data-plot></div><div data-volume></div>'+slider('volume','末根成交量',0,base*4,vol,100)+'<div class="lab-stats" data-stats></div><p class="lab-result" data-result></p>';
  function draw(){
   htmlAt(root,'[data-plot]',candleSvg(bars,{label:'价格路径（不随成交量改变）'}));
   let scaleV=Math.max(vol,base,1),x=[102,252],width=64,body='';
   [base,vol].forEach((v,i)=>{let h=v/scaleV*100;body+='<rect x="'+x[i]+'" y="'+(122-h)+'" width="'+width+'" height="'+h+'" class="'+(i?'lab-relative-current':'lab-relative-base')+'"/><text x="'+(x[i]+width/2)+'" y="142" class="lab-axis" text-anchor="middle">'+(i?'末根成交量':'近期代表值')+'</text><text x="'+(x[i]+width/2)+'" y="'+Math.max(13,118-h)+'" class="lab-price-label" text-anchor="middle">'+N(v)+'</text>'});
   htmlAt(root,'[data-volume]',svg('成交量参照',body,154));textAt(root,'[data-out="volume"]',N(vol));
   htmlAt(root,'[data-stats]',stat('成交量倍数',N(vol/base)+'倍')+stat('末根收盘',N(bars.at(-1)[3])));textAt(root,'[data-result]','成交量改变，价格路径未变。每笔成交均有买卖双方，高成交量本身不识别主动方向、账户身份或未来价格。');
  }
  root.addEventListener('input',e=>{if(e.target.dataset.input==='volume'){vol=+e.target.value;draw()}});draw();
 }else if(mode==='relative'){
  const a0=lab.asset[0],b0=lab.benchmark[0];let a=lab.asset[1],b=lab.benchmark[1];
  root.innerHTML='<div data-plot></div>'+slider('a','标的末价',a0*.5,a0*1.5,a,.5)+slider('b','基准末值',b0*.5,b0*1.5,b,1)+'<div class="lab-stats" data-stats></div><p class="lab-result" data-result></p>';
  function draw(){
   const an=100*a/a0,bn=100*b/b0,r0=a0/b0,r1=a/b,r=r1/r0-1;
   const {y,grid}=scale([100,an,bn]);let g=grid;
   for(const [v,cl,label] of [[an,'lab-path','标的'],[bn,'lab-geometry-secondary','基准']])g+='<path d="M 90 '+y(100)+' L 352 '+y(v)+'" class="'+cl+'" fill="none"/><text x="358" y="'+Math.max(15,Math.min(224,y(v)+(label==='标的'?-7:14)))+'" class="lab-price-label">'+label+'</text>';
   htmlAt(root,'[data-plot]',svg('起始值标准化为100后的表现',g));textAt(root,'[data-out="a"]',N(a));textAt(root,'[data-out="b"]',N(b));
   htmlAt(root,'[data-stats]',stat('标的价格收益率',pct(a/a0-1))+stat('基准价格收益率',pct(b/b0-1))+stat('初始比值 A/B',r0.toFixed(4))+stat('最新比值 A/B',r1.toFixed(4))+stat('相对比值变化',pct(r)));
   textAt(root,'[data-result]',(r>0?'标的相对基准表现较强。':r<0?'标的相对基准表现较弱。':'标的与基准的价格收益率相同。')+' 这是相对表现，不等于标的自身上涨，也不是相对强弱指数RSI。');
  }
  root.addEventListener('input',e=>{let k=e.target.dataset.input;if(k==='a')a=+e.target.value;else if(k==='b')b=+e.target.value;else return;draw()});draw();
 }else{
  const bar=lab.bar,[o,h,l,c]=bar;let prior=lab.previousClose;const mn=Math.min(prior,l)-5,mx=Math.max(prior,h)+5;
  root.innerHTML='<div data-plot></div>'+slider('prior','上一根收盘价',mn,mx,prior,.5)+'<div class="lab-stats" data-stats></div><p class="lab-result" data-result></p>';
  function draw(){
   let tr=Math.max(h-l,Math.abs(h-prior),Math.abs(l-prior));htmlAt(root,'[data-plot]',candleSvg([bar],{levels:[{price:prior,label:'前收盘 '+N(prior)}],fixed:[mn-1,mx+1],showPrices:true,label:'当前K线与前收盘'}));
   textAt(root,'[data-out="prior"]',N(prior));htmlAt(root,'[data-stats]',stat('H − L',N(h-l))+stat('|H − 前收|',N(Math.abs(h-prior)))+stat('|L − 前收|',N(Math.abs(l-prior)))+stat('真实振幅 TR',N(tr)));
   textAt(root,'[data-result]','前收盘'+(prior>=l&&prior<=h?'在当前振幅内，TR等于H−L。':'在当前振幅外，TR包含此前收盘与当前价格的距离。')+' TR不带涨跌方向。');
  }
  root.addEventListener('input',e=>{if(e.target.dataset.input==='prior'){prior=+e.target.value;draw()}});draw();
 }
}

// Intraday opening ranges: chosen duration is fixed before tracking later price.
function openingRange(root,lab){
 const cs=lab.cases;let ix=0,n=lab.start,k=lab.window;const period=lab.period||5;
 root.innerHTML=(cs.length>1?choices(cs.map(c=>c.label),'openCase'):'')+'<div data-plot></div><div data-controls></div><div class="lab-stats" data-stats></div><p class="lab-result" data-result aria-live="polite"></p>';
 function controls(){htmlAt(root,'[data-controls]',slider('window','开盘区间包含K线数',1,Math.min(12,cs[ix].bars.length-1),k)+slider('count','已完成K线',1,cs[ix].bars.length,n))}
 function timeLabel(i){let m=570+(i+1)*period;return Math.floor(m/60)+':'+String(m%60).padStart(2,'0')}
 function display(){
  const c=cs[ix],bars=c.bars.slice(0,n),ref=bars.slice(0,Math.min(n,k)),hi=Math.max(...ref.map(b=>b[1])),lo=Math.min(...ref.map(b=>b[2])),now=bars.at(-1),locked=n>=k,post=locked?bars.slice(k):[];
  const highBreaks=post.filter(b=>b[3]>hi).length,lowBreaks=post.filter(b=>b[3]<lo).length;
  htmlAt(root,'[data-plot]',candleSvg(bars,{compactLabels:true,labels:bars.map((_,i)=>timeLabel(i)),rangeBoxes:[{from:1,to:Math.min(n,k),high:hi,low:lo,label:locked?'开盘区间':'形成中'}],levels:locked?[{price:hi,hideLabel:true},{price:lo,hideLabel:true}]:[],label:'开盘区间形成、冻结与随后测试'}));textAt(root,'[data-out="window"]',k+' 根 / '+k*period+' 分钟');textAt(root,'[data-out="count"]',n+' / '+c.bars.length+' · '+timeLabel(n-1));
  htmlAt(root,'[data-stats]',stat(locked?'固定区间上沿':'当前暂定上沿',N(hi))+stat(locked?'固定区间下沿':'当前暂定下沿',N(lo))+stat('区间宽度',N(hi-lo))+stat('区间锁定状态',locked?'已完整形成':'尚未结束')+stat('区间后收盘越过上沿',locked?highBreaks:'—')+stat('区间后收盘越过下沿',locked?lowBreaks:'—'));
  textAt(root,'[data-result]',!locked?'定义的开盘时长尚未结束；上下沿只能暂定，不能把形成期内的新高称为固定区间突破。':n===k?'观察窗口刚结束，边界从这一刻开始锁定。':now[3]>hi?'当前收在固定区间上方，后续是否持续仍待观察。':now[3]<lo?'当前收在固定区间下方，后续是否持续仍待观察。':now[1]>hi||now[2]<lo?'当根极值越过边界，但收盘在区内。':'当前收盘仍在最初的固定区间内。');
 }
 root.addEventListener('input',e=>{const d=e.target.dataset.input;if(d==='window')k=+e.target.value;else if(d==='count')n=+e.target.value;else return;display()});root.addEventListener('click',e=>{const b=e.target.closest('[data-choice="openCase"]');if(b){ix=+b.dataset.num;k=clamp(lab.window,1,Math.min(12,cs[ix].bars.length-1));n=clamp(lab.start,1,cs[ix].bars.length);highlights(root,'openCase',ix);controls();display()}});controls();display();
}
function intradayReplay(root,lab){
 const cs=lab.cases;let ix=0,n=lab.start||3;const period=lab.period||30;
 root.innerHTML=choices(cs.map(c=>c.label),'dayCase')+'<div data-plot></div><div data-controls></div><div class="lab-stats" data-stats></div><p class="lab-result" data-result aria-live="polite"></p>';
 const ts=i=>{const t=570+(i+1)*period;return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')};
 function controls(){htmlAt(root,'[data-controls]',slider('count','已完成时段',1,cs[ix].bars.length,n))}
 function display(){const c=cs[ix],bars=c.bars.slice(0,n),o=bars[0][0],h=Math.max(...bars.map(b=>b[1])),lo=Math.min(...bars.map(b=>b[2])),close=bars.at(-1)[3],sum=bars.slice(1).reduce((s,b,i)=>s+Math.abs(b[3]-bars[i][3]),Math.abs(bars[0][3]-o));
  let levels=[{price:o,label:'今日开盘 '+N(o)},...(c.levels||[])];htmlAt(root,'[data-plot]',candleSvg(bars,{compactLabels:true,labels:bars.map((_,i)=>ts(i)),levels,label:'日内时段逐根揭示'}));textAt(root,'[data-out="count"]',n+' / '+c.bars.length+' · '+ts(n-1));
  htmlAt(root,'[data-stats]',stat('今日开盘',N(o))+stat('截至当前最高价',N(h))+stat('截至当前最低价',N(lo))+stat('当前收盘 − 今日开盘',N(close-o))+stat('收盘路径效率',sum?pct(Math.abs(close-o)/sum):'—','从开盘起计算')+stat('当前收盘位置',h>lo?pct((close-lo)/(h-lo)):'—','相对截至当前全天高低'));
  const t=570+n*period,phase=t<=600?'开盘阶段':t<=690?'上午':t<=840?'午间/午后早段':'尾盘';
  const note=(c.steps||[]).find(s=>s.upto===n)?.note;textAt(root,'[data-result]',phase+' · '+(note||(n===c.bars.length?c.note:'当前图仅截至 '+ts(n-1)+'，日型可能随着后续走势变化。')));
 }
 root.addEventListener('input',e=>{if(e.target.dataset.input==='count'){n=+e.target.value;display()}});root.addEventListener('click',e=>{const b=e.target.closest('[data-choice="dayCase"]');if(b){ix=+b.dataset.num;n=clamp(lab.start||3,1,cs[ix].bars.length);highlights(root,'dayCase',ix);controls();display()}});controls();display();
}

// M14 course exercises: fixed teaching contexts, never submissions to any broker.
// Price geometry before probabilities, costs and execution.
function entryGeometry(root,lab){
 const cs=lab.cases;let ix=0,entry,stop,target;
 function reset(){let c=cs[ix];entry=c.entry;stop=c.stop;target=c.target}reset();
 root.innerHTML=(cs.length>1?choices(cs.map(c=>c.label),'geo14'):'')+'<div data-plot></div><div data-controls></div><div class="lab-stats" data-stats></div><p class="lab-result" data-result aria-live="polite"></p>';
 function controls(){let c=cs[ix],lo=Math.min(...c.points,c.entry,c.stop,c.target)-2,hi=Math.max(...c.points,c.entry,c.stop,c.target)+2;
 htmlAt(root,'[data-controls]',slider('entry','假设成交位置',lo,hi,entry,.1)+slider('stop','假设失效位置',lo,hi,stop,.1)+slider('target','候选目标位置',lo,hi,target,.1))}
 function display(){const c=cs[ix],sign=c.direction==='down'?-1:1,r=sign*(entry-stop),reward=sign*(target-entry);
 const {y,grid}=scale(c.points.concat([entry,stop,target])),x=i=>58+i*225/Math.max(c.points.length-1,1),poly=c.points.map((p,i)=>x(i)+','+y(p)).join(' ');
 let g=grid+'<polyline class="lab-path" fill="none" points="'+poly+'"/>';
 for(let [p,cl] of [[entry,'假设成交'],[stop,'失效参照'],[target,'候选目标']])g+='<path d="M 285 '+y(p)+' H 420" class="lab-reference"/><text x="418" y="'+Math.max(13,y(p)-6)+'" text-anchor="end" class="lab-level-label">'+cl+' '+N(p)+'</text>';
 if(r>0)g+='<rect x="300" y="'+Math.min(y(entry),y(stop))+'" width="26" height="'+Math.abs(y(entry)-y(stop))+'" class="lab-relative-base"/>';
 if(reward>0)g+='<rect x="335" y="'+Math.min(y(entry),y(target))+'" width="26" height="'+Math.abs(y(entry)-y(target))+'" class="lab-relative-current"/>';
 htmlAt(root,'[data-plot]',svg('已知价格路径与后续条件性价格距离',g));Object.entries({entry,stop,target}).forEach(([k,v])=>textAt(root,'[data-out="'+k+'"]',N(v)));
 htmlAt(root,'[data-stats]',stat('方向',sign>0?'向上假设':'向下假设')+stat('计划风险价格距离',r>0?N(r):'位置无效')+stat('候选收益价格距离',reward>0?N(reward):'位置无效')+stat('收益距离 / 风险距离',r>0&&reward>0?N(reward/r)+' 倍':'—','未计费用或滑点'));
 textAt(root,'[data-result]',r<=0||reward<=0?'相对该方向，所选失效或目标位置不构成这个假设的正风险/收益距离。几何关系不成立。':'改变假设成交价会改变两个距离；此处只展示价格几何，不表示成交、止损价格有保证、胜率或期望收益。');
 }
 root.addEventListener('input',e=>{let k=e.target.dataset.input,v=+e.target.value;if(k==='entry')entry=v;else if(k==='stop')stop=v;else if(k==='target')target=v;else return;display()});
 root.addEventListener('click',e=>{let z=e.target.closest('[data-choice="geo14"]');if(z){ix=+z.dataset.num;reset();highlights(root,'geo14',ix);controls();display()}});controls();display();
}
// A deliberately simple one-unit example: trigger uses last sale; matching uses
// visible bid/ask in each scripted snapshot. No order queue, no actual execution.
function orderPath(root,lab){
 const cs=lab.cases,kinds=['市价','限价','止损市价','止损限价'];let ix=0,kind=lab.kind??2,n=lab.start||1;
 root.innerHTML=(cs.length>1?choices(cs.map(c=>c.label),'ordercase'):'')+choices(kinds,'ordertype',kind)+'<div data-plot></div><div data-controls></div><div class="lab-stats" data-stats></div><div data-table></div><p class="lab-result" data-result aria-live="polite"></p>';
 function controls(){let c=cs[ix];htmlAt(root,'[data-controls]',slider('count','逐步显示报价快照',1,c.rows.length,n))}
 function display(){
  const c=cs[ix],buy=c.side==='buy',dir=buy?1:-1,rows=c.rows.slice(0,n),isStop=kind>=2,isLimit=kind===1||kind===3,stop=c.stop,limit=kind===3?c.stopLimit:c.limit;
  let armed=!isStop,triggerStep=-1,matched=-1,fill=NaN,states=[];
  for(let i=0;i<rows.length;i++){
   let [last,bid,ask]=rows[i],quote=buy?ask:bid,valid=Number.isFinite(quote);
   if(matched!==-1){states.push('示例已结束');continue}
   if(!armed&&Number.isFinite(last)&&(buy?last>=stop:last<=stop)){armed=true;triggerStep=i}
   if(!armed){states.push('未触发');continue}
   if(valid&&(!isLimit||(buy?quote<=limit:quote>=limit))){matched=i;fill=quote;states.push(i===triggerStep?'触发，并按示例报价成交':'按示例报价成交')}
   else states.push(!valid?'无可见报价，等待':isLimit?'已生效但报价不符合限价':'等待下一报价');
  }
  const shown=rows.map(r=>r[0]).filter(Number.isFinite);
  let lev=[];if(isStop)lev.push({price:stop,label:'触发价 '+N(stop)});if(isLimit)lev.push({price:limit,label:'限价 '+N(limit)});
  if(matched!==-1)lev.push({price:fill,label:'示例成交 '+N(fill)});
  htmlAt(root,'[data-plot]',pathSvg(shown.length?shown:[c.anchor],{levels:lev,label:'已揭示最后成交价路径；无报价快照仅见表格'}));
  textAt(root,'[data-out="count"]',n+' / '+c.rows.length);
  htmlAt(root,'[data-stats]',stat('示例方向',buy?'买入':'卖出')+stat('触发条件',isStop?(buy?'末笔 ≥ ':'末笔 ≤ ')+N(stop):'立即生效')+stat('价格约束',isLimit?(buy?'报价 ≤ ':'报价 ≥ ')+N(limit):'无指定限价')+stat('示例状态',matched>=0?'第 '+(matched+1)+' 步成交':armed?'已生效，尚未成交':'尚未触发')+stat('示例成交价格',Number.isFinite(fill)?N(fill):'—')+(isStop&&!isLimit&&Number.isFinite(fill)?stat('相对触发价的不利位移',N(dir*(fill-stop)),'正为更不利；有利时为负'):''));
  htmlAt(root,'[data-table]','<table class="lab-book"><thead><tr><th>报价步</th><th>末笔</th><th>买价</th><th>卖价</th><th>示例状态</th></tr></thead><tbody>'+rows.map((r,i)=>'<tr><td>'+String(i+1)+'</td>'+r.map(v=>'<td>'+N(v)+'</td>').join('')+'<td>'+E(states[i])+'</td></tr>').join('')+'</tbody></table>');
  textAt(root,'[data-result]',(matched>=0?'按这组报价及一单位可立即匹配的假设得到示例成交。':armed?'条件已生效，但这组可见报价尚未给出合格匹配。':'指定触发条件尚未达到。')+' 此处约定末笔触发、同一快照按对手报价匹配且数量足够；现实还受延迟、排队、深度、停牌、券商触发规则影响。');
 }
 root.addEventListener('input',e=>{if(e.target.dataset.input==='count'){n=+e.target.value;display()}});
 root.addEventListener('click',e=>{let z=e.target.closest('button');if(!z)return;if(z.dataset.choice==='ordercase'){ix=+z.dataset.num;n=clamp(lab.start||1,1,cs[ix].rows.length);highlights(root,'ordercase',ix);controls();display()}else if(z.dataset.choice==='ordertype'){kind=+z.dataset.num;highlights(root,'ordertype',kind);display()}});
 n=clamp(n,1,cs[ix].rows.length);controls();display();
}
// Use discrete revealed points; no OHLC intrabar sequencing assumptions.
// For the structural mode update only on explicit previously confirmable anchors.
function trailingPath(root,lab){
 const cs=lab.cases;let ix=0,mode=lab.mode??0,n=lab.start||1,dist=cs[0].distance,percent=cs[0].percent||2;
 root.innerHTML=(cs.length>1?choices(cs.map(c=>c.label),'trailcase'):'')+choices(['固定价格距离','百分比距离','已确认结构'],'trailmode',mode)+'<div data-plot></div><div data-controls></div><div class="lab-stats" data-stats></div><p class="lab-result" data-result aria-live="polite"></p>';
 function controls(){let c=cs[ix];htmlAt(root,'[data-controls]',slider('count','逐步揭示价格',1,c.points.length,n)+(mode===0?slider('dist','固定价格距离',.5,Math.max(20,c.distance*2),dist,.5):mode===1?slider('pct','距离百分比',.5,20,percent,.5):''))}
 function display(){
  const c=cs[ix],long=c.direction!=='down',sgn=long?1:-1,points=c.points.slice(0,n),entry=points[0];
  let best=entry,cap=mode===2?c.initialStop:entry-sgn*(mode===0?dist:entry*percent/100),stops=[cap],hit=-1,hitStop=NaN,anchors=[];
  for(let i=1;i<points.length;i++){
   let p=points[i];
   if(hit>=0){stops.push(cap);continue}
   if(sgn*(p-cap)<=0){hit=i;hitStop=cap;stops.push(cap);continue}
   best=long?Math.max(best,p):Math.min(best,p);
   if(mode===2){
    for(let a of (c.anchors||[]).filter(a=>a.known===i+1)){let candidate=a.price-sgn*(c.buffer||0);if(sgn*(candidate-cap)>0&&sgn*(p-candidate)>0){cap=candidate;anchors.push({index:i,price:cap});}}
   }else{let next=best-sgn*(mode===0?dist:best*percent/100);cap=long?Math.max(cap,next):Math.min(cap,next)}
   stops.push(cap);
  }
  const {y,grid}=scale(points.concat(stops)),x=i=>58+i*360/Math.max(1,points.length-1);
  let g=grid;g+='<polyline fill="none" class="lab-path" points="'+points.map((p,i)=>x(i)+','+y(p)).join(' ')+'"/>';
  let path='M '+x(0)+' '+y(stops[0]);for(let i=1;i<stops.length;i++)path+=' H '+x(i)+' V '+y(stops[i]);
  g+='<path d="'+path+'" class="lab-geometry-secondary"/>';
  for(let a of anchors)g+='<circle cx="'+x(a.index)+'" cy="'+y(a.price)+'" r="4" class="lab-ema-point"/>';
  if(hit>=0)g+='<circle cx="'+x(hit)+'" cy="'+y(points[hit])+'" r="5" class="lab-point"/><text x="'+clamp(x(hit),80,390)+'" y="'+Math.max(12,y(points[hit])-12)+'" text-anchor="middle" class="lab-price-label">触发 '+N(points[hit])+'</text>';
  else g+='<circle cx="'+x(n-1)+'" cy="'+y(points[n-1])+'" r="4" class="lab-point"/>';
  htmlAt(root,'[data-plot]',svg('价格路径和不向不利方向移动的停止参照',g));textAt(root,'[data-out="count"]',n+' / '+c.points.length);textAt(root,'[data-out="dist"]',N(dist));textAt(root,'[data-out="pct"]',N(percent)+'%');
  htmlAt(root,'[data-stats]',stat('初始假设价格',N(entry))+stat('当前可见价格',N(points.at(-1)))+stat('当前或最后停止参照',N(cap))+stat('触发状态',hit<0?'尚无已观察触发':'第 '+(hit+1)+' 步触发')+stat('触发时的价格与参照',hit<0?'—':N(points[hit])+' / '+N(hitStop),'不是确定成交价'));
  textAt(root,'[data-result]',(mode===2?'结构参照只在标明确认的价格步更新，并且只能向更有利于降低原风险的一侧移动。':'顺向极值更新时移动参照，价格逆向波动时不撤回。')+(hit>=0?' 已触发，停止参照冻结；随后价格只是事后路径，不代表此后仍持有。':' 本例尚未出现触发。')+' 离散价格点不是逐笔成交还原，也不保证实际执行价。');
 }
 root.addEventListener('input',e=>{let k=e.target.dataset.input,v=+e.target.value;if(k==='count')n=v;else if(k==='dist')dist=v;else if(k==='pct')percent=v;else return;display()});
 root.addEventListener('click',e=>{let b=e.target.closest('button');if(!b)return;if(b.dataset.choice==='trailcase'){ix=+b.dataset.num;n=clamp(lab.start||1,1,cs[ix].points.length);dist=cs[ix].distance;percent=cs[ix].percent||2;highlights(root,'trailcase',ix);controls();display()}else if(b.dataset.choice==='trailmode'){mode=+b.dataset.num;highlights(root,'trailmode',mode);controls();display()}});
 n=clamp(n,1,cs[ix].points.length);controls();display();
}
// Unit count / weighted exit arithmetic, only preset hypothetical examples.
function exitSplit(root,lab){
 const c=lab;let firstN=c.firstN,restPrice=c.rest;
 root.innerHTML='<div data-plot></div>'+slider('firstN','第一部分数量',0,c.units,firstN)+slider('rest','剩余部分的假设退出价',c.minRest,c.maxRest,restPrice,.5)+'<div class="lab-stats" data-stats></div><p class="lab-result" data-result aria-live="polite"></p>';
 function display(){
  const n=c.units,remain=n-firstN,dir=c.direction==='down'?-1:1,p1=dir*(c.firstPrice-c.entry)*firstN,p2=dir*(restPrice-c.entry)*remain,total=p1+p2,avg=(firstN*c.firstPrice+remain*restPrice)/n;
  htmlAt(root,'[data-plot]',pathSvg([c.entry,c.firstPrice,restPrice],{marks:[{index:0,label:'初始'},{index:1,label:'第一部分'},{index:2,label:'剩余部分'}],levels:[{price:c.entry,label:'初始价格'}],label:'两个假设退出位置'}));
  textAt(root,'[data-out="firstN"]',firstN+' / '+n);textAt(root,'[data-out="rest"]',N(restPrice));
  htmlAt(root,'[data-stats]',stat('第一部分数量 / 毛结果',firstN+' / '+N(p1))+stat('剩余数量 / 毛结果',remain+' / '+N(p2))+stat('全部假设退出均价',N(avg),'数量加权')+stat('全部毛结果',N(total),'未计手续费与执行差异')+stat('若全部到最后价格',N(dir*(restPrice-c.entry)*n)));
  textAt(root,'[data-result]','分批退出锁定一部分假设结果，同时减少后续涨跌影响；若后续更有利，减少了该部分的潜在收益，若后续反向，减少了该部分暴露。数字仅针对既定例子的假设成交。');
 }
 root.addEventListener('input',e=>{let k=e.target.dataset.input,v=+e.target.value;if(k==='firstN')firstN=v;else if(k==='rest')restPrice=v;else return;display()});display();
}
// Risk arithmetic in fixed study cases; no account fields, no trade suggestions.
function sizeLab(root,lab){
 const cs=lab.cases;let ix=0,d=cs[0].distance,stress=cs[0].stress;
 root.innerHTML=(cs.length>1?choices(cs.map(c=>c.label),'sizecase'):'')+'<div data-plot></div><div data-controls></div><div class="lab-stats" data-stats></div><p class="lab-result" data-result aria-live="polite"></p>';
 function controls(){let c=cs[ix];htmlAt(root,'[data-controls]',slider('distance','计划不利变动 ('+c.unitLabel+')',c.step,c.maxDistance,d,c.step)+slider('stress','额外不利变动 ('+c.unitLabel+')',0,c.maxStress,stress,c.step))}
 function display(){
  const c=cs[ix],r=d*c.pointValue+c.costPerUnit,max=c.budget/(r||Infinity),whole=Math.floor(max+1e-8),risk=whole*r,worst=whole*((d+stress)*c.pointValue+c.costPerUnit);
  const len=345,maxv=Math.max(c.budget,risk,worst,1),scaleX=v=>65+v*len/maxv;
  let g='';
  for(let [i,v,txt,cl] of [[0,c.budget,'预设学习预算','lab-relative-base'],[1,risk,'整数上界对应计划风险','lab-relative-current'],[2,worst,'额外不利变动后','lab-relative-base']]){
   let y=40+i*65;g+='<text x="65" y="'+(y-7)+'" class="lab-price-label">'+txt+'</text><rect x="65" y="'+y+'" width="'+(scaleX(v)-65)+'" height="23" rx="4" class="'+cl+'"/><text x="'+Math.min(417,scaleX(v)+4)+'" y="'+(y+17)+'" class="lab-price-label">'+N(v)+'</text>';
  }
  htmlAt(root,'[data-plot]',svg('计划风险预算与不利情景对照',g,236));textAt(root,'[data-out="distance"]',N(d));textAt(root,'[data-out="stress"]',N(stress));
  htmlAt(root,'[data-stats]',stat('预设预算',N(c.budget))+stat('每单位计划损失估计',N(r),N(d)+' × '+N(c.pointValue)+' + '+N(c.costPerUnit))+stat('预算 / 单位风险',N(max), '算术上界（未整数化）')+stat('整单位理论上界',whole+' '+c.quantityLabel)+stat('对应计划风险',N(risk))+stat('额外不利变动情景',N(worst)));
  textAt(root,'[data-result]',(whole===0?'在给定假设内，一整个单位已超过预算，因此整单位数量上界为0。':'按假设预算除以单位计划损失、向下取整。')+' 这不是实际仓位建议，也不是最大损失保证；还需单独检查投入资金、保证金、流动性、其他敞口及尾部风险。');
 }
 root.addEventListener('input',e=>{let k=e.target.dataset.input,v=+e.target.value;if(k==='distance')d=v;else if(k==='stress')stress=v;else return;display()});
 root.addEventListener('click',e=>{let b=e.target.closest('[data-choice="sizecase"]');if(b){ix=+b.dataset.num;d=cs[ix].distance;stress=cs[ix].stress;highlights(root,'sizecase',ix);controls();display()}});controls();display();
}

// M15 educational math; immutable fictional samples only. No market feed, orders or account inputs.
const Rnum=v=>(Number.isFinite(v)?(v>0?'+':'')+N(v)+'R':'—');
const mathBar=(label,v,x0,y,w,den,cls)=>'<text x="'+x0+'" y="'+(y-6)+'" class="lab-axis">'+E(label)+'</text><rect x="'+x0+'" y="'+y+'" width="'+(Math.max(0,v)/Math.max(den,.001)*w)+'" height="21" rx="3" class="'+cls+'"/><text x="'+Math.min(402,x0+Math.max(0,v)/Math.max(den,.001)*w+8)+'" y="'+(y+15)+'" class="lab-price-label">'+E(N(v))+'</text>';
function conditionalTable(root,lab){
 const a=lab.groups[0],b=lab.groups[1];let wa=a.hits,wb=b.hits;
 root.innerHTML='<div data-plot></div>'+slider('a',a.label+' · 成功次数',0,a.n,wa)+slider('b',b.label+' · 成功次数',0,b.n,wb)+'<div class="lab-stats" data-stats></div><p class="lab-result" data-result></p>';
 function draw(){
  const p1=wa/a.n,p2=wb/b.n,weighted=(wa+wb)/(a.n+b.n),g=mathBar(a.label,p1*100,52,36,320,100,'lab-relative-current')+mathBar(b.label,p2*100,52,91,320,100,'lab-relative-base')+mathBar('全部样本',weighted*100,52,146,320,100,'lab-relative-current');
  htmlAt(root,'[data-plot]',svg('两类条件样本频率（%）与合并结果',g,184));
  textAt(root,'[data-out="a"]',wa+'/'+a.n);textAt(root,'[data-out="b"]',wb+'/'+b.n);
  htmlAt(root,'[data-stats]',stat('条件A样本频率',pct(p1),wa+'÷'+a.n)+stat('条件B样本频率',pct(p2),wb+'÷'+b.n)+stat('全部样本频率',pct(weighted),(wa+wb)+'÷'+(a.n+b.n))+stat('错误的等权平均（对照）',pct((p1+p2)/2),'仅两组样本数量相同时恒等'));
  textAt(root,'[data-result]','每个条件使用该组自己的分母。合并时按观察数量加权，不是两个不同规模百分比的简单平均；样本频率不直接等于未来概率。');
 }
 root.addEventListener('input',e=>{const k=e.target.dataset.input;if(k==='a')wa=+e.target.value;else if(k==='b')wb=+e.target.value;else return;draw()});draw();
}
function rMath(root,lab){
 const ent=lab.entry;let side=lab.side==='short'?-1:1,risk=lab.risk,reward=lab.reward,move=lab.move,cost=lab.cost;
 root.innerHTML=choices(['多头示例','空头示例'],'side',side===1?0:1)+'<div data-plot></div>'+slider('risk','初始风险距离（每单位）',.5,10,risk,.5)+slider('reward','计划收益距离（每单位）',.5,20,reward,.5)+slider('move','实际有利价差（负数为不利）',-20,20,move,.5)+slider('cost','每单位往返总成本',0,1,cost,.1)+'<div class="lab-stats" data-stats></div><p class="lab-result" data-result></p>';
 function draw(){
  const st=ent-side*risk,ta=ent+side*reward,ex=ent+side*move;
  const {y,grid}=scale([ent,st,ta,ex]);let g=grid;
  // Separate columns so equal-price labels do not overlap; horizontal segments are reference levels, not a time path.
  for(const [x,price,label,cls] of [[91,st,'初始失效位','lab-geometry-secondary'],[182,ent,'参照起点','lab-reference'],[274,ta,'计划目标','lab-geometry-line'],[366,ex,'假设实际结果','lab-geometry-line']]){
   g+='<path d="M '+(x-32)+' '+y(price)+' H '+(x+32)+'" class="'+cls+'"/><circle cx="'+x+'" cy="'+y(price)+'" r="4" class="lab-point"/><text x="'+x+'" y="'+Math.max(13,y(price)-9)+'" text-anchor="middle" class="lab-price-label">'+E(N(price))+'</text><text x="'+x+'" y="244" class="lab-axis" text-anchor="middle">'+E(label)+'</text>';
  }
  htmlAt(root,'[data-plot]',svg('计划距离与假设退出价：四个独立价格参照',g));
  for(const [k,v] of [['risk',risk],['reward',reward],['move',move],['cost',cost]])textAt(root,'[data-out="'+k+'"]',N(v));
  htmlAt(root,'[data-stats]',stat('初始风险距离 · 1R',N(risk))+stat('初始失效价',N(st))+stat('计划目标价',N(ta))+stat('计划收益/风险',N(reward/risk)+' : 1')+stat('假设实际价',N(ex))+stat('毛结果',Rnum(move/risk))+stat('实际净结果',Rnum((move-cost)/risk),'（有利价差 − 成本）÷ 初始风险距离'));
  textAt(root,'[data-result]',(move<-risk?'实际不利距离超过初始风险示例，例如滑点或跳跃。':move===-risk?'恰为计划风险距离；计入成本后净亏损超过1R。':'假设实际结果可以与原目标不同。')+' 1R始终以初始价格风险定义，不随假设退出价或计划目标改变；图上仅为价位参照，未模拟成交。');
 }
 root.addEventListener('input',e=>{const k=e.target.dataset.input,v=+e.target.value;if(k==='risk')risk=v;else if(k==='reward')reward=v;else if(k==='move')move=v;else if(k==='cost')cost=v;else return;draw()});
 root.addEventListener('click',e=>{const b=e.target.closest('[data-choice="side"]');if(b){side=+b.dataset.num?-1:1;highlights(root,'side',+b.dataset.num);draw()}});draw();
}
function expectancyLab(root,lab){
 let p=lab.p,w=lab.win,l=lab.loss,c=lab.cost;
 root.innerHTML='<div data-plot></div>'+slider('p','假设胜率 (%)',0,100,p)+slider('w','平均毛盈利 (R)',.25,6,w,.25)+slider('l','平均毛亏损绝对值 (R)',.25,6,l,.25)+slider('c','每次固定成本 (R)',0,1,c,.05)+'<div class="lab-stats" data-stats></div><p class="lab-result" data-result></p>';
 function draw(){
  const a=p/100*w,b=(1-p/100)*l,e=a-b-c,be=(l+c)/(w+l),den=Math.max(a,b,c,.25);
  const g=mathBar('加权盈利 (R)',a,52,34,320,den,'lab-relative-current')+mathBar('加权亏损绝对值 (R)',b,52,88,320,den,'lab-relative-base')+mathBar('每次成本 (R)',c,52,142,320,den,'lab-relative-base');
  htmlAt(root,'[data-plot]',svg('期望的三部分',g,181));textAt(root,'[data-out="p"]',p+'%');textAt(root,'[data-out="w"]',N(w)+'R');textAt(root,'[data-out="l"]',N(l)+'R');textAt(root,'[data-out="c"]',N(c)+'R');
  htmlAt(root,'[data-stats]',stat('每次毛期望',Rnum(a-b),N(a)+' − '+N(b))+stat('每次净期望',Rnum(e),'毛期望 − '+N(c)+'R')+stat('盈亏平衡胜率',pct(be),be>1?'超过100%，此模型无法盈亏平衡':'(平均亏损 + 成本) ÷ (平均盈利 + 平均亏损)'));
  textAt(root,'[data-result]',Math.abs(e)<1e-8?'模型净期望为0。':e>0?'这些假设下净期望大于0。':'这些假设下净期望小于0。');textAt(root,'[data-result]',root.querySelector('[data-result]').textContent+' 公式假设只有盈利/亏损两类，每次成本固定，真实结果可能为0或超出计划风险。不是获利保证。');
 }
 root.addEventListener('input',e=>{const k=e.target.dataset.input,v=+e.target.value;if(k==='p')p=v;else if(k==='w')w=v;else if(k==='l')l=v;else if(k==='c')c=v;else return;draw()});draw();
}
function outcomeStats(root,lab){
 const cs=lab.cases;let ix=0,n=lab.start||cs[0].values.length,cost=lab.cost||0;
 root.innerHTML=(cs.length>1?choices(cs.map(x=>x.label),'series'):'')+'<div data-plot></div><div data-controls></div>'+slider('cost','每个观察的额外成本 (R)',0,1,cost,.05)+'<div class="lab-stats" data-stats></div><p class="lab-result" data-result></p>';
 function controls(){htmlAt(root,'[data-controls]',slider('count','已观察样本数',1,cs[ix].values.length,n))}
 function draw(){
  const c=cs[ix],v=c.values.slice(0,n).map(r=>r-cost),wins=v.filter(x=>x>1e-8),loss=v.filter(x=>x< -1e-8),sum=v.reduce((a,b)=>a+b,0);
  const cum=[0];v.forEach(x=>cum.push(cum.at(-1)+x));htmlAt(root,'[data-plot]',pathSvg(cum,{label:'累计净R（非资金权益指数）'}));textAt(root,'[data-out="count"]',n+'/'+c.values.length);textAt(root,'[data-out="cost"]',N(cost)+'R');
  htmlAt(root,'[data-stats]',stat('净盈利次数',wins.length+'/'+n,pct(wins.length/n))+stat('净亏损次数',loss.length+'/'+n,pct(loss.length/n))+stat('净为0次数',n-wins.length-loss.length)+stat('平均净盈利',wins.length?Rnum(wins.reduce((a,b)=>a+b,0)/wins.length):'无盈利样本')+stat('平均净亏损绝对值',loss.length?N(-loss.reduce((a,b)=>a+b,0)/loss.length)+'R':'无亏损样本')+stat('累计净R',Rnum(sum))+stat('样本净均值',Rnum(sum/n)));
  textAt(root,'[data-result]',n===c.values.length?(c.note||'')+' 均值是这一串观察结果的描述，不是样本外收益保证。':'当前仅使用前 '+n+' 个观察。样本均值和类别频率仍可变化。');
 }
 root.addEventListener('input',e=>{const k=e.target.dataset.input;if(k==='count')n=+e.target.value;else if(k==='cost')cost=+e.target.value;else return;draw()});root.addEventListener('click',e=>{const b=e.target.closest('[data-choice="series"]');if(b){ix=+b.dataset.num;n=clamp(lab.start||cs[ix].values.length,1,cs[ix].values.length);highlights(root,'series',ix);controls();draw()}});controls();draw();
}
function sampleCI(root,lab){
 const ns=lab.ns||[10,100,400];let ni=lab.index||0,p=lab.p;
 root.innerHTML=choices(ns.map(n=>'n = '+n),'size',ni)+'<div data-plot></div>'+slider('p','目标样本成功率（%）',0,100,p)+'<div class="lab-stats" data-stats></div><p class="lab-result" data-result></p>';
 function draw(){
  const n=ns[ni],k=Math.round(p/100*n),f=k/n,z=1.96,z2=z*z,d=1+z2/n,center=(f+z2/(2*n))/d,half=z*Math.sqrt(f*(1-f)/n+z2/(4*n*n))/d,lo=Math.max(0,center-half),hi=Math.min(1,center+half),x=v=>58+350*v;
  let g='';[0,.25,.5,.75,1].forEach(v=>{g+='<line x1="'+x(v)+'" x2="'+x(v)+'" y1="32" y2="104" class="lab-grid"/><text x="'+x(v)+'" y="126" class="lab-axis" text-anchor="middle">'+Math.round(v*100)+'%</text>'});
  g+='<line x1="'+x(lo)+'" x2="'+x(hi)+'" y1="67" y2="67" class="lab-geometry-line" stroke-width="4"/><circle cx="'+x(f)+'" cy="67" r="5" class="lab-point"/><text x="'+x(f)+'" y="51" class="lab-price-label" text-anchor="middle">'+pct(f)+'</text>';
  htmlAt(root,'[data-plot]',svg('样本频率点与95% Wilson区间',g,143));textAt(root,'[data-out="p"]',N(p)+'%');
  htmlAt(root,'[data-stats]',stat('成功 / 观察',k+' / '+n)+stat('实际样本比例',pct(f))+stat('95% Wilson 频率区间',pct(lo)+' – '+pct(hi))+stat('区间宽度',pct(hi-lo)));
  textAt(root,'[data-result]','Wilson 区间是针对同一固定概率、独立二项观察模型的近似95%置信区间；真实市场中相关性、环境变化和选择偏差会使这种简单区间不适用。');
 }
 root.addEventListener('input',e=>{if(e.target.dataset.input==='p'){p=+e.target.value;draw()}});root.addEventListener('click',e=>{const b=e.target.closest('[data-choice="size"]');if(b){ni=+b.dataset.num;highlights(root,'size',ni);draw()}});draw();
}
function calibrationLab(root,lab){
 const bins=lab.bins.map(b=>({...b}));let ix=0,actual=bins[0].hits;
 root.innerHTML=choices(bins.map(b=>b.p+'%档'),'bin')+'<div data-plot></div><div data-controls></div><div class="lab-stats" data-stats></div><div data-rows></div><p class="lab-result" data-result></p>';
 function controls(){htmlAt(root,'[data-controls]',slider('hits','当前档实际成功次数',0,bins[ix].n,bins[ix].hits))}
 function draw(){
  const x=v=>58+350*v,y=v=>215-180*v;
  let g='';for(let v=0;v<=1.001;v+=.25){g+='<line x1="'+x(v)+'" x2="'+x(v)+'" y1="35" y2="215" class="lab-grid"/><line x1="58" x2="408" y1="'+y(v)+'" y2="'+y(v)+'" class="lab-grid"/><text x="'+x(v)+'" y="234" text-anchor="middle" class="lab-axis">'+N(v*100)+'%</text><text x="49" y="'+(y(v)+4)+'" text-anchor="end" class="lab-axis">'+N(v*100)+'%</text>'}
  g+='<path d="M '+x(0)+' '+y(0)+' L '+x(1)+' '+y(1)+'" class="lab-geometry-secondary" fill="none"/><text x="66" y="23" class="lab-axis">观察频率</text><text x="406" y="252" text-anchor="end" class="lab-axis">事前概率</text>';
  for(let i=0;i<bins.length;i++){const b=bins[i],p=b.p/100,f=b.hits/b.n;g+='<circle cx="'+x(p)+'" cy="'+y(f)+'" r="'+(i===ix?6:4)+'" class="'+(i===ix?'lab-point selected':'lab-point')+'"/><text x="'+clamp(x(p),76,384)+'" y="'+Math.max(29,y(f)-10)+'" text-anchor="middle" class="lab-price-label">'+E(b.hits+'/'+b.n)+'</text>'}
  htmlAt(root,'[data-plot]',svg('概率校准图：对角线代表预测与观察比例相等',g,265));
  const b=bins[ix],Nobs=bins.reduce((a,b)=>a+b.n,0),brier=bins.reduce((a,b)=>a+b.hits*(1-b.p/100)**2+(b.n-b.hits)*(b.p/100)**2,0)/Nobs; textAt(root,'[data-out="hits"]',b.hits+'/'+b.n);
  htmlAt(root,'[data-stats]',stat('该档事前概率',b.p+'%')+stat('该档观察频率',pct(b.hits/b.n))+stat('观察频率 − 预测',(100*b.hits/b.n-b.p).toFixed(1)+' 个百分点')+stat('全体样本 Brier损失',brier.toFixed(3),'平均 (预测概率−0/1结果)²'));
  htmlAt(root,'[data-rows]',bins.map(b=>'<div class="lab-range-row"><strong>'+E(b.p+'%档')+'</strong><span>'+E(b.hits+'/'+b.n+' · '+pct(b.hits/b.n))+'</span></div>').join(''));
  textAt(root,'[data-result]','点接近对角线表示该档样本比例与事前预测接近；小样本可能随机偏离，须在独立后续样本检查。Brier损失同时涉及校准、区分与结果不确定性，不能单独证明校准完美。');
 }
 root.addEventListener('input',e=>{if(e.target.dataset.input==='hits'){bins[ix].hits=+e.target.value;draw()}});root.addEventListener('click',e=>{const b=e.target.closest('[data-choice="bin"]');if(b){ix=+b.dataset.num;highlights(root,'bin',ix);controls();draw()}});controls();draw();
}
function drawdownLab(root,lab){
 const cs=lab.cases;let ix=0,n=lab.start||cs[0].values.length,f=lab.fraction;
 root.innerHTML=(cs.length>1?choices(cs.map(c=>c.label),'sequence'):'')+'<div data-plot></div><div data-controls></div>'+slider('f','模型每次初始风险占当前指数 (%)',1,10,f,1)+'<div class="lab-stats" data-stats></div><p class="lab-result" data-result></p>';
 function controls(){htmlAt(root,'[data-controls]',slider('count','显示已完成结果数',1,cs[ix].values.length,n))}
 function draw(){
  const c=cs[ix],v=c.values.slice(0,n),points=[100];let peak=100,dd=0,maxD=0,run=0,maxRun=0;
  v.forEach(r=>{const next=points.at(-1)*(1+f/100*r);points.push(next);peak=Math.max(peak,next);dd=(peak-next)/peak;maxD=Math.max(maxD,dd);if(r<0){run++;maxRun=Math.max(maxRun,run)}else run=0;});
  htmlAt(root,'[data-plot]',pathSvg(points,{label:'假设指数路径（起始100）'}));textAt(root,'[data-out="count"]',n+'/'+c.values.length);textAt(root,'[data-out="f"]',f+'%');
  htmlAt(root,'[data-stats]',stat('当前指数',N(points.at(-1)))+stat('历史峰值',N(peak))+stat('当前回撤',pct(dd))+stat('最大回撤',pct(maxD))+stat('最长连续负结果',maxRun)+stat('回到峰值所需增长',dd<1?pct(dd/(1-dd)):'无有限比例'));
  textAt(root,'[data-result]',(n===c.values.length?c.note||'':'仅计算已显现的结果。')+' 假设每个R结果已含所有成本，指数按当前值复乘；这是数学模型，不代表实际账户风险或可执行仓位。');
 }
 root.addEventListener('input',e=>{const k=e.target.dataset.input;if(k==='count')n=+e.target.value;else if(k==='f')f=+e.target.value;else return;draw()});root.addEventListener('click',e=>{const b=e.target.closest('[data-choice="sequence"]');if(b){ix=+b.dataset.num;n=clamp(lab.start||cs[ix].values.length,1,cs[ix].values.length);highlights(root,'sequence',ix);controls();draw()}});controls();draw();
}
function recoveryLab(root,lab){
 let d=lab.drop;root.innerHTML='<div data-plot></div>'+slider('d','峰值后的回撤 (%)',0,99,d)+'<div class="lab-stats" data-stats></div><p class="lab-result" data-result></p>';
 function draw(){let end=100-d;htmlAt(root,'[data-plot]',pathSvg([100,end,100],{marks:[{index:0,label:'峰值'},{index:1,label:'回落'},{index:2,label:'假设恢复'}],label:'回撤与恢复所使用的分母'}));textAt(root,'[data-out="d"]',d+'%');htmlAt(root,'[data-stats]',stat('回落后指数',N(end))+stat('需要恢复的绝对点数',N(d))+stat('需要增长比例',pct(d/end),'回补点数 ÷ 回落后指数'));textAt(root,'[data-result]','回撤以100峰值为分母，恢复增长以较低的回落后指数为分母。若回撤达到100%，在这个纯比例模型中不存在有限的恢复增长比例。')}
 root.addEventListener('input',e=>{if(e.target.dataset.input==='d'){d=+e.target.value;draw()}});draw();
}
function validationLab(root,lab){
 const rs=lab.rules;let ix=0,locked=false;
 root.innerHTML=choices(rs.map(r=>r.label),'rule')+'<div data-plot></div><div data-rows></div><div class="lab-step-buttons"><button type="button" class="lab-choice" data-lock>锁定规则并查看未用样本</button><button type="button" class="lab-reset" data-reset>重新开始练习</button></div><p class="lab-result" data-result></p>';
 function draw(){
  let g='<rect x="54" y="32" width="174" height="37" class="lab-relative-current"/><rect x="230" y="32" width="176" height="37" class="lab-relative-base"/><text x="141" y="24" class="lab-axis" text-anchor="middle">前期 · 用于发展规则</text><text x="318" y="24" class="lab-axis" text-anchor="middle">后期 · 未用测试</text><text x="141" y="54" class="lab-price-label" text-anchor="middle">'+E(lab.trainN+' 个')+'</text><text x="318" y="54" class="lab-price-label" text-anchor="middle">'+E(lab.testN+' 个')+'</text>';
  htmlAt(root,'[data-plot]',svg('按时间顺序的样本内和样本外',g,85));
  htmlAt(root,'[data-rows]','<table class="lab-book"><thead><tr><th>规则</th><th>前期均值</th><th>后期均值</th></tr></thead><tbody>'+rs.map((r,i)=>'<tr><td>'+E(r.label)+(ix===i?' · 当前':'')+'</td><td>'+E(Rnum(r.train))+'</td><td>'+E(locked&&ix===i?Rnum(r.test):'未查看')+'</td></tr>').join('')+'</tbody></table>');
  root.querySelectorAll('[data-choice="rule"]').forEach(b=>b.disabled=locked);root.querySelector('[data-lock]').disabled=locked;
  textAt(root,'[data-result]',locked?'锁定的 '+rs[ix].label+' 前期 '+Rnum(rs[ix].train)+'，后期 '+Rnum(rs[ix].test)+'。 '+(rs[ix].note||'')+' 重置仅用于展示另一种课堂情形，不会使已经看过的数据重新变成真正样本外。':'只看前期数据，挑选一个规则。后期数据未出现；锁定后不能换规则来追逐同一测试结果。');
 }
 root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.choice==='rule'&&!locked){ix=+b.dataset.num;highlights(root,'rule',ix)}else if(b.hasAttribute('data-lock'))locked=true;else if(b.hasAttribute('data-reset')){locked=false;ix=0;highlights(root,'rule',ix)}else return;draw()});draw();
}

const types={candle,ohlcPath,aggregate,book,pair,cases,replay,pivot,zone,sample,retrace,relative,trendline,microcount,ema,strength,rangeTrack,pullbackProfile,attemptCounter,emaGap,wickRetrace,rangePosition,boundaryLab,widthCompare,triangleGeometry,breakoutMeasure,gapMeasure,projection,multiScale,auxiliary,openingRange,intradayReplay,entryGeometry,orderPath,trailingPath,exitSplit,sizeLab,conditionalTable,rMath,expectancyLab,outcomeStats,sampleCI,calibrationLab,drawdownLab,recoveryLab,validationLab};
function render(lab,index){
 return '<section class="lesson-lab" data-lab-index="'+index+'"><header class="lab-heading"><h3>'+E(lab.title)+'</h3>'+(lab.instruction?'<p>'+E(lab.instruction)+'</p>':'')+'</header><div class="lab-inner" data-lab-body></div></section>';
}
function mount(container,labs){
 container.querySelectorAll('[data-lab-index]').forEach(shell=>{
  const lab=labs[+shell.dataset.labIndex],body=shell.querySelector('[data-lab-body]');if(!lab||!body)return;
  const type=types[lab.type];if(!type){body.textContent='该图解尚未开放。';return}type(body,lab);
 });
}
window.CourseLab={render,mount,types:Object.keys(types)};
})();
