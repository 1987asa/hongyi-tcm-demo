'use strict';
function examples(r){
 return [r.qa?books[0].qa[6].question:'哪首方记载了「'+r.symptom+'」？',r.name+'由哪些药物组成？',books[r.book].qa[r.missing].question];
}
function retrieve(input){
 const query=fold(input);
 const refuse=(answer)=>({answer,refs:[]});
 if(/归经|禁忌|毒性|可以吃|能吃|适合我|推荐|诊断|怎么治|能治|功效|用法|剂量|如何服|能否|孕妇|副作用/.test(query))
  return refuse('已入库的演示条目没有足够依据回答这个问题。仅支持文献核查，不提供诊疗建议。');
 const named=records.filter(r=>query.includes(fold(r.name)));
 if(named.length>1)return refuse('请每次查询一首方剂，以便逐条核对引文。');
 const missing=()=>refuse('当前知识库尚未收录这条方剂记录，无法提供可靠引文。请先完成知识入库。');
 const explicit=named[0];
 if(explicit&&!byId(explicit.id))return missing(explicit);
 const fromSymptom=items.find(r=>query.includes(fold(r.symptom))||(r.id===0&&query.includes('盗汗')));
 const target=explicit?byId(explicit.id):fromSymptom;
 if(target&&query.includes('书')&&/出自|哪本|来源/.test(query))
  return {answer:'「'+target.name+'」可见于《'+target.source+'》第 '+target.page+' 页。',refs:[{r:target,pos:0}]};
 const symptoms=records.filter(r=>query.includes(fold(r.symptom))||(r.id===0&&query.includes('盗汗')));
 if(!explicit&&!fromSymptom&&symptoms.length)return missing(symptoms[0]);
 if(fromSymptom&&!explicit&&(/哪|方|什么/.test(query)||query===fold(fromSymptom.symptom)||query==='盗汗')){
  if(fromSymptom.id===0&&query===fold(books[0].qa[6].question)){
   return {answer:'原文对应的方名是「'+books[0].qa[6].answer+'」。',refs:[{r:fromSymptom,pos:0}],replay:true};
  }
   return {answer:'原文对应的方名是「'+fromSymptom.name+'」。',refs:[{r:fromSymptom,pos:0}]};
 }
 if(explicit){
  const rest=query.replace(fold(target.name),'');
  if(!rest||/^(的)?(有|包含|由|包括|都用|用|含有)?(哪些|什么|几味)?(药物|药材|中药|药味|药|成分|组方|组成|配方|组成药物)(组成|构成|是什么|有哪些|有几味|吗)?$/.test(rest)){
   return {answer:'「'+target.name+'」条下列有'+target.herbs.length+'味药物，分别为'+target.herbs.join('、')+'。',refs:[{r:target,pos:1,herbs:true}]};
  }
  if(/^(的)?(原文|条文|记载|出处|来源|记载了什么|是什么)$/.test(rest))
   return {answer:'以下为「'+target.name+'」条的参考转录。',refs:[{r:target,pos:0,full:true}]};
 }
 const list=explicit?[target]:items;
 const herb=list.flatMap(r=>r.herbs).sort((a,b)=>b.length-a.length).find(h=>query.includes(fold(h)));
 if(herb){
  const match=list.filter(r=>r.herbs.includes(herb));
  const remainder=query.replace(fold(herb),'');
  if(!remainder||/^(哪些方剂|有哪些方剂|哪些方|哪几首方剂|什么方剂)(有|含|含有|包含|用到|使用)$/.test(remainder)||/^(出现在哪些方剂中|有哪些方剂|在哪些方中|在哪些方剂中)$/.test(remainder)){
   return {answer:'已入库条目中，'+match.map(r=>'「'+r.name+'」').join('、')+'记载了「'+herb+'」。',refs:match.map(r=>({r,pos:r.herbs.indexOf(herb)+1}))};
  }
 }
 const hits=query.length>1?list.filter(r=>r.indexed.includes(query)):[];
 if(hits.length)return {answer:'在以下方剂中找到了连续匹配的原文。',refs:hits.map(r=>({r,pos:0,full:true}))};
 return refuse('在当前条目中未找到可核对的答案。可尝试输入方名、药名或连续原文，或选择下方示例。');
}
function qaPage(){
 const r=current(),ready=byId(chosen);
 view.innerHTML='<div class="work">'+title(4,'溯源问答')+'<div class="row between"><h1>循文问方</h1><button id="scope">已入库 '+items.length+' 首方剂　↗</button></div>'+
 '<div class="split qa"><section class="panel chat"><div class="row between"><b>岐黄问答</b><small>本机知识库 · 规则检索</small></div>'+
 '<div id="answer" aria-live="polite"></div><div id="suggest">'+examples(r).map((x,i)=>'<button data-ask="'+i+'">↗　'+x+'</button>').join('')+'</div>'+
 '<form id="ask"><input aria-label="提出问题" maxlength="100" required placeholder="输入方名、药名或示例问题…" autocomplete="off"><button>提问 ↑</button></form></section>'+
 '<section id="proof" class="panel"></section></div></div>';
 $('#scope').onclick=()=>go('store');
 let serial=0;
 function show(ref){
  const {r:t,pos,herbs,full}=ref;
  $('#proof').innerHTML='<div class="row between"><b>引文回查</b><button id="large">放大原图 ↗</button></div>'+reader(t)+
   '<div class="citation">'+(full?t.excerpt.join(' '):herbs?[...new Set(t.quotes)].join(' '):pos?t.quotes[pos-1]:t.excerpt[0])+'</div>'+
   (herbs?pills(t):'')+next('在图谱中查看','openGraph');
  let anchor=pos;
  const locate=bindReader(t,$('#proof'));
  locate(pos,pos?2:1.5);
  $('#large').onclick=()=>evidence(t,anchor);
  $$('[data-anchor]').forEach(el=>el.onclick=()=>{anchor=+el.dataset.anchor;locate(anchor,3)});
  $('#openGraph').onclick=()=>go('graph/'+t.id);
 }
 function empty(msg){
  $('#proof').innerHTML='<div class="noProof"><img src="logo.svg" alt=""><h3>'+msg+'</h3><p>仅展示已入库条目的证据。</p></div>'+next(ready?'浏览知识图谱':'前往知识入库');
  goButton(ready?'graph':'store');
 }
 async function ask(txt,instant=false){
  if(!txt.trim())return;
  const seq=++serial,owner=token;
  const body=$('#answer');
  body.innerHTML='<div class="bubble">'+escapeText(txt)+'</div><div class="reply"></div>';
  $('#proof').replaceChildren();
  for(const step of ['解析问题','检索入库条目','核对原文依据']){
   if(owner!==token||seq!==serial)return;
   $('.reply').textContent=step+' …';
   if(!fast&&!instant)await pause(290);
  }
  if(owner!==token||seq!==serial)return;
  const result=retrieve(txt);
  $('.reply').innerHTML='<small>'+(result.replay?'项目问答记录 · 本地复现':result.refs.length?'已匹配原文':'证据不足')+'</small><p>'+escapeText(result.answer)+'</p>'+
    result.refs.map(({r:t},i)=>'<button data-ref="'+i+'">['+(i+1)+'] '+t.name+' · 第 '+t.page+' 页 ↗</button>').join('');
  if(!result.refs.length){empty('暂无可引用原文');return}
  $$('[data-ref]').forEach(el=>el.onclick=()=>show(result.refs[+el.dataset.ref]));
  show(result.refs[0]);
 }
 $('#ask').onsubmit=e=>{e.preventDefault();ask($('#ask input').value);$('#ask input').value=''};
 $$('[data-ask]').forEach(el=>el.onclick=()=>ask(examples(r)[+el.dataset.ask]));
 ask(examples(r)[0],true);
}

function graphPage(id){
 let core=byId(id)||byId(chosen)||items[0],selected=core.name;
 let expanded=new Set([core.id]),filter='全部',zoom=1,dx=0,dy=0;
 const types=['文献','药物','病证','方剂'];
 const kind=n=>items.some(r=>r.name===n)?'方剂':items.some(r=>r.source===n)?'文献':items.some(r=>r.symptom===n)?'病证':'药物';
 const related=n=>items.filter(r=>r.edges.some(([a,,b])=>n===a||n===b));
 const names=[...new Set(items.flatMap(r=>r.edges.flatMap(([a,,b])=>[a,b])))];
 view.innerHTML='<div class="work graph">'+title(5,'知识图谱')+'<div class="row between"><h1>方药关系</h1><form class="row" id="find"><input list="indexNames" placeholder="搜索已入库实体" aria-label="搜索图谱" required autocomplete="off"><datalist id="indexNames">'+names.map(n=>'<option value="'+n+'"></option>').join('')+'</datalist><button>搜索</button></form></div>'+
 '<div class="graphSplit"><div class="panel field"><div class="filters">'+['全部','药物','文献','病证'].map(v=>'<button data-filter="'+v+'">'+v+'</button>').join('')+'</div>'+
 '<svg id="net" viewBox="0 0 760 450" aria-label="方剂与关联实体，可拖动节点或空白处"><g id="world"></g></svg>'+
 '<div class="row between"><button id="all">展开全库</button><small id="graphStats"></small><div class="tools"><button id="minus" aria-label="缩小图谱">−</button><button id="fit" aria-label="重置视图">100%</button><button id="plus" aria-label="放大图谱">＋</button></div></div></div><aside class="panel" id="detail"></aside></div></div>';
 const svg=$('#net'),world=$('#world');
 let coords={},vertices=[],links=[],drag;
 function transform(){
  world.setAttribute('transform','translate('+(380+dx)+' '+(225+dy)+') scale('+zoom+') translate(-380 -225)');
  $('#fit').textContent=Math.round(zoom*100)+'%';
 }
 function reset(){zoom=1;dx=0;dy=0;transform()}
 function position(){
  for(const [i,n] of vertices.entries())$('#n'+i).setAttribute('transform','translate('+coords[n].join(' ')+')');
  for(const [i,[a,,b]] of links.entries()){
   const [x,y]=coords[a],[xx,yy]=coords[b],edge=$('#e'+i);
   edge.firstElementChild.setAttribute('d','M'+x+' '+y+'L'+xx+' '+yy);
   edge.lastElementChild.setAttribute('x',(x+xx)/2);
   edge.lastElementChild.setAttribute('y',(y+yy)/2-5);
  }
 }
 function draw(){
  const rows=items.filter(t=>expanded.has(t.id));
  links=rows.flatMap(t=>t.edges.filter(([a,,b])=>filter==='全部'||kind(a)===filter||kind(b)===filter));
  vertices=[...new Set(links.flatMap(([a,,b])=>[a,b]))];
  if(!vertices.includes(selected))selected=core.name;
  coords={};
  if(rows.length===1){
   coords[core.name]=[380,225];
   const others=vertices.filter(n=>n!==core.name);
   others.forEach((n,i)=>{
    const a=(i+.5)*2*Math.PI/others.length-Math.PI/2;
    coords[n]=[380+255*Math.cos(a),225+175*Math.sin(a)];
   });
  }else{
   const cols=[vertices.filter(n=>kind(n)==='文献'||kind(n)==='病证'),rows.map(t=>t.name),vertices.filter(n=>kind(n)==='药物')];
   const last=cols.pop();
   if(last.length>7)cols.push(last.filter((_,i)=>i%2===0),last.filter((_,i)=>i%2));else cols.push(last);
   cols.forEach((col,j)=>col.forEach((n,i)=>coords[n]=[[102,318,cols.length===4?500:622,680][j],225+(i-(col.length-1)/2)*Math.min(140,390/Math.max(col.length-1,1))]));
  }
  world.innerHTML=links.map(([,label],i)=>'<g id="e'+i+'"><path/><text class="edge">'+(rows.length===1?label:'')+'</text></g>').join('')+
   vertices.map((n,i)=>{
    const w=Math.max(n.length*19+26,82);
    return '<g class="node type'+types.indexOf(kind(n))+'" id="n'+i+'" role="button" tabindex="0" aria-label="'+n+'"><rect x="'+(-w/2)+'" y="-22" width="'+w+'" height="44" rx="22"/><text y="6">'+n+'</text></g>';
   }).join('');
  $$('.node').forEach((el,i)=>{el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(vertices[i])}}});
  $$('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.filter===filter));
  $('#graphStats').textContent=vertices.length+' 个节点 · '+links.length+' 条关系';
  $('#all').textContent=expanded.size===items.length?'聚焦当前方剂':'展开全库';
  $('#all').disabled=items.length===1;
  position();reset();detail();
 }
 function detail(){
  const records=related(selected);
  $$('.node').forEach((el,i)=>el.classList.toggle('selected',vertices[i]===selected));
  $('#detail').innerHTML='<small>'+kind(selected)+'　/　节点详情</small><h2>'+selected+'</h2>'+
   records.map(t=>{
    const pos=t.herbs.indexOf(selected)+1;
    return '<div class="legend"><button data-core="'+t.id+'">'+t.name+' ↗</button><small>《'+t.source+'》第 '+t.page+' 页</small><p>'+(pos?t.quotes[pos-1]:t.excerpt[0])+'</p><button data-show="'+t.id+'">回溯原图 →</button></div>';
   }).join('')+
   (kind(selected)==='方剂'?pills(records[0]):'')+
   '<p class="subtle">点击实体展开关联方剂。拖动节点调整布局，拖动空白处平移。</p><button id="restart">返回古籍识别 →</button>';
  $$('[data-show]').forEach(el=>el.onclick=()=>{const t=byId(+el.dataset.show);evidence(t,t.herbs.indexOf(selected)+1)});
  $$('[data-core]').forEach(el=>el.onclick=()=>{core=byId(+el.dataset.core);selected=core.name;expanded=new Set([core.id]);filter='全部';draw()});
  $$('[data-anchor]').forEach(el=>el.onclick=()=>{filter='全部';pick(records[0].herbs[+el.dataset.anchor-1])});
  $('#restart').onclick=()=>go('scan');
 }
 function pick(n){
  selected=n;
  if(kind(n)==='方剂')core=items.find(t=>t.name===n);
  const size=expanded.size;
  related(n).forEach(r=>expanded.add(r.id));
  if(size!==expanded.size||!vertices.includes(n))draw();else detail();
 }
 const point=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
 svg.onpointerdown=e=>{
  const el=e.target.closest('.node'),n=el?vertices[+el.id.slice(1)]:null;
  drag={p:point(e),n,start:n?[...coords[n]]:[dx,dy],moved:false};
  svg.setPointerCapture(e.pointerId);
 };
 svg.onpointermove=e=>{
  if(!drag)return;
  const pt=point(e),x=pt.x-drag.p.x,y=pt.y-drag.p.y;
  if(Math.hypot(x,y)<4&&!drag.moved)return;
  drag.moved=true;
  if(drag.n){coords[drag.n]=[drag.start[0]+x/zoom,drag.start[1]+y/zoom];position()}
  else{dx=drag.start[0]+x;dy=drag.start[1]+y;transform()}
 };
 svg.onpointerup=()=>{if(drag?.n&&!drag.moved)pick(drag.n);drag=null};
 svg.onpointercancel=()=>drag=null;
 function scale(d){zoom=Math.min(2.6,Math.max(.5,zoom+d));transform()}
 svg.onwheel=e=>{e.preventDefault();scale(e.deltaY<0?.1:-.1)};
 $('#minus').onclick=()=>scale(-.2);$('#plus').onclick=()=>scale(.2);$('#fit').onclick=draw;
 $$('[data-filter]').forEach(b=>b.onclick=()=>{filter=b.dataset.filter;draw()});
 $('#all').onclick=()=>{expanded=expanded.size===items.length?new Set([core.id]):new Set(items.map(r=>r.id));filter='全部';selected=core.name;draw()};
 $('#find').onsubmit=e=>{
  e.preventDefault();const key=fold($('#find input').value);
  const n=key&&(names.find(v=>fold(v)===key)||names.find(v=>fold(v).includes(key)));
  if(!n)return toast('当前知识库没有这个实体');
  core=related(n)[0];filter='全部';expanded=new Set(related(n).map(t=>t.id));selected=n;draw();
 };
 draw();
}
