'use strict';
function render(){
 token++;skip=null;setMenu(false);dialog.close();
 const [route,id]=location.hash.slice(1).split('/');
 const pages={scan:shelf,review,store:()=>storePage(),qa:qaPage,graph:()=>graphPage(id===undefined?chosen:Number(id))};
 const key=Object.hasOwn(pages,route)?route:'scan';
 $$('.process a').forEach(a=>{
  if(a.hash==='#'+key){a.setAttribute('aria-current','page');document.title=a.textContent+' · 岐黄溯源'}
  else a.removeAttribute('aria-current');
 });
 pages[key]();window.scrollTo(0,0);
}
$('#closeModal').onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target===dialog&&e.offsetX<0)dialog.close()};
$('#menu').onclick=()=>setMenu($('#controls').hidden);
document.addEventListener('click',e=>{
 if(!e.target.closest('#controls,#menu'))setMenu(false);
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')setMenu(false)});
$('#fullscreen').onclick=async()=>{
 setMenu(false);
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{toast('当前浏览器限制全屏，可使用 F11。')}
};
$('#fast').onclick=()=>{
 fast=!fast;$('#fast').setAttribute('aria-pressed',fast);$('#fast').textContent=fast?'跳过动画　✓':'跳过动画';
 if(fast&&skip)skip();
 setMenu(false);
};
$('#about').onclick=()=>{
 setMenu(false);
 modal('<h2>演示说明</h2><p>样本取自项目 r3.1 三页内部测试。识别回放展示预存 OCR，区域框、计时和进度为流程示意。参考转录、实体关系与书影标记按样本整理，未经独立校核。入库以所选方剂条目为单位。</p><p>演示库保存在本机 IndexedDB，初始收录防風湯。检索仅覆盖本机已入库条目，使用关键词、规则与预设问答。未连接后端、在线模型或完整知识库。</p><p>建议按顺序体验牡蠣散，图谱中点「牡蠣」可展开防風湯。书影来源按 PDF 页码列出。</p>'+books.map(b=>'<p><a target="_blank" rel="noopener" href="'+b.url+'">'+b.name+' · 第 '+b.page+' 页 ↗</a></p>').join(''));
};
$('#resetDemo').onclick=()=>{
 setMenu(false);
 if(busy)return toast('正在入库，请稍后再试。');
 modal('<h2>重置演示数据？</h2><p>仅清除当前浏览器中本次演示新增的方剂，恢复初始防風湯。项目数据库不受影响。</p>'+next('确认重置','confirmReset'));
 $('#confirmReset').onclick=async()=>{
  try{items=await library('reset');selectBook(0);dialog.close();go('scan');toast('已恢复初始库 · 防風湯 1 首')}
  catch{toast('重置失败，请检查浏览器存储权限。')}
 };
};
openLibrary().then(async rows=>{
 if(tourMode){
  chosen=0;
  rows=await library('reset');
  history.replaceState(null,'',location.pathname+'?tour=1#scan');
 }
 items=rows;window.addEventListener('hashchange',render);render();
 if(tourMode)playTour();
}).catch(()=>{view.innerHTML='<div class="work"><h2>本机演示库不可用</h2><p>浏览器未能打开 IndexedDB。请在允许网站保存数据的普通窗口中访问演示网址。</p></div>'});
