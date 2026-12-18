'use strict';
// Pixel anchors are manually selected on the public folios; not OCR ground truth.
const heights=[1118,1374,1258];
const records=[
 {book:0,name:'牡蠣散',symptom:'虛勞盜汗不止',range:[6,9],herbs:['牡蠣','麻黃根','黃芪'],
  anchors:[[1076,184,1128,610],[1017,270,1068,362],[1017,561,1067,687],[1015,808,1067,896]],
  diff:['麻黃根','漫火灸','慢火炙','拭去汗',[1041,689,1073,810]],
  method:'煆醋淬七次焙、慢火炙、蜜炙',dose:'等分',lines:[7,7,7],qa:6,missing:8},
 {book:1,name:'三仙丸',symptom:'中脘氣滯',range:[4,11],herbs:['南星','半夏','香附子'],
  anchors:[[1214,273,1274,1233],[1152,324,1214,431],[1150,570,1215,710],[1097,878,1155,1040]],
  diff:['胸膈煩','𫞜','滿','痰涎不利',[1217,790,1271,1050]],
  method:'生去皮、湯洗、畧炒',dose:'各五兩、五兩',lines:[5,5,8],missing:4},
 {book:2,name:'新法半夏湯',symptom:'脾胃氣弱',range:[3,12],
  herbs:['縮砂仁','神麴','草果仁','橘紅','白豆蔻仁','丁香','甘草','大半夏'],
  anchors:[[1291,112,1344,1180],[1192,165,1247,320],[1195,404,1247,503],[1193,595,1249,750],[1197,800,1248,907],[1141,170,1197,368],[1140,400,1192,494],[1143,620,1197,720],[1140,806,1197,948]],
  diff:['酸水腹','助','肋','脹痞',[1294,818,1346,981]],
  method:'炒、淨洗去白、炙、湯浸洗',dose:'各壹兩、各半兩、貳兩、四兩',lines:[5,5,5,5,6,6,6,6],missing:12},
 {book:0,name:'防風湯',symptom:'風虛多汗惡風',range:[9,13],herbs:['防風','澤瀉','牡蠣','桂枝'],
  anchors:[[899,186,951,610],[633,263,688,352],[633,510,687,606],[630,751,688,875],[570,260,624,351]],
  method:'去釵股、炒、不見火',dose:'五分、各三分',lines:[10,10,10,11],seed:true}
].map((r,id)=>{
 const b=books[r.book],excerpt=b.ref.slice(...r.range);
 return {...r,id,excerpt,source:b.name,page:b.page,scan:b.image,quotes:r.lines.map(n=>b.ref[n]),
  indexed:fold(excerpt.join('')),edges:[[b.name,'收录',r.name],[r.name,'记载病证',r.symptom],...r.herbs.map(h=>[r.name,'包含',h])]};
});

function fold(text){
 const map={氣:'气',虛:'虚',勞:'劳',盜:'盗',蠣:'蛎',風:'风',惡:'恶',歸:'归',經:'经',頁:'页',湯:'汤',藥:'药',黃:'黄',澤:'泽',瀉:'泻',殻:'壳',縮:'缩',兩:'两',滯:'滞',飲:'饮',順:'顺',劑:'剂',參:'参',組:'组',見:'见',與:'与',麴:'曲',紅:'红',薑:'姜',爲:'为',為:'为',嗎:'吗',這:'这',個:'个',麼:'么',濟:'济',餘:'余',證:'证',脹:'胀',嘔:'呕',動:'动',醫:'医',滿:'满',體:'体',錢:'钱',圓:'圆',錄:'录',載:'载',濕:'湿',裏:'里',來:'来',應:'应',該:'该',書:'书',詳:'详',說:'说',蘆:'芦',製:'制',臨:'临',頭:'头',過:'过',劑:'剂'};
 return [...text].map(c=>map[c]||c).join('').replace(/[\s\p{P}]/gu,'');
}
function totals(list){
 const edges=list.flatMap(r=>r.edges);
 return [new Set(list.map(r=>r.book)).size,list.length,new Set(edges.flatMap(([a,,b])=>[a,b])).size,edges.length];
}
let database;
async function openLibrary(){
 database=await new Promise((resolve,reject)=>{
  const req=indexedDB.open(tourMode?'qinglan-defense-rehearsal-v1':'qinglan-defense-demo-v1',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('items',{keyPath:'id'}).put(records[3]);
  req.onsuccess=()=>resolve(req.result);
  req.onerror=()=>reject(req.error);
 });
 return library();
}
// Wait for transaction commit, not just request success.
function library(action,record){
 return new Promise((resolve,reject)=>{
  const tx=database.transaction('items',action?'readwrite':'readonly');
  const store=tx.objectStore('items');
  if(action==='reset'){store.clear();store.put(records[3]);}
  if(action==='put')store.put(record);
  const req=store.getAll();
  tx.oncomplete=()=>resolve(req.result);
  tx.onabort=()=>reject(tx.error||new Error('写入失败'));
 });
}
