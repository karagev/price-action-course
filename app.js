(()=>{
"use strict";
const phases=window.CURRICULUM||[];
const content=Object.fromEntries((window.LESSONS||[]).map(x=>[x.id,x]));
const modules=phases.flatMap(p=>p.modules.map(m=>({...m,phase:p})));
const catalog=modules.flatMap(m=>m.lessons.map(l=>({...l,module:m,phase:m.phase})));
const byId=Object.fromEntries(catalog.map(l=>[l.id,l]));
const published=catalog.filter(l=>content[l.id]);
const main=document.getElementById('main');
const sidebar=document.getElementById('sidebar');
const dialog=document.getElementById('search-dialog');
const localKey="pa-study-v3";
const defaults={completed:{},answers:{},wrong:{},last:null,theme:"light"};
let state={...defaults};
try{const saved=JSON.parse(localStorage.getItem(localKey)||"null");if(saved&&typeof saved==="object")state={...defaults,...saved,completed:saved.completed||{},answers:saved.answers||{},wrong:saved.wrong||{}}}catch(e){}
let route={page:'home',id:null};
let sideOpen=new Set(['01']);let homeOpen=new Set();
let pendingScroll=null;let chartState=null;let ro=null;let heroResize=null;
const safe=(s='')=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
// Professional terms are defined once in the reading order of each lesson.
const commonTerms={
 "价格行为学":"Price Action","价格行为":"Price Action","逐根读盘":"Bar-by-bar Reading",
 "技术分析":"Technical Analysis","裸K分析":"Naked Chart Analysis","裸K图表":"Naked Chart","裸K":"Naked Chart",
 "单根K线":"Single Candlestick","K线":"Candlestick","K 线":"Candlestick","阳线":"Bull Bar","阴线":"Bear Bar",
 "开高低收":"OHLC","开盘、最高、最低、收盘":"OHLC","开盘价":"Open","最高价":"High","最低价":"Low","收盘价":"Close",
 "复合K线":"Combined Candlestick","实体":"Real Body","影线":"Shadow","上影线":"Upper Shadow","下影线":"Lower Shadow",
 "振幅":"Range","实体占比":"Body-to-Range Ratio","收盘位置":"Close Location","十字星":"Doji","趋势K线":"Trend Bar","非趋势K线":"Non-trend Bar","震荡K线":"Trading Range Bar",
 "多头趋势K线":"Bull Trend Bar","空头趋势K线":"Bear Trend Bar","大阳线":"Large Bull Bar","大阴线":"Large Bear Bar",
 "内包K线":"Inside Bar","内包线":"Inside Bar","内包":"Inside Bar","母线":"Mother Bar",
 "外包K线":"Outside Bar","外包线":"Outside Bar","外包":"Outside Bar","实体吞没":"Engulfing",
 "反转线":"Reversal Bar","多头反转K线":"Bull Reversal Bar","空头反转K线":"Bear Reversal Bar","反转K线":"Reversal Bar","多头反转线":"Bull Reversal Bar","空头反转线":"Bear Reversal Bar",
 "信号K线":"Signal Bar","入场K线":"Entry Bar","后续跟进":"Follow-through",
 "价格发现":"Price Discovery","边际成交":"Marginal Trade","供给与需求":"Supply and Demand","供需关系":"Supply and Demand","供需失衡":"Supply–Demand Imbalance",
 "主动订单":"Aggressive Order","被动订单":"Passive Order","流动性提供":"Liquidity Provision","流动性获取":"Liquidity Taking",
 "市价单":"Market Order","限价单":"Limit Order","订单簿":"Order Book","买卖价差":"Bid-Ask Spread","市场深度":"Market Depth",
 "流动性不足":"Illiquidity","流动性":"Liquidity","滑点":"Slippage","做市商":"Market Maker",
 "机构投资者":"Institutional Investor","机构参与者":"Institutional Participant","个人投资者":"Retail Investor","套期保值者":"Hedger","套利者":"Arbitrageur",
 "多头力量":"Bullish Pressure","空头力量":"Bearish Pressure","多头压力":"Bullish Pressure","空头压力":"Bearish Pressure",
 "价格接受":"Price Acceptance","价格拒绝":"Price Rejection","价格冲击":"Price Impact","价格磁铁":"Price Magnet",
 "市场背景":"Context","市场结构":"Market Structure","价格结构":"Price Structure","市场周期":"Market Cycle","交易区间":"Trading Range","整理区间":"Trading Range",
 "上升趋势":"Uptrend","下降趋势":"Downtrend","趋势":"Trend","突破尝试":"Breakout Attempt","突破失败":"Failed Breakout","突破":"Breakout","假突破":"False Breakout","失败突破":"Failed Breakout","反转":"Reversal","趋势延续":"Trend Continuation",
 "条件概率":"Conditional Probability","失效条件":"Invalidation","事后偏差":"Hindsight Bias","结果偏差":"Outcome Bias","数据窥探偏差":"Data Snooping",
 "波段高点":"Swing High","波段低点":"Swing Low","波段":"Swing","转折点":"Pivot",
 "更高高点":"Higher High (HH)","更高低点":"Higher Low (HL)","更低低点":"Lower Low (LL)","更低高点":"Lower High (LH)",
 "上升结构":"Uptrend Structure","下降结构":"Downtrend Structure","结构破坏":"Structure Break",
 "推动":"Impulse","回调":"Pullback","回撤":"Retracement","复杂回调":"Complex Pullback","时间周期":"Timeframe","净位移":"Net Displacement",
 "支撑阻力转换":"Support–Resistance Role Reversal","支撑与阻力":"Support and Resistance","支撑阻力":"Support and Resistance",
 "支撑":"Support","阻力":"Resistance","先前高点":"Prior High","先前低点":"Prior Low","此前高点":"Prior High","此前低点":"Prior Low","前高点":"Prior High","前低点":"Prior Low","前高":"Prior High","前低":"Prior Low","价格区间":"Price Range","价格区域":"Price Zone",
 "回踩":"Retest","回测":"Retest","整数关口":"Round Number","测量目标":"Measured Move",
 "杠杆":"Leverage","止损":"Stop Loss","止盈":"Take Profit","盈亏比":"Reward-to-Risk Ratio"
};
const supplementaryDefinitions={
 "价格行为学":"研究已发生的价格运动及其结构、位置和市场背景的方法。",
 "价格行为":"以可观察的价格变化和前后结构为证据进行分析。",
 "逐根读盘":"按K线形成的先后顺序读图，只依据当时已有的信息更新解释。",
 "裸K分析":"以价格图表作为主要分析证据，指标可以辅助；并非禁止一切辅助数据。",
 "裸K":"主要采用原始价格图表及结构，不依赖指标作为核心证据。",
 "K线":"一个指定时间段的开盘、最高、最低和收盘四价摘要；不是完整盘中路径。",
 "单根K线":"一个时间区间的四价摘要，包含O/H/L/C。",
 "阳线":"收盘高于本根开盘的K线；与前根收盘的关系需另行比较。",
 "阴线":"收盘低于本根开盘的K线。",
 "开盘价":"该区间第一笔纳入统计的成交价格，记作O。",
 "最高价":"该时间区间内纳入统计的最高成交价格，记作H。",
 "最低价":"该时间区间内纳入统计的最低成交价格，记作L。",
 "收盘价":"该区间最后一笔纳入统计的成交价格，记作C。",
 "复合K线":"多个相邻小周期K线按首开、极高、极低、末收合并后的较大周期K线。",
 "实体":"开盘与收盘之间的区域；长度为 |C−O|。",
 "影线":"实体之外延伸至最高或最低价的细线。",
 "上影线":"最高价与实体上缘之差，H−max(O,C)。",
 "下影线":"实体下缘与最低价之差，min(O,C)−L。",
 "振幅":"本根K线最高价减最低价，R=H−L，不是实体长度。",
 "实体占比":"实体绝对长度除以振幅，即 |C−O|/(H−L)，振幅为零时未定义。",
 "收盘位置":"收盘相对完整振幅的位置，(C−L)/(H−L)，振幅为零时未定义。",
 "非趋势K线":"单根缺少明显方向性净移动、收盘位置不突出或影线较多的K线类型。",
 "震荡K线":"在本课程中指方向性不突出的单根K线；不等于整个市场必然处于震荡区间。",
 "机构参与者":"机构资金、资管、保险等具有组织化交易或投资目标的市场参与者。",
 "大阳线":"实体较大且收盘高于开盘的K线；较大需与近期同尺度比较。",
 "大阴线":"实体较大且收盘低于开盘的K线；大小需按相同尺度比较。",
 "内包":"本根最高点低于上一根最高点且最低点高于上一根最低点（严格规则）。",
 "外包":"本根最高点高于上一根最高点且最低点低于上一根最低点（严格规则）。",
 "反转线":"先有前置走势，再出现相反的单根价格行为；只构成候选。",
 "多头反转K线":"此前有下降，随后出现向上反向的单根行为；需后续结构确认。",
 "空头反转K线":"此前有上行，随后出现向下反向的单根行为；需后续结构确认。",
 "入场K线":"教学情景中发生预先指定价格触发的那一根K线；不等于后续成功。",
 "边际成交":"最后匹配的一笔成交可以成为新的最后成交价；不代表此前全部成交同价。",
 "供需失衡":"可执行交易需求与相应可用报价的分布或急迫程度发生变化；每笔成交买卖数量仍相等。",
 "主动订单":"立即与对手方可用报价匹配的订单需求，消耗现有流动性。",
 "被动订单":"在订单簿留存、等待对手交易匹配的报价。",
 "流动性提供":"提交并留存可供其他订单成交的报价。",
 "流动性获取":"主动与现有报价匹配，将可用报价数量成交消耗。",
 "流动性不足":"给定规模的交易较难在接近当前报价完成，可能跨越多个报价档位。",
 "滑点":"实际成交价格与预期或参考成交价格之间的差异。",
 "市场结构":"高低点、波段与整理范围之间的位置关系，描述价格运动组织方式。",
 "价格结构":"价格高低点、推动回调与区间的相互关系。",
 "市场周期":"市场在区间、方向推进、整理、转变等状态之间变化的过程。",
 "上升趋势":"在选定尺度上，价格整体向上推进，经常呈现高低点抬升。",
 "下降趋势":"在选定尺度上，价格整体向下推进，经常呈现高低点下移。",
 "趋势延续":"原有方向的价格运动在调整之后重新获得结构证据。",
 "突破尝试":"价格开始穿越所定义的结构边界，尚未确认能持续维持。",
 "突破失败":"价格短暂越出旧结构后重新进入，且不能保持新区，原突破解释受到削弱。",
 "假突破":"表面越出区间或水平区域，却未能维持在越界一侧的价格行为。",
 "波段":"在明确尺度下两个可识别转折点之间的一段方向性价格运动。",
 "支撑阻力转换":"价格有效离开旧区域、从相反一侧回测且有回应时，原区域可能呈现不同作用。",
 "支撑与阻力":"支撑是从上方下探时可能暂时停止下移的候选区域；阻力是从下方上探时可能暂时停止上移的候选区域。",
 "前高":"当下已经观察到的先前波段高点，非尚未出现的未来高点。",
 "前低":"当下已经观察到的先前波段低点，非未来低点。",
 "价格区间":"用于描述上下边界之间的价格活动范围。",
 "回踩":"价格离开区域后从相反一侧返回测试该区域，观察其是否维持。",
 "杠杆":"以相对较小资金获得较大的风险敞口，也放大不利价格变动带来的损失。",
 "止损":"事先确定的风险控制条件；触发后的执行价格不保证等于指定价格。",
 "止盈":"预先设定的获利退出条件，是否触及以及执行价格仍需具体数据。",
 "盈亏比":"预期目标收益与承担风险的比例，不等同于胜率或期望。"
};
const normalTerm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
const globalTermByZh=new Map(),globalTermByEn=new Map();
for(const lesson of Object.values(content))for(const t of [...(lesson.terms||[]),...(lesson.prerequisites||[])]){
 if(!globalTermByZh.has(t.zh))globalTermByZh.set(t.zh,t);
 if(!globalTermByEn.has(normalTerm(t.en)))globalTermByEn.set(normalTerm(t.en),t);
}
for(const [zh,meaning] of Object.entries(supplementaryDefinitions)){
 if(!globalTermByZh.has(zh))globalTermByZh.set(zh,{zh,en:commonTerms[zh]||'',meaning});
 const k=normalTerm(commonTerms[zh]);if(k&&!globalTermByEn.has(k))globalTermByEn.set(k,{zh,en:commonTerms[zh],meaning});
}
function termDefinition(d,zh,en){
 const local=[...(d?.terms||[]),...(d?.prerequisites||[])].find(t=>t.zh===zh||normalTerm(t.en)===normalTerm(en));
 return local?.meaning||globalTermByZh.get(zh)?.meaning||globalTermByEn.get(normalTerm(en))?.meaning||supplementaryDefinitions[zh]||'';
}
// Audit the first appearance of recognized concepts in curriculum order. A new
// prerequisite gets a visible definition at the relevant point, not just an English tag.
const newConceptsByLesson=new Map();
(function indexFirstUse(){
 const seenZh=new Set(),seenEn=new Set();
 for(const d of Object.values(content)){
  const map={...commonTerms};
  for(const t of [...(d.prerequisites||[]),...(d.terms||[])])if(!/[／/]/.test(t.zh))map[t.zh]=t.en;
  const allKeys=Object.keys(map).sort((a,b)=>b.length-a.length);
  const keyRegex=new RegExp(allKeys.map(x=>x.replace(/[-/\\^$*+?.()|[\]{}]/g,'\\$&')).join('|'),'g');
  const texts=[[d.title,d.intro,...d.objectives].join(' '),...d.sections.map(section=>section.title+' '+section.body)];
  const concepts=[];
  for(let group=0;group<texts.length;group++){
   for(const m of texts[group].matchAll(keyRegex)){
    const zh=m[0],en=map[zh],key=normalTerm(en);
    if(seenZh.has(zh)||seenEn.has(key))continue;
    const meaning=termDefinition(d,zh,en);
    if(!meaning)continue;
    seenZh.add(zh);seenEn.add(key);concepts.push({zh,en,meaning,anchor:group-1});
   }
  }
  newConceptsByLesson.set(d.id,concepts);
 }
})();
function getDefinitions(d){
 const top=[],bySection=Array.from({length:d.sections.length},()=>[]),seenEn=new Set(),seenZh=new Set();
 const early=[d.title,d.intro,...d.objectives].join(' ');
 for(const term of [...(d.prerequisites||[]),...(d.terms||[]),...(newConceptsByLesson.get(d.id)||[])]){
  let key=normalTerm(term.en);if(seenEn.has(key)||seenZh.has(term.zh))continue;seenEn.add(key);seenZh.add(term.zh);
  const fragments=term.zh.split(/[／/]/).map(x=>x.trim()).filter(Boolean);
  const contains=t=>fragments.some(word=>t.includes(word))||t.toLowerCase().includes(term.en.toLowerCase());
  if(term.anchor===-1||contains(early)){top.push(term);continue}
  const index=Number.isInteger(term.anchor)?term.anchor:d.sections.findIndex(s=>contains(s.title+' '+s.body));
  (index>=0?bySection[index]:bySection[0]).push(term);
 }
 return {top,bySection};
}
function definitionsHtml(terms){
 if(!terms.length)return '';
 const line=t=>'<p><strong>'+safe(t.zh)+'</strong> <span class="term-en">（'+safe(t.en)+'）</span>：'+safe(t.meaning)+'</p>';
 const shown=terms.slice(0,3),extra=terms.slice(3);
 return '<aside class="term-explain"><h4>先理解概念</h4>'+shown.map(line).join('')+(extra.length?'<details class="term-explain-more"><summary>展开本段其余 '+extra.length+' 个术语</summary>'+extra.map(line).join('')+'</details>':'')+'</aside>';
}
const escapeRegex=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
function lessonFormatter(d){
 const map={...commonTerms};
 for(const t of ls(d?.terms)){
  // Paired terms need their singular equivalents, not both English words on each occurrence.
  if(t.zh&&!/[／/]/.test(t.zh))map[t.zh]=t.en;
 }
 const keys=Object.keys(map).sort((a,b)=>b.length-a.length);
 const re=new RegExp(keys.map(escapeRegex).join('|'),'g');
 const seen=new Set();
 const norm=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
 const html=(value,emphasis='')=>{
  const input=String(value??'');const start=emphasis?input.indexOf(emphasis):-1;
  const end=start<0?-1:start+emphasis.length;
  // Format text in actual reading order, across all sections of this lesson.
  let result='',pos=0;
  const matches=[...input.matchAll(re)];
  const append=(from,to)=>{
   if(from>=to)return;
   if(start<0||to<=start||from>=end){result+=safe(input.slice(from,to));return}
   const opening=Math.max(from,start),closing=Math.min(to,end);
   result+=safe(input.slice(from,opening))+'<mark class="key-phrase">'+safe(input.slice(opening,closing))+'</mark>'+safe(input.slice(closing,to));
  };
  for(const m of matches){
   const zh=m[0],i=m.index,j=i+zh.length,en=map[zh],key=norm(en);
   if(i<pos)continue;
   if(zh==='反转'&&/^颜色|^配色/.test(input.slice(j)))continue;
   append(pos,i);
   const right=input.slice(j),left=input.slice(0,i);
   const following=right.match(/^[”」』"’]?\s*[（(]\s*([A-Za-z][^）)\n]{0,95})[）)]/);
   const preceding=left.match(/([A-Za-z][A-Za-z\s\-/]{0,60})\s*[（(]$/);
   // Avoid adding duplicate brackets when a translation or English abbreviation is already present.
   const already=!!(following||preceding);
   const hadTerm=seen.has(key);
   let translated=safe(zh);
   const definition=termDefinition(d,zh,en);
   if(!hadTerm&&definition)translated='<button type="button" class="term-link" data-term-zh="'+safe(zh)+'" data-term-en="'+safe(en)+'" data-term-definition="'+safe(definition)+'" aria-label="查看 '+safe(zh)+' 的定义">'+translated+'</button>';
   if(!hadTerm&&!already)translated+='<span class="term-en">（'+safe(en)+'）</span>';
   seen.add(key);
   result+=(start>=0&&i>=start&&i<end?'<mark class="key-phrase">'+translated+'</mark>':translated);
   pos=j;
   if(hadTerm&&following&&norm(following[1])===key&&!/^[”」』"’]/.test(following[0]))pos+=following[0].length;
  }
  append(pos,input.length);
  // Merge adjacent marks into one continuous highlight (including its translated terms).
  return result.replace(/<\/mark><mark class="key-phrase">/g,'');
 };
 return html;
}
const para=(s,format=safe,emphasis='')=>String(s||'').split(/\n\s*\n|\n/).filter(x=>x.trim()).map(t=>'<p>'+format(t,emphasis)+'</p>').join('');
const ls=s=>Array.isArray(s)?s:[];
const shorten=(s,n)=>String(s||'').length>n?String(s).slice(0,n-1)+'…':String(s||'');
const routeTitle=()=>route.page==='lesson'?byId[route.id]?.title||'课程':route.page==='glossary'?'术语库':route.page==='review'?'错题复习':'课程总览';
const isComplete=id=>!!state.completed[id];
function save(){try{localStorage.setItem(localKey,JSON.stringify(state))}catch(e){}}
function completeCount(){return catalog.filter(l=>isComplete(l.id)).length}
function wrongCount(){return Object.keys(state.wrong).filter(k=>{const [id,i]=k.split(':');return !!(content[id]?.quiz?.[+i])}).length}
function position(id){const a=id.split('-');return +a[1]+'.'+ +a[2]}
function statusTag(l){return isComplete(l.id)?'<span class="tag done">已完成</span>':content[l.id]?'<span class="tag live">'+(l.review?'练习':'可学习')+'</span>':'<span class="tag pending">待制作</span>'}
function progressUI(){
 const c=completeCount(), total=catalog.length||127;
 document.getElementById('side-progress').textContent=c+' / '+total;
 document.getElementById('side-meter').style.width=100*c/total+'%';
 document.getElementById('wrong-count').textContent=wrongCount()?String(wrongCount()):'';
}
function sideNav(){
 document.querySelectorAll('.side-link').forEach(b=>b.classList.toggle('active',b.dataset.nav===route.page));
 if(route.id)sideOpen.add(byId[route.id]?.module.id);
 const courseNav=document.getElementById('course-nav'),scrollPos=courseNav.scrollTop;
 courseNav.innerHTML=phases.map(p=>'<div class="phase-nav-title">阶段 '+safe(p.id)+' · '+safe(p.title)+'</div>'+p.modules.map(m=>{
  const open=sideOpen.has(m.id);
  return '<button class="module-toggle '+(open?'open':'')+'" data-side-module="'+m.id+'" aria-expanded="'+open+'"><span class="module-no">'+m.id+'</span><span>'+safe(m.title)+'</span><span class="chevron">'+(open?'▾':'▸')+'</span></button><div class="module-lessons '+(open?'open':'')+'">'+m.lessons.map(l=>'<button class="lesson-link '+(l.id===route.id?'active ':'')+(content[l.id]?'':'pending')+'" data-lesson="'+l.id+'" '+(l.id===route.id?'aria-current="page"':'')+'><span class="lesson-code">'+position(l.id)+'</span><span>'+safe(l.title)+'</span><span class="lesson-status">'+(isComplete(l.id)?'✓':!content[l.id]?'·':'')+'</span></button>').join('')+'</div>'
 }).join('')).join('');
 courseNav.scrollTop=scrollPos;progressUI();
}
function scrollNav(){const curr=document.querySelector('.lesson-link.active');const nav=document.getElementById('course-nav');if(curr&&nav){const box=curr.getBoundingClientRect(),bounds=nav.getBoundingClientRect();if(box.bottom>bounds.bottom||box.top<bounds.top)nav.scrollTop+=box.top-bounds.top-60}}
const mobileQuery=window.matchMedia('(max-width:760px)');
function syncSidebar(){sidebar.inert=mobileQuery.matches&&!sidebar.classList.contains('is-open')}
function closeMenu(){sidebar.classList.remove('is-open');syncSidebar();document.getElementById('overlay').hidden=true;document.getElementById('menu-button').setAttribute('aria-expanded','false')}
function openMenu(){sidebar.classList.add('is-open');syncSidebar();document.getElementById('overlay').hidden=false;document.getElementById('menu-button').setAttribute('aria-expanded','true')}
function go(page,id=null,scroll=null){pendingScroll=scroll;const dest=page==='lesson'?'lesson/'+id:page;if(location.hash.slice(1)===dest){loadRoute();return}location.hash=dest;closeMenu();}
function loadRoute(){
 let hash='home';try{hash=decodeURIComponent(location.hash.slice(1)||'home')}catch(e){}
 const m=hash.match(/^lesson\/(PA-\d{2}-\d{2})$/);
 route=m&&byId[m[1]]?{page:'lesson',id:m[1]}:{page:['home','glossary','review'].includes(hash)?hash:'home',id:null};
 if(route.page==='lesson'&&content[route.id]){state.last=route.id;save();}
 closeMenu();render();window.scrollTo({top:0,behavior:'instant'});
 if(pendingScroll){const target=pendingScroll;pendingScroll=null;setTimeout(()=>document.getElementById(target)?.scrollIntoView({behavior:'smooth',block:'start'}),60)}
}
function cleanChart(){ro?.disconnect();ro=null;heroResize?.disconnect();heroResize=null;chartState=null}
function render(){
 cleanChart();sideNav();document.getElementById('header-title').textContent=routeTitle();
 if(route.page==='lesson')renderLesson();
 else if(route.page==='glossary')renderGlossary();
 else if(route.page==='review')renderReview();
 else renderHome();
 setTimeout(scrollNav,0);
}
function continueLesson(){
 if(state.last&&content[state.last]&&!isComplete(state.last))return state.last;
 return published.find(l=>!isComplete(l.id))?.id||published[0]?.id;
}
function renderHome(){
 const count=completeCount(), rel=published.length, target=continueLesson();
 main.innerHTML='<div class="content-wrap"><section class="hero"><div><div class="hero-kicker">系统课程 V3.0</div><h1>读懂价格的语言。</h1><p>从市场运行机制、逐根 K 线，到趋势、震荡、突破与反转。通过专业理论、原创图解和读图练习，逐步建立自己的分析能力。</p><div class="hero-actions"><button class="primary" '+(target?'data-lesson="'+target+'"':'disabled')+'>'+ (count||state.last?'继续学习':'开始学习')+'</button><span class="hero-meta">'+(target?safe(position(target)+' '+byId[target].title):'课程内容正在制作')+'</span></div></div><div class="hero-chart"><div><div class="mini-kicker">教学图解</div><h3>价格、结构与市场背景</h3></div><canvas id="hero-canvas" role="img" aria-label="原创K线示意：价格向上推进、中间回调、重新测试。"></canvas></div></section>'+
 '<div class="overview-stats"><div class="stat"><small>学习进度</small><strong>'+count+'<span style="font-size:16px;color:var(--muted);letter-spacing:0"> / '+catalog.length+'</span></strong><div class="meter" aria-label="进度"><i style="width:'+100*count/catalog.length+'%"></i></div></div><div class="stat"><small>已开放课程</small><strong>'+rel+'</strong><div class="stat-sub">'+(rel===catalog.length?'全部课程已开放':'其余 '+(catalog.length-rel)+' 节陆续制作')+'</div></div><div class="stat"><small>课程体系</small><strong>15</strong><div class="stat-sub">4 个学习阶段</div></div></div>'+
 '<section id="curriculum"><div class="section-heading"><h2>完整课程路线</h2><span class="secondary-text">点击模块查看全部章节</span></div>'+phases.map(p=>'<article class="phase-card"><header class="phase-header"><h3><span class="phase-index">'+p.id+'</span>'+safe(p.title)+'</h3><span class="phase-meta">'+p.total+' 节</span></header>'+p.modules.map(m=>{
 const ready=m.lessons.filter(l=>content[l.id]).length,done=m.lessons.filter(l=>isComplete(l.id)).length,open=homeOpen.has(m.id);
 return '<div class="module-row"><button data-home-module="'+m.id+'" aria-expanded="'+open+'"><span class="index">M'+m.id+'</span><span class="module-name">'+safe(m.title)+'<small>'+m.size+' 节 · '+safe(shorten(m.goal||'',78))+'</small></span><span class="module-status '+(ready?'available':'')+'">'+(ready?done+'/'+ready+' 已完成':'待制作')+'</span><span aria-hidden="true">'+(open?'▾':'▸')+'</span></button>'+(open?'<div class="module-expanded">'+m.lessons.map(l=>'<button data-lesson="'+l.id+'"><span class="index">'+position(l.id)+'</span><span>'+safe(l.title)+'</span>'+statusTag(l)+'</button>').join('')+'</div>':'')+'</div>'
 }).join('')+'</article>').join('')+'</section></div>';
 const canvas=document.getElementById('hero-canvas');
 if(canvas){const data=[[100,102,99,101],[101,104,100.5,103.5],[103.5,104.1,102,102.5],[102.5,105,102,104.5],[104.5,106.8,104,106],[106,106.3,104.8,105.2],[105.2,106,104.6,105.6],[105.6,108.5,105,107.8],[107.8,109.4,107.4,109],[109,109.8,108,108.6],[108.6,110.7,108,110.1]];
  const draw=()=>drawCandles(canvas,data,[],false,true);draw();if(window.ResizeObserver){heroResize=new ResizeObserver(draw);heroResize.observe(canvas)}}
}
function renderLesson(){
 const l=byId[route.id], d=content[l.id],prev=catalog[catalog.indexOf(l)-1],next=catalog[catalog.indexOf(l)+1];
 const crumbs='<div class="breadcrumb"><button data-nav="home">课程目录</button><span>/</span><span>M'+l.module.id+' '+safe(l.module.title)+'</span></div>';
 const fmt=d?lessonFormatter(d):safe;
 const head='<header class="lesson-head"><div class="eyebrow">第 '+position(l.id)+' 节 · '+safe(l.id)+'</div><h1>'+fmt(l.title)+'</h1>'+(d?'<p class="intro">'+fmt(d.intro)+'</p>':'<p class="intro">'+safe(l.module.goal)+'</p>')+'<div class="lesson-meta">'+statusTag(l)+(d?'<span>'+(l.review?'模块综合练习':'知识课程')+' · '+ls(d.quiz).length+' 道练习</span>':'<span>已纳入 V3.0 课程大纲</span>')+'</div></header>';
 const lessonNav='<div class="lesson-bottom"><div class="lesson-nav">'+(prev?'<button class="secondary" data-lesson="'+prev.id+'">上一节 · '+safe(prev.title)+'</button>':'<button class="secondary" data-nav="home">返回目录</button>')+(next?'<button class="secondary" data-lesson="'+next.id+'">下一节 · '+safe(next.title)+'</button>':'<button class="secondary" data-nav="home">返回目录</button>')+'</div></div>';
 if(!d){main.innerHTML='<article class="reading">'+crumbs+head+'<div class="pending-card"><h2>本节将学习</h2><ul>'+l.topics.map(x=>'<li>'+safe(x)+'</li>').join('')+'</ul></div><p class="pending-note">本节正文、原创图解及练习尚未完成。待审校后将开放学习，不会影响已有章节的学习进度。</p>'+lessonNav+'</article>';return}
 const defs=getDefinitions(d);
 const objs=ls(d.objectives).map(x=>'<li>'+fmt(x)+'</li>').join('');
 const labs=ls(d.labs);
 const sections=ls(d.sections);
 const sectionHtml=(s,i)=>'<section class="lesson-section"><h2><span class="section-number">'+String(i+1).padStart(2,'0')+'</span>'+fmt(String(s.title||'').replace(/^\d{1,2}[.、．]\s*/,''))+'</h2>'+definitionsHtml(defs.bySection[i])+para(s.body,fmt,s.emphasis)+'</section>'+labs.map((lab,j)=>lab.after===i+1?window.CourseLab.render(lab,j):'').join('');
 const lessonSections=sections.map(sectionHtml).join('');
 const contrasts=ls(d.contrasts).length?'<h2 class="block-title">对照案例</h2><div class="contrast-grid">'+ls(d.contrasts).map(x=>'<div class="contrast-card"><h3>'+fmt(x.case)+'</h3><p>'+fmt(x.interpretation)+'</p></div>').join('')+'</div>':'';
 const pitfalls=ls(d.pitfalls).length?'<div class="pitfalls"><h3>常见误区</h3><ul class="pitfall-list">'+ls(d.pitfalls).map(x=>'<li>'+fmt(x)+'</li>').join('')+'</ul></div>':'';
 const quiz='<h2 class="block-title">练习与纠错</h2><div class="quiz-block" id="quiz">'+ls(d.quiz).map((q,i)=>questionHtml(d,q,i)).join('')+'</div><div class="quiz-status" id="quiz-status"></div>';
 const recap=ls(d.recap).length?'<section class="recap"><h2>本节核心结论</h2><ul class="recap-list">'+d.recap.map(x=>'<li>'+fmt(x)+'</li>').join('')+'</ul></section>':'';
 const terms=ls(d.terms).length?'<details class="terms-fold"><summary>本课术语索引</summary><table class="terms-table"><thead><tr><th>English</th><th>中文</th><th>含义</th></tr></thead><tbody>'+d.terms.map(t=>'<tr><td>'+safe(t.en)+'</td><td>'+safe(t.zh)+'</td><td>'+safe(t.meaning)+'</td></tr>').join('')+'</tbody></table></details>':'';
 const sources=ls(d.sources).length?'<section class="sources"><h2>参考资料</h2><ul>'+d.sources.map(s=>'<li>'+(/^https?:\/\//i.test(s.url||'')?'<a href="'+safe(s.url)+'" target="_blank" rel="noopener noreferrer">'+safe(s.label)+'</a>':safe(s.label))+'</li>').join('')+'</ul></section>':'';
 main.innerHTML='<article class="reading">'+crumbs+head+definitionsHtml(defs.top)+'<section class="goal-card"><h2>本节学习目标</h2><ul>'+objs+'</ul></section>'+lessonSections+contrasts+pitfalls+recap+quiz+terms+sources+
 '<section class="lesson-bottom"><div class="complete-panel"><div><h3>完成本节学习</h3><p id="completion-hint"></p></div><button class="primary" id="complete-btn" data-complete="'+l.id+'">标记为已完成</button></div><div class="lesson-nav">'+(prev?'<button class="secondary" data-lesson="'+prev.id+'">上一节 · '+safe(prev.title)+'</button>':'<button class="secondary" data-nav="home">返回目录</button>')+(next?'<button class="secondary" data-lesson="'+next.id+'">下一节 · '+safe(next.title)+'</button>':'<button class="secondary" data-nav="home">返回目录</button>')+'</div></section></article>';
 window.CourseLab.mount(main,labs);
 updateQuizStatus();
}
function questionHtml(d,q,i){
 const key=d.id+':'+i,selected=state.answers[key], answered=Number.isInteger(selected), correct=selected===q.answer;
 return '<article class="question-card" id="q-'+d.id+'-'+i+'"><h3><span style="color:var(--teal);margin-right:7px">'+(i+1)+'.</span>'+safe(q.question)+'</h3><div class="option-list" role="group" aria-label="答案选项">'+ls(q.options).map((x,j)=>{
 let style=answered&&j===q.answer?'correct':answered&&j===selected?'wrong':'';
 return '<button class="option '+style+'" data-answer-id="'+d.id+'" data-question="'+i+'" data-option="'+j+'" aria-pressed="'+(answered&&j===selected)+'"><span class="choice">'+String.fromCharCode(65+j)+'</span>'+safe(x)+'</button>'
 }).join('')+'</div>'+(answered?'<div class="feedback '+(correct?'':'bad')+'" aria-live="polite"><strong>'+(correct?'回答正确':'需要复习 · 可重新选择')+'</strong>'+safe(q.explanation)+'</div>':'')+'</article>'
}
function updateQuizStatus(){
 const d=content[route.id];if(!d)return;
 const n=ls(d.quiz).length,answered=ls(d.quiz).filter((_,i)=>Number.isInteger(state.answers[d.id+':'+i])).length,correct=ls(d.quiz).filter((q,i)=>state.answers[d.id+':'+i]===q.answer).length;
 const status=document.getElementById('quiz-status');if(status)status.textContent='已作答 '+answered+' / '+n+' · 当前答对 '+correct+' 题';
 const btn=document.getElementById('complete-btn'), hint=document.getElementById('completion-hint');
 if(btn){btn.textContent=isComplete(d.id)?'已完成 · 撤销标记':'标记为已完成';btn.classList.toggle('secondary',isComplete(d.id));btn.classList.toggle('primary',!isComplete(d.id));btn.disabled=!isComplete(d.id)&&answered<n}
 if(hint)hint.textContent=isComplete(d.id)?'学习进度已记录在当前浏览器。':answered<n?'完成全部章节练习后即可记录进度。':'练习已完成，错题可在错题本中复习。';
}
function choose(id,i,j){
 const d=content[id],q=d?.quiz?.[i];if(!q||j<0||j>=q.options.length)return;
 const key=id+':'+i;state.answers[key]=j;
 if(j!==q.answer)state.wrong[key]={first:state.wrong[key]?.first??j,last:j,count:(state.wrong[key]?.count||0)+1};
 else delete state.wrong[key];
 save();const node=document.getElementById('q-'+id+'-'+i);
 if(node){const focused=document.activeElement?.dataset?.option;node.outerHTML=questionHtml(d,q,i);const changed=document.getElementById('q-'+id+'-'+i);if(focused!==undefined)changed?.querySelector('[data-option="'+j+'"]')?.focus({preventScroll:true});}
 updateQuizStatus();progressUI();
}
function initChart(scenario){
 let steps=ls(scenario.steps).filter(s=>Number.isFinite(+s.upto)).map(s=>({upto:Math.max(1,Math.min(scenario.bars.length,+s.upto)),note:s.note}));if(!steps.length)steps=[{upto:scenario.bars.length,note:scenario.description}];
 chartState={scenario,steps,index:0,showMarks:true};
 updateChart();
 const c=document.getElementById('lesson-chart');
 if(c&&window.ResizeObserver){ro=new ResizeObserver(()=>updateChart(true));ro.observe(c)}
}
function updateChart(sizeOnly=false){
 if(!chartState)return;
 const {scenario,steps,index,showMarks}=chartState,s=steps[index];
 const c=document.getElementById('lesson-chart');if(c)drawCandles(c,scenario.bars.slice(0,s.upto),scenario.marks||[],showMarks,false);
 if(!sizeOnly){
 document.getElementById('chart-note').innerHTML='<strong>步骤 '+(index+1)+'</strong>'+safe(s.note||'观察图形。');
 document.getElementById('chart-step').textContent=(index+1)+' / '+steps.length;
 document.querySelector('[data-chart="prev"]').disabled=index===0;
 document.querySelector('[data-chart="next"]').disabled=index===steps.length-1;
 }
}
function drawCandles(canvas,bars,marks,showMarks,mini){
 const rect=canvas.getBoundingClientRect();if(rect.width<1||rect.height<1||!bars.length)return;
 const dpr=Math.min(2,window.devicePixelRatio||1),w=rect.width,h=rect.height;
 canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);const ctx=canvas.getContext('2d');if(!ctx)return;ctx.scale(dpr,dpr);
 const styles=getComputedStyle(document.documentElement);
 const color=(x,fallback)=>styles.getPropertyValue(x).trim()||fallback;
 const grid=color('--chart-grid','#dae4de'),muted=color('--muted','#617377'),text=color('--text','#293c38'),up=color('--chart-up','#118466'),down=color('--chart-down','#c95551'),surface=color('--surface','#fff');
 const left=mini?8:12,right=mini?8:(w<400?48:58),top=mini?7:25,bottom=mini?7:30;
 const W=w-left-right,H=h-top-bottom;
 const lo=Math.min(...bars.map(b=>+b[2])),hi=Math.max(...bars.map(b=>+b[1]));
 const spread=Math.max(hi-lo,Math.abs(hi)*.002,.01), max=hi+spread*.12,min=lo-spread*.12;
 const y=v=>top+(max-v)/(max-min)*H;
 const step=W/(bars.length+0.5),x=i=>left+step*(i+.65);const width=Math.max(3,Math.min(19,step*.59));
 ctx.lineWidth=1;ctx.font='11px -apple-system,BlinkMacSystemFont,sans-serif';
 for(let j=0;j<=4;j++){
 const gy=top+j*H/4;ctx.strokeStyle=grid;ctx.beginPath();ctx.moveTo(left,gy);ctx.lineTo(w-right,gy);ctx.stroke();
 if(!mini){ctx.fillStyle=muted;ctx.textAlign='left';ctx.textBaseline='middle';const p=max-(max-min)*j/4;ctx.fillText(p.toFixed(Math.abs(p)>=100?2:2),w-right+5,gy)}
 }
 bars.forEach((b,i)=>{
 const [o,high,low,c]=b.map(Number),xx=x(i);ctx.strokeStyle=c>=o?up:down;ctx.fillStyle=c>=o?up:down;
 ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(xx,y(high));ctx.lineTo(xx,y(low));ctx.stroke();const by=Math.min(y(o),y(c)),bh=Math.max(1.9,Math.abs(y(o)-y(c)));ctx.fillRect(xx-width/2,by,width,bh);
 if(!mini&&(bars.length<=10||i%2===0||i===bars.length-1)){ctx.font='11px -apple-system,BlinkMacSystemFont,sans-serif';ctx.fillStyle=muted;ctx.textAlign='center';ctx.textBaseline='top';ctx.fillText(String(i+1),xx,h-bottom+8)}
 });
 if(showMarks&&!mini){
  ctx.font='12px -apple-system,BlinkMacSystemFont,sans-serif';const used=[];
  for(const m of marks){const i=+m.index,p=+m.price;if(!Number.isInteger(i)||i>=bars.length||i<0||!Number.isFinite(p))continue;
   const xx=x(i),yy=Math.max(top+1,Math.min(top+H-1,y(p)));const label=String(m.label||'');
   if(!label)continue;
   ctx.lineWidth=1;ctx.strokeStyle=muted;ctx.beginPath();ctx.setLineDash([3,3]);ctx.moveTo(xx,yy);ctx.lineTo(w-right,yy);ctx.stroke();ctx.setLineDash([]);ctx.beginPath();ctx.arc(xx,yy,3,0,Math.PI*2);ctx.fillStyle=text;ctx.fill();
   const txt=label.length>13?label.slice(0,12)+'…':label;
   const tw=Math.min(W,ctx.measureText(txt).width+12);
   let lx=Math.max(left,Math.min(w-right-tw,xx-tw/2)),ly=yy-22;
   if(ly<3)ly=yy+7;
   while(used.some(b=>lx<b.x+b.w&&lx+tw>b.x&&ly<b.y+18&&ly+18>b.y)&&ly>16)ly-=19;
   if(ly<0)ly=Math.min(top+H-18,yy+8);
   used.push({x:lx,y:ly,w:tw});ctx.fillStyle=surface;ctx.strokeStyle=grid;ctx.lineWidth=1;ctx.fillRect(lx,ly,tw,18);ctx.strokeRect(lx,ly,tw,18);ctx.fillStyle=text;ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillText(txt,lx+tw/2,ly+9,tw-5)
  }
 }
}
const termIndex=(()=>{const entries={};for(const l of published){for(const t of ls(content[l.id].terms)){const key=(t.en||'').toLowerCase()+'|'+(t.zh||'');if(!entries[key])entries[key]={...t,lessons:[]}; if(!entries[key].lessons.includes(l.id))entries[key].lessons.push(l.id)}}return Object.values(entries).sort((a,b)=>String(a.en).localeCompare(String(b.en)))})();
function renderGlossary(){
 main.innerHTML='<div class="reading tool-page"><h1>术语库</h1><p>来自当前已开放的课程。中英并列，帮助理解英文原版材料。</p><input id="term-filter" class="filter-input" placeholder="输入术语或含义" aria-label="筛选术语"><div id="terms-list"></div></div>';
 drawTerms('');
}
function drawTerms(q){
 const el=document.getElementById('terms-list');if(!el)return;
 const n=q.trim().toLowerCase(),f=termIndex.filter(t=>[t.en,t.zh,t.meaning].join(' ').toLowerCase().includes(n));
 el.innerHTML=f.length?f.map(t=>'<article class="term-card"><strong>'+safe(t.en)+' · '+safe(t.zh)+'</strong><p>'+safe(t.meaning)+'</p><small>相关课程：</small> '+t.lessons.map(id=>'<button data-lesson="'+id+'">'+safe(position(id))+'</button>').join('、')+'</article>').join(''):'<div class="empty">没有匹配的术语</div>'
}
function renderReview(){
 const entries=Object.entries(state.wrong).filter(([k])=>{const [id,i]=k.split(':');return !!content[id]?.quiz?.[+i]});
 main.innerHTML='<div class="reading tool-page"><h1>错题复习</h1><p>答错的题目会自动加入，重新答对后移出错题本。以理解判断依据为目标。</p>'+(!entries.length?'<div class="empty"><h3>目前没有待复习错题</h3><p>完成课程练习后，这里会保存错误记录。</p><button class="primary" data-nav="home">返回课程目录</button></div>':entries.map(([key,record])=>{
 const [id,i]=key.split(':'),q=content[id].quiz[+i];
 return '<article class="term-card"><small>'+safe(position(id)+' '+byId[id].title)+' · 错误 '+record.count+' 次</small><p><strong>'+safe(q.question)+'</strong></p><p>上次选择：'+safe(q.options[record.last]||'')+'</p><button class="primary" data-review-id="'+id+'" data-review-question="'+i+'">重新练习</button></article>'
 }).join(''))+'</div>';
}
function openSearch(){
 if(!dialog.open)dialog.showModal();
 const inpt=document.getElementById('search-input');inpt.value='';search('');setTimeout(()=>inpt.focus(),30)
}
function search(q){
 const n=q.trim().toLowerCase(),results=document.getElementById('search-results');
 if(!n){results.innerHTML='<div class="search-empty">搜索127节课程的标题、知识点、章节编号，以及已开放课程的正文和英文术语。</div>';return}
 const matched=catalog.map(l=>({
 l,score:(l.title.toLowerCase().includes(n)?4:0)+(l.id.toLowerCase().includes(n)||position(l.id)===n?4:0)+(l.topics.join(' ').toLowerCase().includes(n)?2:0)+(l.module.title.toLowerCase().includes(n)?1:0)+(ls(content[l.id]?.terms).map(t=>t.en+' '+t.zh).join(' ').toLowerCase().includes(n)?2:0)+(ls(content[l.id]?.sections).map(s=>s.title+' '+s.body).join(' ').toLowerCase().includes(n)?1:0)})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).slice(0,35);
 results.innerHTML=matched.length?matched.map(({l})=>'<button class="search-result" data-lesson="'+l.id+'"><span><span class="result-title">'+safe(l.title)+'</span><span class="result-meta">'+safe(l.id+' · '+l.module.title)+'</span></span>'+statusTag(l)+'</button>').join(''):'<div class="search-empty">未找到匹配的课程。试试其他关键词。</div>'
}
const termDialog=document.getElementById('term-definition-dialog');
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.termDefinition){
  document.getElementById('term-definition-title').textContent=b.dataset.termZh+'（'+b.dataset.termEn+'）';
  document.getElementById('term-definition-text').textContent=b.dataset.termDefinition;
  termDialog.showModal();return;
 }
 if(b.id==='term-definition-close'){termDialog.close();return}
 if(b.dataset.nav){go(b.dataset.nav);return}
 if(b.dataset.lesson){if(dialog.open)dialog.close();go('lesson',b.dataset.lesson);return}
 if(b.dataset.sideModule){const id=b.dataset.sideModule;if(sideOpen.has(id))sideOpen.delete(id);else sideOpen.add(id);sideNav();document.querySelector('[data-side-module="'+id+'"]')?.focus({preventScroll:true});return}
 if(b.dataset.homeModule){const id=b.dataset.homeModule,y=window.scrollY;if(homeOpen.has(id))homeOpen.delete(id);else homeOpen.add(id);if(heroResize)heroResize.disconnect();renderHome();window.scrollTo({top:y,behavior:'instant'});document.querySelector('[data-home-module="'+id+'"]')?.focus({preventScroll:true});return}
 if(b.dataset.chart&&chartState){const a=b.dataset.chart;chartState.index=a==='reset'?0:Math.min(chartState.steps.length-1,Math.max(0,chartState.index+(a==='next'?1:-1)));updateChart();return}
 if(b.dataset.answerId){choose(b.dataset.answerId,+b.dataset.question,+b.dataset.option);return}
 if(b.dataset.complete){const id=b.dataset.complete;if(isComplete(id))delete state.completed[id];else state.completed[id]=true;save();sideNav();updateQuizStatus();const tag=document.querySelector('.lesson-meta .tag');if(tag){tag.outerHTML=statusTag(byId[id]);}return}
 if(b.dataset.reviewId){const key=b.dataset.reviewId+':'+b.dataset.reviewQuestion;delete state.answers[key];save();go('lesson',b.dataset.reviewId,'q-'+b.dataset.reviewId+'-'+b.dataset.reviewQuestion);return}
 if(b.id==='menu-button'){openMenu();return}
 if(b.id==='close-menu'){closeMenu();return}
 if(b.id==='search-button'){openSearch();return}
 if(b.id==='close-search'){dialog.close();return}
 if(b.id==='theme-button'){state.theme=state.theme==='dark'?'light':'dark';document.documentElement.classList.toggle('dark',state.theme==='dark');save();if(chartState)updateChart(true);else if(route.page==='home'){heroResize?.disconnect();renderHome()}return}
});
document.addEventListener('input',e=>{
 if(e.target.id==='search-input')search(e.target.value);else if(e.target.id==='term-filter')drawTerms(e.target.value)
});
document.addEventListener('change',e=>{if(e.target.id==='mark-toggle'&&chartState){chartState.showMarks=e.target.checked;updateChart(true)}});
document.getElementById('overlay').addEventListener('click',closeMenu);
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openSearch()}else if(e.key==='Escape')closeMenu()});
window.addEventListener('hashchange',loadRoute);mobileQuery.addEventListener?.('change',syncSidebar);
window.addEventListener('resize',()=>{if(!window.ResizeObserver&&chartState)updateChart(true)});
document.documentElement.classList.toggle('dark',state.theme==='dark');
loadRoute();
})();
