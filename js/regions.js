(()=>{
const {WALK_RECTS,OBSTACLES}=MapUtil;
const original=WALK_RECTS.slice(),props=OBSTACLES.slice();
const regions=[
 {name:'古潭残阵',lord:'黑煞教主',story:'他曾守护古潭。为救夭亡的弟子，他将一门魂魄炼进血阵，至今还在等一声师父。',reward:'朱雀环 · 开启赤焰峡',lines:['入了此阵，便是我的药引。','你连护体灵气都快守不住了。','住手！阵破了，他们便再也回不来了。','借你一身精血，续我百年灯火。']},
 {name:'赤焰峡',lord:'焚炉真人',story:'地火倒灌那夜，他亲手合上炉门，将同门封在火海里。此后每一声锤响，都是有人在敲门。',reward:'乾蓝冰剑 · 开启霜天台',lines:['听，炉中又缺一味生魂。','这点火候，你就站不稳了？','师弟……当年我该开门的。','让这炉火，替我烧尽旧债！']},
 {name:'霜天台',lord:'照雪宫主',story:'她以千年修为冻结山巅，想留住故乡最后一天的春色。冰封的城中，已无人记得她的名字。',reward:'星回符 · 双份技能卡',lines:['雪落无声，送你归寂。','你握剑的手在发抖。','别碎……我只想再看一次春天。','这座城，还容得下你。']}
];
const shapes=[[],[[154,114,363,515],[331,216,710,418],[677,114,886,515],[470,172,570,226]],[[38,196,1002,439],[212,117,828,510],[336,53,704,576]]];
function make(zone){
 const ice=zone===2,cv=document.createElement('canvas');cv.width=1040;cv.height=620;
 const c=cv.getContext('2d');let seed=169;const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(Math.floor(x),Math.floor(y),w,h)}
 function line(points,col,w=1,fill=false){c.strokeStyle=c.fillStyle=col;c.lineWidth=w;c.beginPath();for(const a of points)c.lineTo(...a);if(fill)c.fill();else c.stroke()}
 function halo(x,y,r,col){let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'transparent');rect(x-r,y-r,2*r,2*r,g)}
 const accent=ice?'#91efff':'#ff9648',wall=ice?'#193455':'#321624';
 rect(0,0,1040,620,ice?'#102345':'#531521');
 for(let i=0;i<80;i++)halo(rand()*1040,rand()*620,30+rand()*100,ice?'#4293c577':'#ff4a0acc');
 for(let i=0;i<4000;i++)rect(rand()*1040,rand()*620,rand()*24,1+rand()*2,rand()<.7?wall+'55':accent+'55');
 for(let i=0;i<200;i++){
  let x=rand()*1040,y=rand()*620,r=rand()*35+8;
  line([[x-r,y],[x,y-r*2],[x+r,y]],wall,1,true);line([[x-r,y],[x,y-r*2],[x-r*.35,y]],ice?'#316890':'#8f2922',1,true);
 }
 for(const {x1:x,y1:y,x2:u,y2:v} of WALK_RECTS){rect(x-6,y-6,u-x+12,v-y+26,wall);rect(x-3,y-3,u-x+6,v-y+7,accent)}
 c.save();c.beginPath();for(const r of WALK_RECTS)c.rect(r.x1,r.y1,r.x2-r.x1,r.y2-r.y1);c.clip();
 rect(0,0,1040,620,ice?'#1a3653':'#281c27');
 for(let y=0;y<620;y+=28)for(let x=-30+(y%56);x<1040;x+=53){
  rect(x,y,52,27,ice?['#304c68','#345670','#395873'][Math.floor(rand()*3)]:['#41303a','#493139','#372b36'][Math.floor(rand()*3)]);
  rect(x+2,y,48,1,'#ffeec826');
  for(let i=0;i<22;i++)rect(x+rand()*50,y+rand()*26,rand()*5,1,'#07172a25')
 }
 for(let i=0;i<80;i++){
  let x=rand()*1040,y=rand()*620;
  for(let j=0;j<18;j++){rect(x,y,3,1,ice?'#e5faff46':'#ff683646');x+=2;y+=Math.round(rand()*4)-2}
 }
 halo(520,320,230,ice?'#6fbce84d':'#ee673124');
 c.translate(520,320);c.scale(1,.74);c.globalAlpha=.5;
 for(let i=0;i<12;i++){c.rotate(Math.PI/6);line([[0,-43],[16,-76],[0,-108],[-16,-76],[0,-43]],accent);line([[0,-55],[0,-97]],accent);rect(-2,-116,4,4,accent)}
 for(const r of [39,45,93,111,120]){c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.strokeStyle=accent;c.stroke()}
 c.restore();
 function landmark(x,y){
  halo(x,y-15,48,ice?'#7dfbff7f':'#ff721582');
  if(ice){for(let k=-1;k<=1;k++){const a=x+k*13,h=k?32:57;
    line([[a-8,y],[a-7,y-h*.72],[a+k*8,y-h],[a+8,y-h*.64],[a+7,y]],'#4cb5dc',1,true);
    line([[a,y],[a+k*8,y-h],[a+8,y-h*.64]],'#c0f7ff',1,true);
    rect(a-6,y-18,2,17,'#8beeff')
  }}else{
   for(let j=0;j<4;j++){rect(x-11+j,y-j*8,22-j*2,7,wall);rect(x-9+j,y-j*8,16-j*2,1,'#b16349')}
   rect(x-14,y-28,28,5,'#b28250');rect(x-11,y-27,22,2,'#ffbd58');
   for(let k=-7;k<=7;k++)rect(x+k,y-29,1,-(9+rand()*17-Math.abs(k)),Math.abs(k)>4?'#ff5d19':'#ffcf60')
  }
 }
 for(const r of WALK_RECTS)for(let x of [r.x1+12,r.x2-12])for(let y of [r.y1+12,r.y2-4]){
   if(!WALK_RECTS.some(o=>o!==r&&x>o.x1&&x<o.x2&&y>o.y1&&y<o.y2))landmark(x,y)
 }

 // 冰台松林、铸炉铁索及风化台沿，只在进入秘境时绘制一次。
 const stone=(x,y)=>WALK_RECTS.some(r=>x>=r.x1&&x<r.x2&&y>=r.y1&&y<r.y2);
 function pine(x,y,h){
   rect(x-2,y-h,5,h,'#142941');
   for(let k=0;k<6;k++){
     const w=h*(.27-k*.027),v=y-k*h*.126-7;
     for(let j=-w;j<=w;j+=2){
       const edge=v-((w-Math.abs(j))*.88)+rand()*3;
       rect(x+j,edge,3,6+rand()*5,'#0f2235');rect(x+j,edge-3,3,5,'#1b4153');
       rect(x+j,edge-6,3,3+rand()*3,'#78afc8');rect(x+j,edge-7,3,rand()*2,'#d6faff')
     }
   }
 }
 function cable(x,y,u,v){
   for(let k=0;k<=48;k++){
     let f=k/48;const a=x+(u-x)*f,b=y+(v-y)*f+Math.sin(f*Math.PI)*42;
     c.strokeStyle='#191119';c.lineWidth=3;c.beginPath();c.ellipse(a,b,4.5,k%2?2:4,0,0,Math.PI*2);c.stroke();
     rect(a-3,b-4,5,1,'#cb693c');
     if(k%12===6){rect(a,b+2,2,16,'#1f1321');rect(a-4,b+12,10,15,'#4a2520');rect(a-3,b+14,8,10,'#ff7028');rect(a-1,b+15,4,8,'#ffe491');halo(a,b+20,25,'#ff66008d')}
   }
 }
 if(ice){
   for(const side of [0,1])for(let k=0;k<21;k++){
     const x=side?1030-rand()*194:rand()*205;
     pine(x,105+rand()*84,56+rand()*70);pine(x,532+rand()*85,55+rand()*52)
   }
 }else{
   cable(270,82,520,95);cable(520,95,770,82);cable(278,437,756,432);
   for(let i=0;i<84;i++){
     const x=360+rand()*321,y=rand()<.5?100+rand()*90:457+rand()*120;
     if(stone(x,y))continue;
     rect(x,y,rand()*18,2,'#ffb344');rect(x,y-1,rand()*10,1,'#fff69d')
   }
 }
 for(const r of WALK_RECTS){
   for(let x=r.x1;x<r.x2;x+=3){
     for(const edge of [-1,1]){
       const y=edge<0?r.y1:r.y2-1;if(stone(x,y+edge*2))continue;
       const h=rand()*6+2;
       rect(x,y-(edge>0?h:0),3,h,ice?'#78aac3':'#773a29');
       rect(x,y-(edge>0?2:0),3,3,ice?'#e0f9ff':'#e88339');
       if(rand()<.1&&edge>0)rect(x,y+2,2,rand()*15+4,ice?'#a7e6ff':'#f9792d')
     }
   }
 }
 for(let i=0;i<300;i++){
   const x=80+rand()*890,y=70+rand()*480;
   if(!stone(x,y)||stone(x-25,y)&&stone(x+25,y)&&stone(x,y-25)&&stone(x,y+25))continue;
   for(let j=0;j<12;j++)rect(x+rand()*12-6,y+rand()*7,rand()*5,rand()*3,ice?['#ccefff77','#73bdd766','#edfaff77'][j%3]:['#ffad5266','#2c172399','#ef591566'][j%3])
 }


 return {drawBase(ctx){ctx.drawImage(cv,0,0)},getRenderProps(){return []},center:{x:520,y:326},pulseCenter(){},update(){},drawAtmosphere(ctx,time){
   for(let k=0;k<100;k++){ctx.fillStyle=k%3?'#ffffff77':accent;ctx.fillRect((k*327+time*11)%1040,((k*89+time*(ice?22:-35))%620+620)%620,2,ice?2:3)}
 }};
}
window.Regions={list:regions,select(g,z){
 if(!g.originMap)g.originMap=g.map;
 WALK_RECTS.splice(0,WALK_RECTS.length,...(z?shapes[z].map(([x1,y1,x2,y2])=>({x1,y1,x2,y2})):original));
 OBSTACLES.splice(0,OBSTACLES.length,...(z?[]:props));
 g.map=z?make(z):g.originMap;
 document.getElementById('hud-stage-name').textContent=regions[z].name;
}};
})();
