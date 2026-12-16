'use strict';
const $ = id => document.getElementById(id);
const icons = {
  info:'M12 11v6m0-10v.4M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
  code:'M8 6 2 12l6 6m8-12 6 6-6 6M14 3l-4 18', book:'M2 4q5-2 10 1 5-3 10-1v16q-5-2-10 1-5-3-10-1ZM12 5v16',
  down:'M5 9l7 7 7-7',left:'M15 6l-6 6 6 6',right:'M9 6l6 6-6 6',minus:'M5 12h14',plus:'M5 12h14M12 5v14',
  expand:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',external:'M10 5H4v15h15v-6M14 3h7v7m0-7L10 14',
  chat:'M3 5q0-2 2-2h14q2 0 2 2v11q0 2-2 2H9l-6 4ZM8 9h8m-8 4h5',
  scan:'M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5M7 8h10m-5 0v9m-3 0h6',
  graph:'M15 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M8 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0m14 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0M10 8l-4 7m8-7 4 7M8 18h8',
  rotate:'M3 4v6h6M3 10a9 9 0 0 1 17-2M21 20v-6h-6m6 0A9 9 0 0 1 4 16',
  send:'M21 3 3 10l8 3 3 8Zm0 0L11 13',copy:'M9 9h12v12H9ZM15 6V3H3v12h3',
  shield:'M12 2 3 6v6q0 6 9 10 9-4 9-10V6ZM8 12l3 3 5-6',close:'M6 6l12 12M6 18 18 6',
  locate:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 1v5m0 12v5M1 12h5m12 0h5M12 11v2',
  sparkle:'M10 3q0 10 9 10-9 0-9 9 0-9-9-9 9 0 9-10ZM19 2v6m-3-3h6'
};
const icon = key => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[key]+'"/></svg>';
document.querySelectorAll('[data-icon]').forEach(el=>{
  el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon));
  if(el.title) el.setAttribute('aria-label',el.title);
});

// Each example refers to reference lines and manually checked regions in source pixels.
const cases = [
  [[6,[6],['牡蠣散'],[[1076,184,1128,610]]],
   [5,[9],['惡風'],[[899,186,951,481]]],
   [7,[4,5],['米飲','減一服'],[[1195,758,1248,934],[1137,315,1188,567]]],
   [8]],
  [[1,[17],['則津液流通'],[[535,699,601,1058]]],
   [3,[18,19],['水也','濕也'],[[477,943,537,1162],[417,275,476,485]]],
   [2],[4]],
  [[9,[20],['化飲食'],[[553,300,604,578]]],
   [11,[20],['消留滯'],[[553,190,604,457]]],
   [10],[12]]
];
// Selected formula-to-ingredient edges, with reference line indices for every link.
const maps = [
  [['牡蠣散',6,{'牡蠣':7,'麻黃根':7,'黃芪':7}],['防風湯',9,{'防風':10,'澤瀉':10,'牡蠣':10,'桂枝':11}]],
  [['三仙丸',4,{'南星':5,'半夏':5,'香附子':8}],['沉香和中丸',11,{'陳皮':12,'枳殻':12,'青皮':12,'檳榔':12,'木香':12,'黃芩':13,'青礞石':13,'大黃':13,'沉香':13,'滑石':14,'黑牽牛':14}]],
  [['新法半夏湯',3,{'縮砂仁':5,'神麴':5,'草果仁':5,'橘紅':5,'白豆蔻仁':6,'丁香':6,'甘草':6,'大半夏':6}],['丁香五套丸',12,{'半夏':16,'白术':16,'陳皮':16,'茯苓':16,'丁香':17,'木香':17,'青皮':17,'陳姜':17}],['縮砂丸',22,{'縮砂仁':24,'高良姜':24,'天南星':24}]]
];
let index=0, book, tab='ask', activeCase, offset=0, boxes=[], zoom=1, raw=true;
const scrollArea=document.querySelector('.scroll'), sheet=document.querySelector('.sheet');
function draw(){
  const image=$('scan');
  if(!image.naturalWidth) return;
  const style=getComputedStyle(scrollArea);
  const width=scrollArea.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight);
  const height=scrollArea.clientHeight-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom);
  sheet.style.width=Math.floor(Math.min(width-1,(height-1)*image.naturalWidth/image.naturalHeight)*zoom)+'px';
  $('boxes').replaceChildren();
  for(const [x,y,r,b] of boxes){
    const marker=document.createElement('i');
    const horizontal=v=>v/image.naturalWidth*100+'%', vertical=v=>v/image.naturalHeight*100+'%';
    Object.assign(marker.style,{left:horizontal(x),top:vertical(y),width:horizontal(r-x),height:vertical(b-y)});
    $('boxes').append(marker);
  }
  $('fit').textContent=Math.round(zoom*100)+'%';
  $('out').disabled=zoom<=1;
  $('in').disabled=zoom>=4;
}
function setZoom(value,point){
  zoom=Math.min(4,Math.max(1,value));
  draw();
  const box=!$('boxes').hidden && boxes[0];
  const [x,y]=point || (box ? [(box[0]+box[2])/3200,(box[1]+box[3])/(2*$('scan').naturalHeight)] : [.5,.5]);
  scrollArea.scrollTo(sheet.offsetLeft+x*sheet.offsetWidth-scrollArea.clientWidth/2,
                      sheet.offsetTop+y*sheet.offsetHeight-scrollArea.clientHeight/2);
}
function highlight(show){
  $('boxes').hidden=!show;
  $('highlight').setAttribute('aria-pressed',String(show));
}
function locate(regions=[]){
  boxes=regions;
  $('highlight').disabled=!boxes.length;
  highlight(!!boxes.length);
  setZoom(1);
}
$('highlight').onclick=()=>highlight($('boxes').hidden);
$('out').onclick=()=>setZoom(zoom-.5);
$('in').onclick=()=>setZoom(zoom+.5);
$('fit').onclick=()=>setZoom(1);
$('scan').onload=draw;
$('scan').onclick=e=>setZoom(zoom===4?1:zoom+1,[e.offsetX/e.target.width,e.offsetY/e.target.height]);
new ResizeObserver(draw).observe(scrollArea);
function expand(focus){
  const open=$('lightbox').open;
  if(open){$('lightbox').close();return;}
  $('lightbox').append($('viewer'));
  $('lightbox').showModal();
  $('expand').innerHTML=icon('close');
  $('expand').title='退出全屏';
  $('expand').setAttribute('aria-label','退出全屏');
  if(focus) highlight(true);
  setZoom(focus?2:1);
  $('expand').focus();
}
$('expand').onclick=()=>expand(false);
$('lightbox').onclose=()=>{
  document.querySelector('.caption').before($('viewer'));
  $('expand').innerHTML=icon('expand');
  $('expand').title='全屏看图';
  $('expand').setAttribute('aria-label','全屏看图');
  setZoom(1);
};
$('info').onclick=()=>$('about').showModal();
$('dismiss').onclick=()=>$('about').close();

function element(tag,parent,text,cls){
  const el=document.createElement(tag);
  if(cls) el.className=cls;
  el.textContent=text;
  parent.append(el);
  return el;
}
function quote(parent,lines,words,regions){
  const block=element('div',parent,'','evidence');
  const head=element('div',block,'','row');
  element('span',head,'《'+book.name+'》 · 第 '+book.page+' 页');
  const btn=element('button',head,'');
  btn.innerHTML=icon('locate')+'查看原文';
  btn.onclick=()=>expand(!!regions?.length);
  for(const n of lines){
    const p=element('p',block,'');
    const line=book.ref[n];
    let pos=0;
    while(pos<line.length){
      const word=words.find(w=>w && line.startsWith(w,pos));
      if(word){element('mark',p,word);pos+=word.length;}
      else p.append(line[pos++]);
    }
  }
}
function answer(question,text,lines=[],words=[],regions=[],label='本页检索'){
  const result=$('result');
  result.replaceChildren();
  element('div',result,question,'question');
  const heading=element('div',result,'','answer-head');
  heading.innerHTML=icon('sparkle')+'岐黄溯源';
  element('small',heading,label);
  element('p',result,text,'answer');
  if(lines.length) quote(result,lines,words,regions);
  locate(regions);
}
function runExample(entry){
  const [id,lines,words,regions]=entry;
  activeCase=id;
  const q=book.qa[id];
  answer(q.question,q.answer,lines,words,regions,'示例回放'+(q.refused?' · 证据不足':id===11?' · 部分回答':''));
  offset=0;
  suggest();
}
function suggest(){
  const el=$('questions');
  el.replaceChildren();
  const list=cases[index].filter(c=>c[0]!==activeCase);
  for(let i=0;i<2;i++){
    const entry=list[(i+offset)%list.length];
    const button=element('button',el,book.qa[entry[0]].question);
    button.insertAdjacentHTML('afterbegin',icon('right'));
    button.onclick=()=>{runExample(entry);$('query').value='';};
  }
}
$('rotate').onclick=()=>{offset++;suggest();};

const simplified={氣:'气',虛:'虚',勞:'劳',盜:'盗',蠣:'蛎',風:'风',惡:'恶',歸:'归',經:'经',頁:'页',湯:'汤',藥:'药',黃:'黄',澤:'泽',瀉:'泻',陳:'陈',檳:'槟',榔:'榔',縮:'缩',順:'顺',則:'则',動:'动',後:'后',兩:'两',滯:'滞',飲:'饮',効:'效',調:'调',鹽:'盐',塩:'盐',濕:'湿',劑:'剂',參:'参',組:'组',見:'见',牽:'牵',減:'减',麴:'曲',紅:'红',朮:'术',枳:'枳',殻:'壳',殼:'壳',劃:'划',薑:'姜',發:'发',飮:'饮',證:'证',為:'为',爲:'为',嗎:'吗',這:'这',個:'个',麼:'么',與:'与',顆:'颗',幾:'几'};
const norm=s=>[...s].map(c=>simplified[c]||c).join('').replace(/[\s\p{P}]/gu,'');
function lookup(question){
  const q=norm(question);
  const example=cases[index].find(([id])=>norm(book.qa[id].question)===q);
  if(example) return runExample(example);
  activeCase=null;
  offset=0;
  suggest();
  const formula=maps[index].find(([name])=>norm(name)===q ||
    ['有哪些药','有哪些药材','的组成','由哪些药组成','由哪些药材组成','包含哪些药物','的药物组成是什么','有哪些成分','的组成是什么','有什么药','包含哪些药','有哪些药物'].some(t=>q===norm(name)+t));
  if(formula){
    const [name,n,edges]=formula;
    return answer(question,'本页整理的「'+name+'」相关药物有'+Object.keys(edges).join('、')+'。',[n,...new Set(Object.values(edges))],[name,...Object.keys(edges)],[],'方药图谱');
  }
  const matches=book.ref.map((line,n)=>({line,n,at:norm(line).indexOf(q)})).filter(hit=>hit.at>=0);
  if(q && matches.length){
    const shown=matches.slice(0,3);
    return answer(question,'参考转录中有 '+matches.length+' 行包含「'+question+'」。'+(matches.length>3?'下方列出前 3 行。':''),
        shown.map(m=>m.n),shown.map(m=>m.line.slice(m.at,m.at+q.length)));
  }
  answer(question,'本页没有找到可直接引用的依据。请试试示例问题，或输入方名、药名和连续的原文字词。');
}
$('search').onsubmit=e=>{
  e.preventDefault();
  const s=$('query').value.trim();
  if(!s)return;
  lookup(s);
  $('query').value='';
  if($('result').getBoundingClientRect().top<0) $('result').scrollIntoView({block:'start'});
};
function transcript(){
  $('raw').setAttribute('aria-pressed',String(raw));
  $('ref').setAttribute('aria-pressed',String(!raw));
  $('hint').textContent=raw?'TongGuOCR · 已保存的识别结果，可能有错字、漏字或读序偏差。':'根据书影另行转写，供对照核查，部分字形有待复核。';
  $('transcript').textContent=raw ? book.ocr.replace(/\n+/g,'\n') : book.ref.join('\n');
  $('transcript').scrollTop=0;
}
$('raw').onclick=()=>{raw=true;transcript();};
$('ref').onclick=()=>{raw=false;transcript();};
$('copy').onclick=async()=>{
  try{
    await navigator.clipboard.writeText($('transcript').textContent);
    $('copy').textContent='已复制';
  }catch{
    const range=document.createRange();
    range.selectNodeContents($('transcript'));
    const selection=getSelection();
    selection.removeAllRanges();selection.addRange(range);
    $('copy').textContent='已选中，请手动复制';
  }
  setTimeout(()=>{$('copy').innerHTML=icon('copy')+'复制';},1800);
};
function graph(){
  const [name,,edges]=maps[index][$('formula').selectedIndex];
  const herbs=Object.keys(edges);
  const net=$('network');
  net.innerHTML='<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"></svg>';
  const svg=net.firstElementChild;
  element('b',net,name);
  // Two columns for crowded prescriptions, a radial arrangement for smaller ones.
  herbs.forEach((herb,i)=>{
    const angle=i*2*Math.PI/herbs.length-Math.PI/2;
    const rows=Math.ceil(herbs.length/2);
    const x=herbs.length>5?(i%2===0?16:84):50+34*Math.cos(angle);
    const y=herbs.length>5?9+82*Math.floor(i/2)/(rows-1):50+37*Math.sin(angle);
    svg.insertAdjacentHTML('beforeend','<line x1="50" y1="50" x2="'+x+'" y2="'+y+'" stroke="#91afa1" stroke-width="1.3" vector-effect="non-scaling-stroke"/>');
    const node=element('button',net,herb);
    node.style.left=x+'%';node.style.top=y+'%';
    node.onclick=()=>{
      net.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===node)));
      $('detail').replaceChildren();
      quote($('detail'),[edges[herb]],[herb]);
    };
  });
  net.querySelector('button').click();
}
$('formula').onchange=graph;
function changeTab(id){
  tab=id;
  for(const button of document.querySelectorAll('.tabs button')){
    const active=button.dataset.id===id;
    button.setAttribute('aria-pressed',String(active));
    $(button.dataset.id).hidden=!active;
  }
  const entry=cases[index].find(c=>c[0]===activeCase);
  locate(id==='ask'?entry?.[3]:[]);
}
document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>changeTab(b.dataset.id));
function select(i){
  index=(i+books.length)%books.length;
  book=books[index];
  $('number').textContent=(index+1)+' / '+books.length;
  $('choose').selectedIndex=index;
  $('origin').href=book.url;
  $('scan').alt=book.name+'第'+book.page+'页书影，点击放大';
  $('scan').src=book.image;
  $('query').value='';
  $('formula').replaceChildren(...maps[index].map(([name])=>new Option(name)));
  runExample(cases[index][0]);
  transcript();
  graph();
  changeTab(tab);
}
books.forEach(b=>$('choose').add(new Option(b.name+' · 第 '+b.page+' 页')));
$('choose').onchange=e=>select(e.target.selectedIndex);
$('prev').onclick=()=>select(index-1);
$('next').onclick=()=>select(index+1);
select(0);
