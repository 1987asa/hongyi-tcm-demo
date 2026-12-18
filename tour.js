'use strict';
const tourMode=new URLSearchParams(location.search).get('tour')==='1';
// Rehearsal uses the same page transitions and IDB transactions as manual mode.
async function playTour(){
 const bar=$('#tourBar'),label=$('#tourLabel');
 bar.hidden=false;
 document.body.classList.add('playing');
 let running=true;
 function stop(){
  running=false;
  label.textContent='手动操作 · 独立演示库';
  $('#takeOver').hidden=true;
  document.removeEventListener('click',intercept,true);
 }
 function intercept(e){
  if(e.isTrusted&&!bar.contains(e.target)&&!$('#controls').contains(e.target)&&!e.target.closest('#menu'))stop();
 }
 document.addEventListener('click',intercept,true);
 $('#takeOver').onclick=stop;
 async function step(caption,selector,millis,focus,ready){
  if(!running)return;
  if(selector){
   const b=$(selector);
   if(!b)throw Error(selector);
   b.click();
  }
  label.textContent=caption;
  if(ready){
   let count=0;
   while(running&&!$(ready)){
    if(++count>300)throw Error(ready);
    await pause(100);
   }
  }
  if(!running)return;
  if(focus&&$(focus)&&window.innerWidth<930)$(focus).scrollIntoView({block:'center',behavior:'smooth'});
  await pause(millis);
 }
 try{
  await step('01　选择《普濟本事方》第 126 页',null,2600);
  await step('01　回放竖排文字识别过程','#next',1500,'.scanner');
  await step('01　查看识别结果',null,1600,'.ocrSample','#scanAction #next');
  await step('02　对照识别结果与参考转录','#scanAction #next',3300,'.lines','#extract');
  await step('02　放大夹注，核对原文中的字形','.proof',3200,'.reader');
  await step('02　查看方名、药物、炮制与剂量','#extract',3400,'#readArea');
  await step('02　定位药物「麻黃根」','[data-anchor="2"]',2600,'.reader');
  await step('03　预览新增条目和图谱变化','#next',3500,'.metrics','#commit');
  await step('03　入库前试问，库中尚无依据','#before',3600,'#answer','#suggest');
  await step('03　返回待入库记录','#next',1200,'#action','#commit');
  await step('03　写入本机演示库，方剂由 1 首增至 2 首','#commit',3200,'.metrics','.good');
  await step('04　同题再问，答案回指第 126 页','#next',3600,'#answer','#large');
  await step('04　按入库记录查询三味药物','[data-ask="1"]',3300,'#answer','#proof [data-anchor]');
  await step('04　放大核对药物所在的原文','#large',3000);
  if(running)dialog.close();
  await step('04　缺少归经证据，保留拒答','[data-ask="2"]',3400,'#answer','.noProof');
  await step('04　回到有据答案，查看方剂关联','[data-ask="0"]',2100,'#proof','#openGraph');
  await step('05　以牡蠣散为中心查看关联实体','#openGraph',3700,'#net','#net');
  await step('05　点击共有药物牡蠣，展开防風湯','#detail [data-anchor="1"]',4200,'#net');
  await step('05　从防風湯回查同一页中的牡蠣','[data-show="3"]',3800);
  if(!running)return;
  dialog.close();stop();label.textContent='演示完成 · 可继续探索图谱';
  $('#takeOver').hidden=false;$('#takeOver').textContent='重新播放';$('#takeOver').onclick=()=>location.reload();
 }catch(error){
  console.error(error);stop();label.textContent='播放已暂停，可手动继续';
 }
}
