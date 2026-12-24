// 每个预警区域同时负责绘制、完美闪避预测和伤害检测。
(()=>{
 const palette=['#ff5676','#ff9c46','#73ddff'],tau=Math.PI*2;
 const titles=[['摄魂血阵','影仆出棺','裂心双刃'],['地火开炉','熔河断路','焚天鼎落'],['镜花分身','冰牢寒潮','暴雪归墟']];
 const sheet=document.getElementById('lord-art');
 const sprites=[];
 function load(){
   if(sprites.length||!sheet.naturalWidth)return;
   const bounds=window.LORD_CROPS||[0,1,2].map(i=>[i*sheet.naturalWidth/3,0,sheet.naturalWidth/3,sheet.naturalHeight]);
   for(const [x,y,w,h] of bounds){
     const cv=document.createElement('canvas');cv.height=260;cv.width=Math.round(260*w/h);
     const c=cv.getContext('2d');c.imageSmoothingQuality='high';c.drawImage(sheet,x,y,w,h,0,0,cv.width,260);sprites.push(cv)
   }
 }
 sheet.onload=load;
 function body(c,z,x,y,h,flip=false,alpha=1){
   load();const src=sprites[z];if(!src)return;
   c.save();c.translate(Math.round(x),Math.round(y));c.scale(flip?-1:1,1);c.globalAlpha=alpha;
   const w=Math.round(h*src.width/src.height);c.drawImage(src,-w/2,-h,w,h);c.restore()
 }
 const disk=(x,y,r,inner=0)=>({x,y,r,inner});
 const beam=(x,y,a,len,width)=>({x,y,a,len,width});
 function inside(o,x,y){
   const u=x-o.x,v=y-o.y;
   if(o.r){const d=Math.hypot(u,v);return d<=o.r&&d>=o.inner}
   return Math.abs(u*Math.cos(o.a)+v*Math.sin(o.a))<=o.len&&Math.abs(v*Math.cos(o.a)-u*Math.sin(o.a))<=o.width
 }
 function begin(g,b){
   const p=g.player,z=b.region,i=b.bossSkillIdx++%3,a=Math.atan2(p.y-b.y,p.x-b.x),hard=b.phase2;
   const zones=[],mirrors=[];
   if(z===0){
     if(i===0)zones.push(disk(b.x,b.y,hard?149:125));
     if(i===1)for(const sign of [-1,1]){const q=MapUtil.clampToWalkable(b.x+sign*94,b.y+40,12);zones.push(disk(q.x,q.y,43))}
     if(i===2){zones.push(beam(b.x,b.y,a,350,17),beam(b.x,b.y,a+Math.PI/2,350,17));if(hard)zones.push(disk(b.x,b.y,56))}
   }else if(z===1){
     if(i===0){zones.push(disk(p.x,p.y,51));for(let k=0;k<(hard?7:5);k++)zones.push(disk(b.x+Math.cos(k*2.4)*136,b.y+Math.sin(k*2.4)*104,44))}
     if(i===1){const angle=hard?Math.PI/2:0;zones.push(beam(p.x,p.y,angle,252,18));if(hard)zones.push(beam(p.x+135,p.y,angle,200,14))}
     if(i===2)zones.push(disk(b.x,b.y,210,75),disk(b.x,b.y,32));
   }else{
     if(i===0){
       for(const s of [-1,1]){
         const m=MapUtil.clampToWalkable(p.x+145*s,p.y+75,14);mirrors.push(m);
         zones.push(beam(m.x,m.y,Math.atan2(p.y-m.y,p.x-m.x),320,14))
       }
       if(hard)zones.push(disk(p.x,p.y,48))
     }
     if(i===1){zones.push(disk(p.x,p.y,83));if(hard)zones.push(disk(b.x,b.y,76))}
     if(i===2){
       const safe=MapUtil.clampToWalkable(p.x+Math.cos(a+1.35)*75,p.y+Math.sin(a+1.35)*75,11);
       zones.push(disk(safe.x,safe.y,600,hard?44:58))
     }
   }
   b.cast={i,z,zones,mirrors,color:palette[z]};b.bossActiveSkill='duel';
   b.stateTimer=b.windupMax=(i===2?1.6:1.24)*(hard?.88:1);
   g.addPopup(b.x,b.y-93,titles[z][i],palette[z],true);
   if(i===2&&z!==0)g.guide('safe'+z,z===1?'避开火环和鼎心，站入两圈之间':'躲进金色风眼，避开暴雪',1.55)
 }
 function resolve(g,b){
   const {i,z,zones,color}=b.cast,p=g.player,t=g.estate.trip;
   const hit=zones.some(o=>inside(o,p.x,p.y)),landed=hit&&p.invulnTimer<=0;
   if(hit)g.damagePlayer(Math.round(([46,32,58][i]+6*z)*(b.phase2?1.12:1)));
   if(z===0&&i===0&&landed){
     const n=Math.min(b.maxHp-b.hp,Math.ceil(b.maxHp*.035));b.hp+=n;
     g.addPopup(b.x,b.y-88,'摄魂 +'+n,color,true);
     g.chainArcs.push({x1:p.x,y1:p.y-11,x2:b.x,y2:b.y-28,life:.34,maxLife:.34})
   }
   if(z===0&&i===1){
     for(const o of zones.slice(0,b.phase2?2:1)){
       if(g.enemies.filter(e=>e.alive&&e.servant).length>=2)break;
       const e=g.spawnSingleEnemy('shadow_blade',o.x,o.y,.64);e.servant=true
     }
   }
   if(i===1&&z>0)t.fields.push({zones,color,z,life:z===1?3.5:4.2,cool:.65});
   t.blast={zones,color,z,life:.38};
   g.addShake(i===2?6:3);globalThis.SFX.bossBlast();
   for(const o of zones)g.spawnBurst(o.x,o.y,color,16,120);
   b.cast=null;b.bossActiveSkill=null;b.state='chase';b.attackCd=b.phase2?.95:1.45;
   if(i===2){b.opening=2;b.attackCd=2.45;g.showBanner('破绽 · 伤害提升 35%')}
 }
 function tick(g,dt){
   const t=g.estate.trip,p=g.player;t.frozen=false;
   if(t.blast)t.blast.life-=dt;
   for(const f of t.fields){
     f.life-=dt;f.cool-=dt;
     if(!f.zones.some(o=>inside(o,p.x,p.y)))continue;
     if(f.z===2)t.frozen=true;
     if(f.z===1&&f.cool<=0){f.cool=.68;g.damagePlayer(14)}
   }
   t.fields=t.fields.filter(f=>f.life>0)
 }
 function mark(c,o,col,prog,mode,time){
   c.save();c.translate(o.x,o.y);
   const path=()=>{
     c.beginPath();
     if(o.r){c.arc(0,0,o.r,0,tau);if(o.inner){c.moveTo(o.inner,0);c.arc(0,0,o.inner,0,tau,true)}}
     else c.rect(-o.len,-o.width,o.len*2,o.width*2)
   };
   if(!o.r)c.rotate(o.a);
   path();c.fillStyle=col+(mode===1?'55':mode===2?'78':'32');c.fill('evenodd');
   c.lineWidth=1.6;c.strokeStyle=mode===0?'#ff786e':col;c.stroke();
   if(mode===0){
     c.fillStyle=col+'53';c.beginPath();
     if(o.r){c.moveTo(0,0);c.arc(0,0,o.r,-Math.PI/2,tau*prog-Math.PI/2);c.closePath();c.save();c.clip();path();c.fill('evenodd');c.restore()}
     else c.fillRect(-o.len,-o.width*prog,2*o.len,2*o.width*prog);
     if(o.inner){c.strokeStyle='#ffe7a0';c.lineWidth=2;c.beginPath();c.arc(0,0,o.inner,0,tau);c.stroke()}
     if(o.r>400){c.fillStyle='#ffe6a0';c.font='bold 11px sans-serif';c.textAlign='center';c.fillText('风眼',0,-8)}
   }else{
     path();c.clip('evenodd');c.fillStyle=col;
     for(let k=0;k<85;k++){
       const x=Math.sin(k*32.3)*(o.r||o.len),y=Math.cos(k*3.2+time*3)*(o.r||o.width);
       c.fillRect(x,y,2,mode===2?11:3)
     }
   }
   c.restore()
 }
 function paint(g,c){
   const t=g.estate.trip,cast=g.enemies.find(e=>e.alive&&e.cast);
   for(const f of t.fields)for(const o of f.zones)mark(c,o,f.color,1,1,g.time);
   if(t.blast?.life>0)for(const o of t.blast.zones)mark(c,o,t.blast.color,1,2,g.time);
   if(!cast)return;
   const {zones,color,mirrors,z,i}=cast.cast,prog=1-cast.stateTimer/cast.windupMax;
   for(const o of zones)mark(c,o,color,prog,0,g.time);
   for(const m of mirrors)body(c,2,m.x,m.y,74,m.x>g.player.x,.64);
   if(z===1&&i===2){
     c.save();c.translate(cast.x,cast.y-122+prog*53);c.fillStyle='#56262a';c.strokeStyle='#ffc061';c.lineWidth=3;
     c.beginPath();c.ellipse(0,0,31,22,0,0,tau);c.fill();c.stroke();c.fillStyle='#ff9347';c.fillRect(-35,-13,70,5);c.fillRect(-20,14,5,14);c.fillRect(15,14,5,14);c.restore()
   }
 }
 window.Duels={body,begin,resolve,tick,paint,inside,palette};
})();
