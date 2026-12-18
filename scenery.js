(()=>{const q=k=>document.querySelector(k);const svg=(d,h)=>'<svg viewBox="0 0 1000 '+h+'" preserveAspectRatio="none">'+d+'</svg>';
 let hills='<defs><linearGradient id="qh-wash" x2="0" y2="1"><stop stop-color="#2a645b"/><stop offset="1" stop-color="#c4d9cc" stop-opacity=".08"/></linearGradient></defs>';
 let seed=71;const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
 function ridge(y,scale,k,opacity,fill){
  let d='M0 260',drift=0;
  for(let x=0;x<=1000;x+=1.4){
   drift=drift*.87+(rnd()-.5)*3;
   const top=y+scale*(Math.sin(x*.016+k)+.4*Math.sin(x*.034+2*k)+.21*Math.cos(x*.093+k)+.09*Math.sin(x*.17)) +drift;
   d+='L'+x.toFixed(1)+' '+top.toFixed(1);
  }
  return '<path d="'+d+'L1000 265Z" fill="'+fill+'" opacity="'+opacity+'"/>';
 }
 for(let j=0;j<4;j++)hills+=ridge(65+j*22,26,1.15+j*.95,.24+j*.11,'url(#qh-wash)');
 for(const [x,y,s] of [[669,51,.65],[697,39,.46],[721,50,.35]])hills+='<path fill="#2f534b" d="M0 0Q7 -1 14 5Q21 -5 33 -7Q21 -3 14 9Q9 3 0 0" transform="translate('+x+' '+y+') scale('+s+')"/>';
 q('.mist').innerHTML=svg(hills,240);
 let lake='';
 for(let j=0;j<4;j++)lake+=ridge(49+j*21,23,j*1.7,.06+j*.04,'#266459');
 q('.lower').innerHTML=svg(lake,110);
 })();
