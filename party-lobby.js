(function(root){
  "use strict";
  const games=[
    {key:"sunyard",name:"晴芽守卫",short:"晴芽",color:"#c9e384"},
    {key:"bridge",name:"闪电独木桥",short:"独木桥",color:"#7bd8d5"},
    {key:"listen",name:"听音采词",short:"听音",color:"#f5c877"},
    {key:"ship",name:"气泡造句船",short:"造句船",color:"#ecacbb"},
    {key:"balance",name:"天平缆车",short:"天平",color:"#bcb0ec"}
  ];
  function sectors(unlocked) {
    let start=0;
    return games.map((game,index)=>{
      const span=unlocked?1/games.length:index===0?.6:.4/(games.length-1);
      const sector={...game,start,span};
      start+=span;
      return sector;
    });
  }
  function drawAt(layout,sample) {
    return layout.find(sector=>sample<sector.start+sector.span)||layout[layout.length-1];
  }
  if(typeof module!=="undefined" && module.exports){
    module.exports={sectors,drawAt};
    return;
  }
  const get=id=>document.getElementById(id);
  const grade=get("party-grade"), spin=get("spin"), enter=get("enter"), status=get("draw-status");
  const wheel=get("wheel"), ctx=wheel.getContext("2d"), center=450;
  const progressKey="starlight-party:sunyard-level";
  const gradeKey="starlight-party:grade";
  function read(key) {
    for(const source of ["localStorage","sessionStorage"]){
      try{const value=root[source].getItem(key);if(value!==null) return value;}catch{}
    }
    return null;
  }
  function store(key,value) {
    try{root.localStorage.setItem(key,value);}catch{try{root.sessionStorage?.setItem(key,value);}catch{}}
  }
  grade.value=String(Math.max(1,Math.min(5,Number(read(gradeKey))||2)));
  grade.addEventListener("change",()=>store(gradeKey,grade.value));
  const unlocked=Number(read(progressKey))>=2;
  const layout=sectors(unlocked);
  root.addEventListener("pageshow",event=>{
    if(event.persisted && (Number(read(progressKey))>=2)!==unlocked) root.location.reload();
  });
  if(layout[0].span<.6) get("odds").textContent="已解锁等概率模式，每款游戏都有 20% 的机会。";
  const items=layout.map(game=>{
    const row=document.createElement("li");
    const dot=document.createElement("i");
    dot.className="dot";dot.style.backgroundColor=game.color;dot.setAttribute("aria-hidden","true");
    row.append(dot,game.name);get("lineup").append(row);
    return row;
  });
  const radians=turn=>turn*2*Math.PI-Math.PI/2;
  for(const item of layout){
    const angle=radians(item.start+item.span/2);
    ctx.beginPath();
    ctx.moveTo(center,center);
    ctx.arc(center,center,448,radians(item.start),radians(item.start+item.span));
    ctx.closePath();
    ctx.fillStyle=item.color;
    ctx.fill();
    ctx.lineWidth=6;ctx.strokeStyle="#f8edbd";ctx.stroke();
    ctx.fillStyle="#284137";ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.font="bold 46px system-ui, 'Microsoft YaHei', sans-serif";
    ctx.fillText(item.short,center+Math.cos(angle)*313,center+Math.sin(angle)*313);
  }
  ctx.beginPath();ctx.arc(center,center,88,0,2*Math.PI);ctx.fillStyle="#fef3cd";ctx.fill();
  ctx.beginPath();ctx.arc(center,center,76,0,2*Math.PI);ctx.fillStyle="#234e3f";ctx.fill();
  ctx.fillStyle="#ffd46e";ctx.font="bold 82px system-ui";ctx.fillText("✦",center,center+4);

  let angle=0, chosen;
  function href() {
    const page=chosen.key==="sunyard"?"sunyard.html":"starlight.html";
    const params=new URLSearchParams({grade:grade.value});
    if(chosen.key!=="sunyard") params.set("game",chosen.key);
    return page+"?"+params;
  }
  grade.addEventListener("change",()=>{if(chosen) enter.href=href();});
  spin.addEventListener("click",()=>{
    if(spin.disabled) return;
    const sample=Math.random();
    const winner=drawAt(layout,sample);
    const pointer=360-(winner.start+winner.span/2)*360;
    angle+=1440+((pointer-angle%360+360)%360);
    spin.disabled=true;enter.hidden=true;chosen=null;
    items.forEach(item=>item.removeAttribute("data-selected"));
    status.textContent="转盘转动中…";
    wheel.style.transform="rotate("+angle+"deg)";
    const reduced=root.matchMedia("(prefers-reduced-motion: reduce)").matches;
    root.setTimeout(()=>{
      chosen=winner;
      items[layout.indexOf(winner)].dataset.selected="";
      status.textContent="抽中「"+winner.name+"」";
      enter.href=href();enter.hidden=false;
      spin.disabled=false;enter.focus({preventScroll:true});
    },reduced?230:3070);
  });
})(typeof window==="undefined"?globalThis:window);
