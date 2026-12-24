// 本地存档以每次撤离、制作、成交和升级为检查点。
(function(){
const key='gt.market.v1', $=id=>document.getElementById(id);
const mats=['凝露草','玄铁','妖血','妖丹'],colors=['#84ffc0','#8bd5ff','#ff8674','#ffdb73'];
const goods=[['回春丹',[2,0,0,0],24],['青锋剑',[0,2,0,0],36],['赤焰符',[1,0,1,0],45],['筑基丹',[1,0,0,1],108]];
const sum=a=>a.reduce((x,y)=>x+y,0),empty=()=>[0,0,0,0];
const names=a=>a.map((n,i)=>n?mats[i]+' ×'+n:'').filter(Boolean).join('　')||'空';
const button=(id,label,cls='',off=false)=>`<button data-act="${id}" class="${cls}" ${off?'disabled':''}>${label}</button>`;
const periods=['清晨','午后','入夜'];
class Estate{
 constructor(game){
  this.g=game;this.box=$('estate');this.visible=false;this.trip=null;
  this.data={arms:[true,false,false],seals:[true,false,false,false,false],cards:empty(),tier:0,realm:0,reach:0,day:1,slot:0,money:0,stock:[2,0,0,0],wares:empty(),level:[0,0,0],weapon:0,seal:0,night:null,report:null};
  try{const raw=localStorage.getItem(key);if(raw){Object.assign(this.data,JSON.parse(raw));$('enter-life').firstElementChild.textContent='返回洞府'}}catch{this.unsaved=true}
  this.validKit();
  $('enter-life').onclick=()=>this.home();
  $('pack-btn').onclick=()=>this.bag();$('return-btn').onclick=()=>this.bag();
  this.box.onclick=e=>{const b=e.target.closest('button[data-act]');if(b&&!b.disabled)this.act(b.dataset.act)};
 }
 save(){try{localStorage.setItem(key,JSON.stringify(this.data));this.unsaved=false}catch{this.unsaved=true}}
 get cap(){return 10+3*this.data.level[1]}
 get air(){return 65+15*this.data.level[2]}

 validKit(){
  const d=this.data;
  if(!d.arms[d.weapon]||(d.weapon===2&&!d.realm))d.weapon=0;
  if(!d.seals[d.seal])d.seal=0;
 }
 price(i,exact){return Math.floor(goods[i][2]*(1+.2*this.data.tier)*(exact?1.25:1))}
 ladder(){
  const d=this.data;
  return '<div class="wares three">'+Hall.tiers.map((name,i)=>button('expand'+i,`<div class="view lv${i}"></div><strong>${name}</strong><small>每晚 ${4+2*i} 客 · 售价 +${20*i}%</small><small>${i===d.tier?'当前店面':i<d.tier?'已落成':i>d.tier+1?'先完成上一级':'扩建 · '+[0,120,420][i]+' 灵石'}</small>`,'item '+(i===d.tier?'chosen':''),i!==d.tier+1||d.money<[0,120,420][i])).join('')+'</div>'
 }
 market(){
  const d=this.data;
  return '<div class="wares">'+[['朱雀环',180,d.arms[1],'火羽穿透 · 六轮焚天'],['金刚罩符',40,d.seals[1],'护盾与震散魔弹'],['火鸟符',65,d.seals[2],'十道穿透火羽'],['回春符',80,d.seals[3],'回血并缩短冷却']].map(([name,price,owned,effect],i)=>button('buy'+i,`<strong>${name}</strong><small>${effect}</small><small>${owned?'已入手':price+' 灵石'}</small>`,'item',owned||d.money<price)).join('')+'</div>'
 }
 routes(){
  return '<div class="wares three">'+Regions.list.map((v,i)=>button('zone'+i,`<div class="route r${i}"><span></span></div><strong>${v.name}</strong><small>${['浅潭 · 十字古阵','险峡 · 双峰栈桥','极寒 · 九重冰台'][i]}</small><small>${i>this.data.reach?'击败'+Regions.list[i-1].lord+'并撤离':v.reward}</small>`,'item',i>this.data.reach)).join('')+'</div>'
 }
 encounter(){
  this.tab='lore';this.paint()
 }
 fight(){
  const t=this.trip,g=this.g,z=t.zone;t.boss=true;
  const b=g.spawnSingleEnemy('boss_demon',520,290,[1,1.45,2][z]);
  b.cfg={...b.cfg,name:Regions.list[z].lord};b.region=z;b.bossSkillIdx=0;b.cfg.spriteH=80;b.attackCd=1.15;t.air=Math.max(t.air,36);
  t.talk=0;t.said=-1;t.lines=0;
  g.grantSpin('魔主现身');globalThis.SFX.setBossMode(true);this.resume();
  g.showBanner(b.cfg.name+' · 破阵');
 }
 speak(dt){
  const g=this.g,t=this.trip,b=g.enemies.find(o=>o.isBoss&&o.alive),box=$('boss-words');
  if(!b){box.hidden=true;return}
  const above=b.y<g.cam.y-25;
  box.style.top=above?'64%':'18%';
  t.talk-=dt;const ratio=b.hp/b.maxHp;
  const line=ratio<.24?2:(g.player.hp/g.player.maxHp<ratio-.1||g.player.hp<g.player.maxHp*.35)?1:t.lines%2?3:0;
  if(t.talk<=0||(line===2&&t.said!==2)){
   const r=Regions.list[t.zone];t.talk=4.6;t.said=line;t.lines++;
   box.textContent=r.lord+'　「'+r.lines[line]+'」';box.hidden=false;
  }else if(t.talk<1.6)box.hidden=true;
 }
 loot(e){
  const t=this.trip,g=this.g,z=t.zone;
  t.nodes.push({x:e.x,y:e.y,i:e.isBoss?3:2});
  if(!e.isBoss)return;
  const card=Math.floor(Math.random()*4);
  t.clear=true;t.cards.push(card);if(z===2)t.cards.push((card+1)%4);
  t.prize=[this.data.arms[1]?'朱雀环残片 · 40 灵石':'朱雀环',this.data.arms[2]?'乾蓝冰晶 · 80 灵石':'乾蓝冰剑',this.data.seals[4]?'星砂 · 140 灵石':'星回符'][z];
  t.repeat=!!(z===2?this.data.seals[4]:this.data.arms[z+1]);t.rewardPending=true;
  t.fields=[];t.blast=null;g.enemyProjectiles=[];g.enemies.forEach(m=>{if(m.servant)m.alive=false});
  t.slow=1.4;t.trophy={x:e.x,y:e.y};
  this.reveal=t.prize+'　·　'+t.cards.map(i=>'QWER'[i]).join('、')+' 技能卡';
  g.addPopup(e.x,e.y-38,t.prize,'#ffde7e',true);
  for(let k=0;k<z;k++)t.nodes.push({x:e.x+18*(k+1),y:e.y+12,i:3});
 }
 claim(){
  const t=this.trip,d=this.data;if(!t.clear)return '';
  d.reach=Math.max(d.reach,Math.min(2,t.zone+1));
  const own=t.zone===2?d.seals:d.arms,index=t.zone===2?4:t.zone+1;
  if(own[index])d.money+=[40,80,140][t.zone];own[index]=true;
  for(const i of t.cards){if(d.cards[i]<2)d.cards[i]++;else d.money+=30}
  return this.reveal+' · 已入库';
 }


 trialKit(){
  this.trial=true;this.g.atGate=false;this.g.gate.classList.add('hidden');this.g.gameoverOverlay.classList.add('hidden');this.tab='kit';this.paint()
 }
 home(msg=''){
  this.trial=false;this.g.gate.classList.add('hidden');this.g.atGate=false;this.g.tutorialOpen=false;
  this.g.tutorialOverlay.classList.add('hidden');
  this.tab=this.data.report?'report':this.data.night?'night':'home';this.paint(msg);
 }
 back(){if(this.busy||this.tab==="lore")return;if(this.trial)return this.act('gate');if(this.trip){if(!this.g.gameOver)this.resume()}else if(this.tab==='home')this.act('gate');else this.home()}
 paint(msg=''){
  const d=this.data,g=this.g,t=this.tab,n=d.night;
  this.visible=true;this.box.hidden=false;this.box.inert=false;g.pointerDown=false;g.resetJoystick();
  const nav=[['home','洞府'],['brew','工坊'],['up','修炼'],['upgrade','扩建'],['market','黑市']];
  const titles={home:Hall.tiers[d.tier],upgrade:'万仙阁 · 扩建',market:'黑市',routes:'选择秘境',lore:'北坛封印',prize:'灵宝现世',brew:'丹炉与剑台',up:'修炼堂',kit:'行前整备',night:'万仙阁',report:'今夜账簿',bag:'储物袋',dead:'魂归古潭'};
  let body='',foot='',intro='',top='';
  const inv=(a)=>`<div class="ledger">${a.map((v,i)=>`<span style="--ink:${colors[i]}"><i></i>${mats[i]} <b>${v}</b></span>`).join('')}</div>`;
  if(['home','brew','up','market','upgrade'].includes(t)){
   top=nav.map(([id,name])=>button(id,name,t===id?'chosen':'')).join('')+button('gate','标题');
   foot=button(d.slot===2?'open':'routes',d.slot===2?'开门迎客':'整备出行','main');
   if(d.slot!==2)foot=button('rest','休整半日')+foot;
  }
  if(t==='home'){
   intro=['晨雾未散。今日可入古潭两次，入夜后开店。','日影西斜。再探一次，或休整到夜里。','坊市灯火已明。先去工坊备货，再开门迎客。'][d.slot];
   body=Hall.stage(d.tier)+'<div class="shop-info"><span>今夜 '+(4+d.tier*2)+' 客 · 售价加成 '+(d.tier*20)+'%</span><small>待售 '+sum(d.wares)+' 件　·　工坊制作商品</small></div>'+inv(d.stock);
  }else if(t==='upgrade'){
   intro='用营业收入扩建店面，吸引更多客人。升级后所有商品售价提高。';body=this.ladder()
  }else if(t==='market'){
   intro='一次买断，每次出行都能装备。星回符只在霜天台掉落。';body=this.market()
  }else if(t==='routes'){
   intro='采集后随时可撤离。清除守卫，在北坛唤醒首领。';body=this.routes();foot=button('home','返回')
  }else if(t==='lore'){
   body=Wonders.scene(this,this.trip,true);foot=button('resume','暂不挑战')+button('fight','破开封印','main');msg='开战时灵气至少恢复至 36 秒'
  }else if(t==='prize'){
   body=Wonders.scene(this,this.trip,false);msg='宝物已入袋，安全撤离后永久保留。';foot=button('resume','继续采集')+button('leave','携宝撤离','main')
  }else if(t==='brew'){
   intro='每次制作消耗下列材料，成品会留在货架上。';
   body=inv(d.stock)+'<div class="wares">'+goods.map(([name,cost,price],i)=>button('craft'+i,`<strong>${name} ×${d.wares[i]}</strong><small>${names(cost)}</small><small>制作一件 · 售 ${this.price(i,false)}</small>`,'item',cost.some((v,k)=>v>d.stock[k]))).join('')+'</div>';
  }else if(t==='up'){
   intro='永久强化只在古潭探索生效，独立试剑保持原有数值。';
   body='<div class="wares three">'+['本命剑','储物袋','护体玉'].map((v,i)=>{
    const l=d.level[i],cost=50+l*45;
    return button('level'+i,`<strong>${v} · ${l} 阶</strong><small>${['伤害 +'+12*l+'%','容量 '+this.cap,'灵气 '+this.air+' 秒'][i]}</small><small>${l>=5?'已满阶':['伤害 +12%','容量 +3','灵气 +15 秒'][i]+' · '+cost+' 灵石'}</small>`,'item',l>=5||d.money<cost)
   }).join('')+'</div>';
     body+='<div class="shop-info"><span>'+(d.realm?'筑基 · 气血 +80':'炼气 · 突破解锁乾蓝冰剑')+'</span>'+button('ascend',d.realm?'已筑基':'突破 · 150 灵石','',d.money<150||!!d.realm)+'</div><p>永久技能卡　'+d.cards.map((v,i)=>'QWER'[i]+' +'+v).join('　')+' · 探索开局生效，每项最多两张，多余兑换 30 灵石</p>';
  }else if(t==='kit'){
   const a=g.armory();
   intro='选一件武器和一种符箓。命盘仅强化所选神通或补给同种符箓。';
   body='<div class="wares three">'+a.map((w,i)=>!d.arms[i]||i===2&&!d.realm?button('locked','<div class="mystery">?</div><strong>'+(d.arms[i]?w.name+' · 未筑基':'未辨法器')+'</strong><small>'+(i===1?'古潭首领掉落或黑市购买':d.arms[i]?'前往修炼堂突破筑基':'赤焰峡首领掉落 · 需筑基')+'</small>','locked item',true):button('weapon'+i,`<strong style="color:${w.color}">${w.name}</strong>${w.skills.map((v,k)=>`<small>${'QWER'[k]}　${v[0]} · ${v[1]}</small>`).join('')}`,'item '+(i===d.weapon?'chosen':''))).join('')+'</div><div class="seals">'+g.seals().map((v,i)=>button('seal'+i,d.seals[i]?v.name:i===4?'？秘符':'？黑市',d.seal===i?'chosen':'',!d.seals[i])).join('')+'</div><p>'+g.seals()[d.seal].desc()+' · 出发携带 1 张</p>';
   foot=button(this.trial?'gate':'routes','返回')+button('go',this.trial?'六波试剑':'进入'+Regions.list[this.zone||0].name,'main');
  }else if(t==='night'){
   const i=n.orders[n.index],guest=['采药散修','游方剑客','符堂弟子','云游长老'][i];
   intro=`第 ${n.index+1} / ${n.orders.length} 位 · ${guest}求购「${goods[i][0]}」　今夜已收 ${n.income} 灵石`;
   body=Hall.stage(d.tier,i,'掌柜，可有'+goods[i][0]+'？')+'<div class="wares">'+goods.map(([name,,price],j)=>button('sell'+j,`<strong>${name} ×${d.wares[j]}</strong><small>${i===j?'应单 +25%':'推荐此物'} · 收 ${this.price(j,i===j)} 灵石</small>`,'item '+(i===j?'chosen':''),!d.wares[j])).join('')+'</div>';
   foot=button('pass','送客')+button('close','打烊结算','main');
  }else if(t==='report'){
   const r=d.report;
   intro='灯火渐息。余货与原料都将保留到明日。';
   body=`<div class="wares three"><article>成交<strong>${r.sold} 笔</strong></article><article>应单<strong>${r.exact} 笔</strong></article><article>营收<strong>${r.income} 灵石</strong></article></div>`;
   foot=button('next','休息至明晨','main');
  }else{
   const a=this.trip.bag;
   body=inv(a)+(this.trip.clear?'<p>秘宝 · '+this.reveal+'（撤离保留，阵亡丢失）</p>':'');intro=t==='dead'?'探索失利。可从袋中保住一件材料，本次灵石散失。':`已装 ${sum(a)} / ${this.cap}　·　可带回 ${g.stones} 灵石　·　撤离将结束本次探索`;
   if(t==='dead')foot=sum(a)?a.map((v,i)=>v?button('keep'+i,'保留'+mats[i]):'').join(''):button('lost','返回洞府','main');
   else{
    body+='<div class="seals">'+a.map((v,i)=>v?button('discard'+i,'丢弃一份'+mats[i]):'').join('')+'</div>';
    foot=button('resume','继续探索')+button('leave','携物撤离','main');
   }
  }
  this.box.dataset.tab=t;this.box.innerHTML=`<div class="folio"><header><span>第 ${d.day} 日　◇　${periods[d.slot]}</span><span>◆　${d.money} 灵石</span></header><div class="heading"><h2>${titles[t]}</h2><nav>${top}</nav></div><p>${intro}</p>${body}<footer><small role="status">${this.unsaved?'未能写入本地存档':msg||'自动存档 · '+(this.trip?'回城后保存收获':'本机浏览器')}</small><div>${foot}</div></footer></div>`;
  Hall.mount();if(t==='lore'||t==='prize'){
    Wonders.showcase(this);
    const sheet=$('lord-art');
    if(t==='lore'&&!sheet.complete)sheet.addEventListener('load',()=>{if(this.tab==='lore')Wonders.showcase(this)},{once:true});
  }
 }
 act(id){
  if(this.busy)return;
  const d=this.data,j=Number(id.slice(-1));let msg='';
  if(id==='fight')return this.fight();
  if(id.startsWith('zone')){this.zone=j;this.tab='kit';this.paint();return}
  if(id.startsWith('expand')){d.money-=[0,120,420][j];d.tier=j;this.save();return this.home(Hall.tiers[j]+' 落成！')}
  if(id==='ascend'){d.realm=1;d.money-=150;this.save();this.paint('突破筑基 · 气血提升');return}
  if(id.startsWith('buy')){d.money-=[180,40,65,80][j];if(j)d.seals[j]=true;else d.arms[1]=true;this.save();this.paint('已收入行囊');return}
  if(id==='gate'){this.visible=false;this.box.hidden=true;this.g.gate.classList.remove('hidden');this.g.atGate=true;this.g.tutorialOpen=true;globalThis.SFX.setBossMode(false);return}
  if(id==='go'&&this.trial){this.visible=false;this.box.hidden=true;Regions.select(this.g,0);this.g.closeTutorial();this.g.resetRun();return}
  if(id==='go')return this.start();
  if(id==='resume')return this.resume();
  if(id==='leave')return this.bank(this.trip.bag,this.g.stones);
  if(id==='lost'||id.startsWith('keep')){let a=empty();if(id!=='lost')a[j]=1;return this.bank(a,0)}
  if(id.startsWith('discard'))this.trip.bag[j]--;
  else if(id.startsWith('weapon'))d.weapon=j;
  else if(id.startsWith('seal'))d.seal=j;
  else if(id.startsWith('craft')){
    goods[j][1].forEach((v,i)=>d.stock[i]-=v);d.wares[j]++;msg=goods[j][0]+'已入库';
  }else if(id.startsWith('level')){d.money-=50+45*d.level[j];d.level[j]++;msg='修炼完成'}
  else if(id==='rest'){d.slot++;this.tab='home'}
  else if(id==='open'){
    d.night={orders:Array.from({length:4+d.tier*2},(_,k)=>(d.day-1+k)%4),index:0,income:0,sold:0,exact:0};this.tab='night';
  }else if(id==='close'||id==='pass'||id.startsWith('sell')){
    const n=d.night;let pay=0,match=false;
    if(id.startsWith('sell')){
      const exact=j===n.orders[n.index],v=this.price(j,exact);pay=v;match=exact;
      d.wares[j]--;n.sold++;if(exact)n.exact++;n.income+=v;d.money+=v;msg=goods[j][0]+'售出 · +'+v+' 灵石';
    }
    if(++n.index>=n.orders.length||id==='close'){d.report=n;d.night=null;this.tab='report'}
    if(id!=='close'){
      this.save();this.busy=true;Hall.trade(this,id==='pass'?-1:j,pay,match);
      this.box.querySelectorAll('button').forEach(b=>b.disabled=true);
      setTimeout(()=>{this.busy=false;this.paint(msg)},1400);return
    }
  }else if(id==='next'){d.report=null;d.day++;d.slot=0;this.tab='home'}
  else this.tab=id;
  this.save();this.paint(msg)
 }
 start(){
  const g=this.g;this.trip={zone:this.zone||0,cards:[],clear:false,slow:0,bag:empty(),nodes:[],boss:false,air:this.air};
  Regions.select(g,this.trip.zone);g.closeTutorial();g.resetRun();this.resume();
  $('btn-restart').hidden=true;$('game-root').classList.add('exploring');
  g.hintEl.textContent='左侧开匣 · 右侧悟碑 · 南方灵泉回血';g.hintLife=5;
 }
 populate(){
  const g=this.g,t=this.trip;
  t.fields=[];Wonders.seed(t);
  for(const [x,y,i] of [[463,327,0],[406,303,0],[308,360,0],[180,326,0],[580,326,1],[648,318,1],[735,356,1],[868,324,1],[520,435,0],[520,515,1],[464,220,0],[586,221,1]]){
   const a=MapUtil.clampToWalkable(x+Math.random()*14-7,y+Math.random()*10-5,6);
   t.nodes.push({...a,i});
  }
  const scale=1+t.zone*.36;
  if(t.zone){
   for(const x of [237,790])g.spawnSingleEnemy('torch_wraith',x,350,scale);
   if(t.zone===2)for(const x of [400,640])g.spawnSingleEnemy('shadow_blade',x,260,scale);
   for(const x of [245,785])for(const y of [208,400])t.nodes.push({x,y,i:y===400?0:1});
  }
  g.spawnSingleEnemy('shadow_blade',295,328,scale);
  g.spawnSingleEnemy('torch_wraith',738,328,scale);
  g.spawnSingleEnemy('stone_sentinel',520,216,scale);
  for(const enemy of g.enemies){
    if(!t.zone)continue;
    enemy.affinity=t.zone;
    const mage=enemy.type==='torch_wraith',rock=enemy.type==='stone_sentinel';
    enemy.cfg={...enemy.cfg,name:t.zone===1?(mage?'执火使':rock?'熔岩傀':'炉卫'):(mage?'寒灯使':rock?'霜甲傀':'雪影'),
      damage:Math.round(enemy.cfg.damage*(1+.13*t.zone)),speed:enemy.cfg.speed*(t.zone===2?1.16:1)};
    if(rock)enemy.cfg.slamRadius+=t.zone*6;
  }
 }
 drop(e){this.loot(e)}
 bag(){if(this.trip&&!this.trip.rewardPending&&!this.g.gameOver&&!this.g.weaponPickPause&&!this.g.codexOpen&&!this.g.tutorialOpen&&this.g.player.hp>0){this.tab='bag';this.paint()}}
 resume(){this.visible=false;this.box.hidden=true;$('trip-panel').hidden=false}
 fall(){if(this.g.gameOver)return;this.g.gameOver=true;this.tab='dead';this.paint()}
 bank(a,stones){
  const d=this.data,g=this.g;const prize=g.gameOver?"":this.claim();$("boss-words").hidden=true;Regions.select(g,0);d.slot++;d.money+=stones;a.forEach((v,i)=>d.stock[i]+=v);
  this.trip=null;g.gameOver=true;g.clearTrip();$('trip-panel').hidden=true;
  $('game-root').classList.remove('exploring');$('btn-restart').hidden=false;
  globalThis.SFX.setBossMode(false);this.save();this.home(prize||'带回 '+names(a)+' · '+stones+' 灵石');
 }
 tick(dt){
  const t=this.trip,g=this.g,p=g.player;if(g.gameOver||p.hp<=0)return;
  if(t.rewardPending){$('boss-words').hidden=true;return}t.air-=dt;if(t.boss){this.speak(dt);Duels.tick(g,dt)}Wonders.touch(this);
  if(t.air<0){t.drain=(t.drain||0)-dt;if(t.drain<=0){t.drain=1;g.damagePlayer(22)}}
  if(g.gameOver||p.hp<=0)return;
  if(t.air<12)g.guide('air','灵气将尽，点击撤离带回收获',4);
  if(!t.boss&&!g.enemies.length){if(Math.hypot(p.x-520,p.y-213)>=42)t.declined=false;
   g.guide('altar','北上靠近金印挑战首领，或直接撤离',5);
   if(!t.declined&&Math.hypot(p.x-520,p.y-213)<35){
    t.declined=true;this.encounter();return;
   }
  }
  t.nodes=t.nodes.filter(o=>{
   if(Math.hypot(p.x-o.x,p.y-o.y)>29)return true;
   if(sum(t.bag)>=this.cap){g.guide('full','储物袋已满，可整理或撤离');return true}
   t.bag[o.i]++;g.addPopup(o.x,o.y-18,mats[o.i]+' +1',colors[o.i],true);g.spawnBurst(o.x,o.y,colors[o.i],9,52);return false;
  });
 }
 hud(){
  const t=this.trip,g=this.g;
  g.hudWave.textContent=periods[this.data.slot]+' · 灵气';g.hudTimer.textContent=Math.max(0,Math.ceil(t.air))+'s';
  g.hudTimer.style.color=t.air<12?'#ff886e':'';
  g.hudObjective.textContent=g.enemies.length?'余敌 '+g.enemies.length:t.clear?'已破阵':'北坛可挑战';
  $('pack-btn').textContent='储物袋 '+sum(t.bag)+'/'+this.cap;
 }
 points(){return !this.trip.boss&&!this.g.enemies.length?[...this.trip.nodes,{x:520,y:213,i:4}]:this.trip.nodes}
 mini(){const c=this.g.miniCtx;for(const o of this.points()){c.fillStyle=colors[o.i]||'#ffe078';c.fillRect(o.x/10-1,o.y/620*64-1,2,2)}}
 draw(c){
  const t=this.trip;Wonders.landmarks(c,this);
  if(t.slow>0){
   const {x,y}=t.trophy;c.save();c.translate(x,y);c.fillStyle='#ffdf8245';c.fillRect(-12,-200,24,200);c.fillStyle='#fff1a6';c.fillRect(-2,-190,4,190);
   Wonders.item(c,t.zone,0,-24-(1.4-t.slow)*29,.43,t.repeat);c.restore();
  }
  for(const {x,y,i} of this.points()){
   c.save();c.translate(x,y);const col=colors[i]||'#ffda76';c.shadowColor=col;c.shadowBlur=7;
   c.beginPath();c.ellipse(0,1,i===4?26:10,i===4?15:5,0,0,Math.PI*2);c.strokeStyle=col;c.lineWidth=1;c.stroke();
   c.translate(0,-8+Math.sin(this.g.time*3+x)*2);c.fillStyle=col;
   if(i===0){for(let k=-1;k<2;k++){c.save();c.rotate(k*.83);c.fillRect(-2,-8,4,9);c.restore()}c.fillRect(-1,0,2,7)}
   else if(i===4){c.font='bold 14px KaiTi,serif';c.textAlign='center';c.fillText('唤魔',0,2)}
   else{c.rotate(Math.PI/4);c.fillRect(-5,-5,10,10);c.fillStyle='#fff';c.fillRect(-4,-4,5,2)}
   c.restore();
  }
 }
}
window.Estate=Estate;
})();
