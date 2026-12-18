'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const view=$('#view'), dialog=$('#modal');
const escapeText=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const arrow='<svg viewBox="0 0 38 14" aria-hidden="true"><path d="M0 7H36L29 1M36 7L29 13"/></svg>';
const next=(text,id='next')=>'<button class="next" id="'+id+'"><span>'+text+'</span>'+arrow+'</button>';
const title=(num,txt)=>'<div class="eyeline"><span>0'+num+'</span><i></i>'+txt+'</div>';
const heading=(a,b='')=>'<div class="sectionhead"><b>'+a+'</b><hr><span>'+b+'</span></div>';
const byId=i=>items.find(r=>r.id===i);
let items=[], chosen=Number(sessionStorage.getItem('qinglan-book'))||0,fast=false,busy=false,token=0,notifyTimer,skip=null;
if(![0,1,2].includes(chosen))chosen=0;
const current=()=>records[chosen];
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function toast(text){
 $('#toast').textContent=text;$('#toast').hidden=false;
 clearTimeout(notifyTimer);notifyTimer=setTimeout(()=>$('#toast').hidden=true,3200);
}
function modal(html){
 $('#content').innerHTML=html;
 if(!dialog.open)dialog.showModal();
}
function go(route){
 if(location.hash==='#'+route)render();
 else location.hash=route;
}
function goButton(route){$('#next').onclick=()=>go(route)}
function selectBook(i){chosen=i;sessionStorage.setItem('qinglan-book',i);}
function setMenu(open){
 $('#controls').hidden=!open;$('#menu').setAttribute('aria-expanded',open);
 $('#summary').textContent='已入库 '+items.length+' 首方剂 · 当前样本为'+current().name;
}
function reader(r){
 return '<div class="reader"><div class="folio"><i>'+(r.book===0?'卷六':'书影')+'</i><strong>'+r.source+'</strong><span>第 '+r.page+' 页</span></div>'+
 '<div class="mat"><button class="facsimile" aria-label="放大或还原书影"><span class="leaf"><img src="'+r.scan+'" alt="'+r.source+'书影"><i></i></span></button><div class="locator"></div></div>'+
 '<div class="caption"><button class="focus">⌖　原文定位</button><div class="tools"><button class="less" aria-label="缩小">−</button><button class="reset" aria-label="还原书影">100%</button><button class="more" aria-label="放大">＋</button></div></div></div>';
}
function bindReader(r,host,position=0){
 const el=k=>host.querySelector(k);
 let zoom=1,pos=position,show=true;
 function update(){
  const [x,y,x2,y2]=r.anchors[pos]||r.diff[4],h=heights[r.book];
  const cx=(x+x2)/32,cy=(y+y2)*50/h;
  const shift=v=>Math.max((1-zoom)*100,Math.min(0,50-zoom*v));
  el('.leaf').style.transformOrigin='0 0';
  el('.leaf').style.transform='translate('+shift(cx)+'%,'+shift(cy)+'%) scale('+zoom+')';
  el('.facsimile').style.aspectRatio='1600/'+h;
  Object.assign(el('.leaf i').style,{left:x/16+'%',top:y*100/h+'%',width:(x2-x)/16+'%',height:(y2-y)*100/h+'%'});
  el('.locator').style.left=cx+'%';el('.locator').style.top=y*100/h+'%';
  el('.locator').textContent=pos===0?'方名':r.herbs[pos-1]||'校读';
  el('.leaf i').hidden=!show;el('.locator').hidden=zoom>1||!show;
  el('.focus').setAttribute('aria-pressed',show);
  el('.reset').textContent=zoom*100+'%';
  el('.less').disabled=zoom<=1;el('.more').disabled=zoom>=4;
 }
 function locate(i,z=1){pos=i;zoom=z;show=true;update();}
 el('.focus').onclick=()=>{show=!show;update()};
 el('.facsimile').onclick=()=>{zoom=zoom>1?1:2;update()};
 el('.reset').onclick=()=>locate(0);
 for(const [key,step] of [['.less',-.5],['.more',.5]])el(key).onclick=()=>{zoom=Math.min(4,Math.max(1,zoom+step));update()};
 update();return locate;
}
function evidence(r,pos=0){
 modal(reader(r)+'<div class="sourceQuote">'+escapeText(pos?r.quotes[pos-1]:r.excerpt[0])+'</div><a target="_blank" rel="noopener" href="'+books[r.book].url+'">查看原书来源 ↗</a>');
 const locate=bindReader(r,dialog,pos);locate(pos,pos?2.5:1.5);
}
function pills(r,attr='data-anchor'){
 return '<div class="drugs">'+r.herbs.map((h,i)=>'<button '+attr+'="'+(i+1)+'">'+h+'</button>').join('')+'</div>';
}
function shelf(){
 view.innerHTML='<div class="shelf">'+title(1,'古籍识别')+'<h1>选一卷古籍，读一首方</h1>'+
 '<p class="subtitle">选择书影，回放从版面分析到文字识别的过程。</p><div class="books">'+
 books.map((b,i)=>'<button class="choice" aria-pressed="'+(chosen===i)+'" data-id="'+i+'"><span class="cover"><i></i><b>'+b.name+'</b><em>藏本</em><u></u></span><strong>'+b.name+'</strong><small>第 '+b.page+' 页　·　'+records[i].name+'</small></button>').join('')+
 '</div><div class="row centered launch">'+next('开始识别')+'<button id="look">查看书影 ↗</button></div><div id="launchNote"></div>'+
 (!tourMode?'<a class="playTour" href="?tour=1">▷　完整演示 · 自动播放</a>':'')+'</div>';
 function mark(){
  $$('.choice').forEach((c,i)=>c.setAttribute('aria-pressed',chosen===i));
  $('#launchNote').textContent=(byId(chosen)?'条目已入库':'待入库')+'　·　使用预存 OCR 结果'+(fast?'，跳过动画':'，约 16 秒');
 }
 $$('.choice').forEach((b,i)=>b.onclick=()=>{selectBook(i);mark()});
 $('#look').onclick=()=>evidence(current());
 $('#next').onclick=()=>scan();
 mark();
}
function scan(){
 const r=current(),b=books[chosen];
 const stages=['书影预处理','DocSAM 版面分析','竖排文字区域检测','TongGuOCR 文字识别','双引擎交叉校验','文本校勘与整理'];
 view.innerHTML='<div class="work scan">'+title(1,'识别过程回放')+'<div class="row between"><h1>'+b.name+' <small>第 '+b.page+' 页</small></h1><button id="back">← 重选古籍</button></div><div class="split"><div class="scanner"><img alt="古籍版面分析示意" src="'+b.image+'"><div class="regions"></div><i></i></div><div class="run"><div class="row between"><b id="phase"></b><span id="pct"></span></div><progress max="100"></progress><ol>'+
 stages.map(x=>'<li>'+x+'</li>').join('')+'</ol><div class="ocrSample"></div><small>区域框与进度为示意，文字取自项目识别记录。</small><div id="scanAction"><button id="skip">跳过回放 →</button></div></div></div></div>';
 const initial=performance.now(),t=++token;
 $('#back').onclick=()=>render();
 const columns=[20,25,31][chosen];
 $('.regions').innerHTML=Array.from({length:columns},()=>'<span></span>').join('');
 const blocks=$$('.regions span'),steps=$$('.run li');
 const original=b.ocr.replace(/\s/g,'');
 function tick(now){
  if(t!==token)return;
  const p=Math.min(1,(now-initial)/16000), stage=[.1,.23,.36,.76,.9,1].filter(v=>p>=v).length;
  $('#phase').textContent=stages[stage]||'识别完成';
  $('#pct').textContent=Math.floor(p*100)+'%';$('progress').value=p*100;
  steps.forEach((el,i)=>el.className=i<stage?'done':i===stage?'active':'');
  $('.scanner').dataset.step=stage;
  const fraction=Math.max(0,Math.min(1,(p-.36)/.4));
  blocks.forEach((el,i)=>el.className=i<columns*fraction?'complete':'');
  $('.ocrSample').textContent=stage===6?b.ref.slice(...r.range).join('').slice(0,70):stage===5?'校对候选　'+r.diff[1]+' → '+r.diff[2]:stage===4?'对照识别记录，保留疑难字供校读。':stage<3?'准备竖排阅读顺序，从右至左。':original.slice(0,Math.ceil(original.length*fraction)).slice(-65);
  if(stage===6){
   skip=null;$('#scanAction').innerHTML=next('查看识别结果');goButton('review');return;
  }
  setTimeout(()=>{if(token===t)tick(performance.now())},90);
 }
 skip=()=>{if(t===token){tick(initial+16001);token++}};
 $('#skip').onclick=skip;
 if(fast)skip();else tick(initial);
}
function review(){
 const r=current(),b=books[r.book],d=r.diff;
 view.innerHTML='<div class="layout"><div class="copy">'+title(2,'识别结果校读')+
 '<div class="heading"><h2>'+r.name+'</h2><em>方錄</em></div><div class="quote">'+r.symptom+'</div><div class="lines">'+
 '<div class="row between reviewTabs"><button id="compare">校读对照</button><button id="raw">整页文本 ↗</button><button id="extract">实体抽取</button></div><div id="readArea"></div></div>'+
 next(byId(chosen)?'查看入库结果':'预览入库')+'</div>'+reader(r)+'</div>';
 const locate=bindReader(r,view);
 function panel(extract){
  $('#compare').setAttribute('aria-pressed',!extract);$('#extract').setAttribute('aria-pressed',extract);
  $('#readArea').innerHTML=(extract?
   '<dl><dt>方名</dt><dd>'+r.name+'</dd><dt>病证</dt><dd>'+r.symptom+'</dd><dt>炮制</dt><dd>'+r.method+'</dd><dt>剂量</dt><dd>'+r.dose+'</dd></dl><small>依据参考转录选编，字段可回查书影。</small>':
   heading('原文对照','节选')+'<div class="line"><small>识别</small><span>'+d[0]+' <del>'+d[1]+'</del> '+d[3]+'</span></div><div class="line"><small>参考</small><span>'+d[0]+' <mark>'+d[2]+'</mark> '+d[3]+'</span></div><button class="proof">放大核对引文 ↗</button>')+
  heading('方中药物',r.herbs.length+' 味')+pills(r);
  if($('.proof'))$('.proof').onclick=()=>locate(-1,4);
  $$('[data-anchor]').forEach(el=>el.onclick=()=>{locate(+el.dataset.anchor,2.5);$$('[data-anchor]').forEach(b=>b.setAttribute('aria-pressed',el===b))});
 }
 $('#raw').onclick=()=>modal('<h2>'+b.name+' · 第 '+b.page+' 页</h2><p>左侧为模型已保存的块识别结果，右侧为单独整理的参考转录。两者均可能有误。</p><div class="columns"><article><h3>原始 OCR</h3>'+escapeText(b.ocr.replace(/\s+/g,' '))+'</article><article><h3>参考转录</h3>'+b.ref.map(escapeText).join('<br>')+'</article></div>');
 $('#extract').onclick=()=>panel(true);$('#compare').onclick=()=>panel(false);panel(false);
 goButton('store');
}

function storePage(previous){
 const r=current(),saved=!!byId(chosen);
 const now=totals(items),after=saved?now:totals([...items,r]);
 const metrics=['书影页','方剂','图谱节点','关系'].map((k,i)=>{
  const start=previous?previous[i]:now[i],end=after[i];
  return '<div>'+k+'<strong>'+start+(start===end?'':' <small>→</small> '+end)+'</strong></div>';
 }).join('');
 view.innerHTML='<div class="work">'+title(3,'知识入库')+'<div class="row between"><h1>'+(previous?'入库完成':saved?'已收录条目':'确认入库')+'</h1><button class="textLink" id="returnReview">返回校读 ↗</button></div>'+
 '<div class="split library"><section class="panel">'+
 '<div class="row"><button class="thumb" aria-label="查看原图"><img src="'+r.scan+'" alt=""></button><div><h2>'+r.name+'</h2><small>'+r.source+' · 第 '+r.page+' 页</small></div></div>'+
 heading('原文证据','参考转录')+'<div class="citation">'+r.excerpt[0]+'</div>'+
 '<dl><dt>病证</dt><dd>'+r.symptom+'</dd><dt>药物</dt><dd>'+r.herbs.join('、')+'</dd><dt>炮制</dt><dd>'+r.method+'</dd><dt>剂量</dt><dd>'+r.dose+'</dd></dl>'+
 '<div id="action">'+(saved?'<div class="good">✓ 已保存至本机演示库</div>'+next('进入溯源问答'):next('确认入库','commit'))+'</div></section>'+
 '<section class="panel"><div class="row between"><h3>本机知识库</h3><small>'+(previous?'本次变化':saved?'当前统计':'预计变化')+'</small></div><div class="metrics">'+metrics+'</div>'+
 heading('已入库方剂',items.length+' 首')+items.map(e=>'<button class="dbRow" data-row="'+e.id+'"><b>'+e.name+'</b><small>'+e.source+' · '+e.page+' 页　↗</small></button>').join('')+
 '<p class="subtle">同页方剂共享书影，重名药物合并为同一节点。数据保存在当前浏览器。</p><button id="before">'+(saved?'查看知识图谱':'入库前试问 →')+'</button></section></div></div>';
 $('#returnReview').onclick=()=>go('review');
 $('.thumb').onclick=()=>evidence(r);
 $('#before').onclick=()=>go(saved?'graph':'qa');
 $$('[data-row]').forEach(btn=>btn.onclick=()=>evidence(byId(+btn.dataset.row)));
 if(saved){goButton('qa');return}
 $('#commit').onclick=async()=>{
  if(busy)return;
  busy=true;const owner=token;
  try{
   const stages=['整理文献与页码','检查引文及坐标','保存条目、索引与关系'];
   for(const [n,name] of stages.entries()){
    if(token!==owner)return;
    $('#action').innerHTML='<p>'+name+' …</p><progress max="3" value="'+(n+1)+'"></progress>';
    if(n===1&&(!r.anchors.length||!r.indexed))throw Error('缺少引文依据');
    if(!fast)await pause(650);
   }
   if(token!==owner)return;
   items=await library('put',r);
   if(token===owner)storePage(now);
  }catch(e){if(owner===token)storePage();toast('写入失败，请确认浏览器允许保存本地数据。')}
  finally{busy=false}
 };
}
