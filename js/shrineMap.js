// 古刹水台地图：2.5D 像素月下青苔神殿 + 发光碧水 + 红木牌坊 + 游鱼花瓣 + 浮灯
(function (global) {
  'use strict';

  const WORLD_W = 1040;
  const WORLD_H = 620;

  // 可行走石台区域（多块矩形拼接形成十字古刹水台，方便拉扯风筝）
  const WALK_RECTS = [
    { x1: 244, y1: 184, x2: 796, y2: 472 }, // 中央青石主庭院
    { x1: 422, y1: 112, x2: 618, y2: 196 }, // 北侧神像石阶祭坛
    { x1: 102, y1: 274, x2: 262, y2: 382 }, // 西侧红木牌坊石桥
    { x1: 778, y1: 274, x2: 938, y2: 382 }, // 东侧古灯石桥
    { x1: 462, y1: 460, x2: 578, y2: 556 }  // 南侧入坛石栈
  ];

  // 实体圆柱碰撞（石像底座 + 四角石柱，半径克制防卡脚）
  const OBSTACLES = [
    { x: 520, y: 132, r: 22, kind: 'statue' },
    { x: 350, y: 242, r: 10, kind: 'pillar' },
    { x: 690, y: 242, r: 10, kind: 'pillar' },
    { x: 350, y: 416, r: 10, kind: 'pillar' },
    { x: 690, y: 416, r: 10, kind: 'pillar' }
  ];

  // 石灯与水灯发光点
  const LANTERNS = [
    { x: 258, y: 278, type: 'stone' },
    { x: 258, y: 378, type: 'stone' },
    { x: 782, y: 278, type: 'stone' },
    { x: 782, y: 378, type: 'stone' },
    { x: 432, y: 186, type: 'stone' },
    { x: 608, y: 186, type: 'stone' },
    { x: 468, y: 476, type: 'stone' },
    { x: 572, y: 476, type: 'stone' },
    // 水面浮灯
    { x: 170, y: 458, type: 'water', phase: 0.4 },
    { x: 332, y: 534, type: 'water', phase: 1.7 },
    { x: 730, y: 518, type: 'water', phase: 2.9 },
    { x: 874, y: 446, type: 'water', phase: 4.1 },
    { x: 842, y: 196, type: 'water', phase: 5.2 },
    { x: 204, y: 192, type: 'water', phase: 2.1 }
  ];

  function hash2(x, y) {
    let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
    n = (n ^ (n >> 13)) * 1274126177;
    return ((n ^ (n >> 16)) >>> 0) / 4294967295;
  }

  function pointInRects(x, y, pad) {
    const p = pad || 0;
    for (let i = 0; i < WALK_RECTS.length; i++) {
      const r = WALK_RECTS[i];
      if (x >= r.x1 + p && x <= r.x2 - p && y >= r.y1 + p && y <= r.y2 - p) {
        return true;
      }
    }
    return false;
  }

  function isWalkable(x, y, radius) {
    const rad = radius || 10;
    if (!pointInRects(x, y, 4)) return false;
    for (let i = 0; i < OBSTACLES.length; i++) {
      const o = OBSTACLES[i];
      const dx = x - o.x;
      const dy = y - o.y;
      const minD = o.r + rad;
      if (dx * dx + dy * dy < minD * minD) return false;
    }
    return true;
  }

  // 把任意坐标平滑投影到最近的可行走石台上（避免点到水面卡住）
  function clampToWalkable(x, y, radius) {
    const rad = radius || 10;
    let bx = x;
    let by = y;
    if (!pointInRects(x, y, 6)) {
      let bestDist = Infinity;
      for (let i = 0; i < WALK_RECTS.length; i++) {
        const r = WALK_RECTS[i];
        const cx = Math.max(r.x1 + 8, Math.min(r.x2 - 8, x));
        const cy = Math.max(r.y1 + 8, Math.min(r.y2 - 8, y));
        const d2 = (x - cx) * (x - cx) + (y - cy) * (y - cy);
        if (d2 < bestDist) {
          bestDist = d2;
          bx = cx;
          by = cy;
        }
      }
    }
    // 推离障碍柱
    for (let i = 0; i < OBSTACLES.length; i++) {
      const o = OBSTACLES[i];
      const dx = bx - o.x;
      const dy = by - o.y;
      const d = Math.hypot(dx, dy) || 0.001;
      const minD = o.r + rad;
      if (d < minD) {
        bx = o.x + (dx / d) * minD;
        by = o.y + (dy / d) * minD;
      }
    }
    return { x: bx, y: by };
  }

  class ShrineMap {
    constructor() {
      this.width = WORLD_W;
      this.height = WORLD_H;
      this.walkRects = WALK_RECTS;
      this.obstacles = OBSTACLES;
      this.lanterns = LANTERNS;
      this.center = { x: 520, y: 326 };
      this.baseCanvas = document.createElement('canvas');
      this.baseCanvas.width = WORLD_W;
      this.baseCanvas.height = WORLD_H;
      this.koi = [
        { cx: 180, cy: 492, rx: 46, ry: 22, angle: 0.4, speed: 0.36, color: '#e6623a', spot: '#fff0d4' },
        { cx: 318, cy: 552, rx: 52, ry: 18, angle: 2.3, speed: -0.31, color: '#f08243', spot: '#ffe8bd' },
        { cx: 745, cy: 540, rx: 56, ry: 20, angle: 1.1, speed: 0.34, color: '#df5235', spot: '#fff5df' },
        { cx: 876, cy: 196, rx: 44, ry: 24, angle: 4.0, speed: -0.29, color: '#ee7b40', spot: '#fff1d1' }
      ];
      this.petals = [];
      for (let i = 0; i < 28; i++) {
        this.petals.push({
          x: Math.random() * WORLD_W,
          y: Math.random() * WORLD_H,
          vx: 7 + Math.random() * 10,
          vy: 4 + Math.random() * 7,
          phase: Math.random() * Math.PI * 2,
          kind: i % 3 === 0 ? 'firefly' : 'petal'
        });
      }
      this.centerGlow = 0;
      this.buildBaseCanvas();
    }

    pulseCenter(amount) {
      this.centerGlow = Math.min(1, this.centerGlow + amount);
    }

    buildBaseCanvas() {
      const ctx = this.baseCanvas.getContext('2d');
      ctx.imageSmoothingEnabled = false;

      // 1. 深邃月夜碧水底色（纵向渐变）
      const grad = ctx.createLinearGradient(0, 0, 0, WORLD_H);
      grad.addColorStop(0, '#0a222b');
      grad.addColorStop(0.35, '#0d3240');
      grad.addColorStop(0.7, '#13515c');
      grad.addColorStop(1, '#10343c');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);

      // 远景水墨山影 + 月色（左上与右上，呼应参考图1）
      this.drawDistantCliffs(ctx);

      // 右上角水面远方诡异石碑剪影（呼应参考图2）
      this.drawDistantMonolith(ctx, 916, 86);
      this.drawDistantMonolith(ctx, 118, 92);

      this.paintRuins(ctx);
    }
    // Static pixel scenery is baked once, independently of collision geometry.
    paintRuins(c) {
      let seed=837;
      const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      const dot=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h))};
      const light=(x,y,r,col)=>{const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'transparent');dot(x-r,y-r,r*2,r*2,g)};
      const line=(x,y,u,v,w,col)=>{c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()};
      const ring=(x,y,r,col,w=1)=>{c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke()};
      for(let i=0;i<6300;i++){
        const x=rand()*1040,y=rand()*620;
        dot(x,y,rand()*16+1,1,rand()>.48?'#70e5cc20':'#04112433');
      }
      for(const {x1:x,y1:y,x2:u,y2:v} of WALK_RECTS){
        dot(x-3,y-3,u-x+6,v-y+20,'#0a1723');
        for(let a=x;a<u;a+=15){
          dot(a,v,14,15,'#1b3640');dot(a,v,3,14,'#2d5152');
          for(let j=0;j<9;j++)dot(a+rand()*13,v+rand()*13,2,rand()*5,'#0e202986');
          dot(a,v+17+rand()*2,rand()*14,1,'#71e4c393');
        }
      }
      c.save();c.beginPath();
      for(const r of WALK_RECTS)c.rect(r.x1,r.y1,r.x2-r.x1,r.y2-r.y1);
      c.clip();
      dot(0,0,1040,620,'#182c38');
      for(let y=100;y<584;y+=27){
        for(let x=64;x<966;){
          const w=30+Math.floor(rand()*27),tone=Math.floor(rand()*9);
          dot(x,y,w-1,26,'rgb('+(34+tone)+','+(54+tone)+','+(67+tone)+')');
          dot(x+2,y,w-4,1,'#8bb1b124');dot(x+1,y+25,w-2,1,'#07132435');
          for(let k=0;k<48;k++)dot(x+rand()*(w-6),y+rand()*24,rand()*5,rand()*1.6,k%2?'#8dceb20c':'#03172b12');
          if(rand()<.4){let a=x+rand()*w,b=y;for(let k=0;k<8;k++){dot(a,b,2,1,'#10243391');a+=rand()*4-2;b++}}
          x+=w;
        }
      }
      light(530,302,280,'#68b8a849');
      for(let x=102;x<938;x+=2)for(let y=112;y<556;y+=2){
        if(!pointInRects(x,y,0))continue;
        const edge=d=>!pointInRects(x-d,y,0)||!pointInRects(x+d,y,0)||!pointInRects(x,y-d,0)||!pointInRects(x,y+d,0);
        if(edge(2))dot(x,y,2,2,'#668582');
        else if(edge(8))dot(x,y,2,2,'#364e56');
        else if(edge(10))dot(x,y,2,2,'#142938');
        if(edge(26)&&rand()>.92){
          for(let j=0;j<14;j++)dot(x+rand()*11-6,y+rand()*7-4,rand()*4,rand()*2,['#1f4744','#386052','#5c7353','#142f37'][j%4]);
        }
      }
      for(let i=0;i<650;i++){
        let x=rand()*880+80,y=rand()*465+100;
        if(Math.hypot(x-520,y-328)<165&&rand()<.94)continue;
        dot(x,y,3,1,'#471c2b');dot(x+1,y-1,2,1,rand()<.6?'#b44840':'#d87b4d');
      }
      for(let s=0;s<5;s++){
        let y=171+s*6;
        dot(463,y,114,6,'#122634');dot(463,y,114,4,'#425a63');dot(463,y,114,1,'#728585');
        for(const x of [466,570])dot(x,y,4,4,'#a68054');
      }
      c.save();c.translate(520,328);c.scale(1,.78);
      for(const r of [37,55,58,87,91,108,112]){
        ring(0,1,r,'#9dd4b533',1.5);ring(0,0,r,'#132736ba',1.5);
      }
      for(let i=0;i<64;i++){
        c.rotate(Math.PI/32);
        line(0,-108,0,-(i%4?105:99),1,'#bfa26888');
        if(i%8)continue;
        for(let j=0;j<3;j++){
          let y=-80+j*6;
          if((i/8)&(1<<j)){dot(-13,y,10,3,'#172f3b');dot(3,y,10,3,'#172f3b')}
          else dot(-13,y,26,3,'#172f3b');
        }
        line(0,-55,39,-39,1,'#9fbca866');line(0,-55,39,39,1,'#8bcab244');
        ring(0,-98,3,'#c4a46b99');dot(-1,-99,2,2,'#f6d289');
      }
      c.restore();c.restore();
      // Tiered vermilion maple canopies with backlit tips and hanging lamps.
      const tree=(x,y,dir,size)=>{
        c.save();c.translate(x,y);c.scale(dir*size,size);
        const branch=(x,y,u,v,w)=>{line(x,y,u,v,w,'#0b1522');line(x,y-2,u,v-2,1,'#613841')};
        branch(-18,32,8,-9,13);branch(8,-9,42,-32,8);branch(42,-32,96,-36,4);
        branch(16,-16,-18,-49,7);branch(29,-24,33,-55,5);branch(0,5,65,-10,3);
        for(const [u,v,r] of [[6,-45,36],[52,-52,31],[91,-40,24],[24,-23,24],[-26,-13,33],[65,-16,16]]){
          for(let i=0;i<95;i++){
            const a=rand()*6.28,d=Math.sqrt(rand())*r,px=u+Math.cos(a)*d,py=v+Math.sin(a)*d*.49;
            const palette=['#30182c','#531e33','#802536','#b03335','#d84731','#fa7140'];
            let l=Math.floor(1.8+(v-py)*.15+rand()*1.5);
            for(let j=0;j<11;j++)dot(px+rand()*11-5,py+rand()*7-4,rand()*5+1,rand()*3,palette[Math.min(5,Math.max(0,l+(j===10?1:0)))]);
          }
        }
        for(const [u,v] of [[81,-6],[47,8]]){
          dot(u,-31,1,v+30,'#201420');dot(u,v,1,14,'#cf4838');
          dot(u-4,v-6,9,11,'#69192b');dot(u-5,v-4,11,7,'#ea4525');dot(u-2,v-4,5,7,'#ffad47');
          dot(u-3,v-7,7,2,'#efad60');dot(u-3,v+4,7,1,'#ffb653');light(u,v,25,'#ff6e2366');
        }
        c.restore()
      };
      tree(193,154,1,1.38);tree(837,155,-1,1.48);tree(105,240,1,.83);tree(935,250,-1,.84);
      tree(190,550,1,1.36);tree(854,554,-1,1.52);
      for(const l of LANTERNS)if(l.type==='stone'){
        const {x,y}=l;
        light(x,y,56,'#fba2404f');dot(x-6,y-4,13,6,'#14232d');dot(x-4,y-12,9,9,'#67432d');
        dot(x-3,y-11,7,7,'#ff9735');dot(x-1,y-11,3,7,'#fff4a2');
        dot(x-7,y-13,15,2,'#182537');dot(x-5,y-15,11,2,'#55615f');dot(x-2,y-17,5,2,'#b88d54');
      }
    }

    drawDistantCliffs(ctx) {
      // 右上角像素圆月与倒影
      ctx.fillStyle = 'rgba(218, 245, 224, 0.85)';
      ctx.beginPath();
      ctx.arc(926, 46, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(182, 238, 220, 0.16)';
      ctx.beginPath();
      ctx.arc(926, 46, 36, 0, Math.PI * 2);
      ctx.fill();

      // 左侧雾山剪影
      ctx.fillStyle = '#0d2b32';
      ctx.beginPath();
      ctx.moveTo(0, 170);
      ctx.lineTo(44, 72);
      ctx.lineTo(96, 94);
      ctx.lineTo(148, 38);
      ctx.lineTo(222, 118);
      ctx.lineTo(222, 0);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();

      // 右侧断崖剪影
      ctx.fillStyle = '#0e2c33';
      ctx.beginPath();
      ctx.moveTo(WORLD_W, 180);
      ctx.lineTo(988, 96);
      ctx.lineTo(940, 112);
      ctx.lineTo(868, 48);
      ctx.lineTo(804, 112);
      ctx.lineTo(804, 0);
      ctx.lineTo(WORLD_W, 0);
      ctx.closePath();
      ctx.fill();
    }

    drawDistantMonolith(ctx, x, y) {
      // 远方诡异发光圆环石碑（参考图2）
      ctx.strokeStyle = 'rgba(148, 242, 232, 0.25)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y - 10, 24, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#18323a';
      ctx.fillRect(x - 10, y - 22, 20, 40);
      ctx.fillStyle = '#254852';
      ctx.fillRect(x - 7, y - 28, 14, 10);
      // 三枚诡异白眼
      ctx.fillStyle = '#d4fff8';
      ctx.fillRect(x - 1, y - 24, 2, 2);
      ctx.fillRect(x - 1, y - 19, 2, 2);
      ctx.fillRect(x - 1, y - 14, 2, 2);
    }

    getRenderProps() {
      const props = [];
      OBSTACLES.forEach(o => {
        props.push({
          y: o.y,
          draw: (ctx, time, sprites) => {
            if (o.kind === 'statue') {
              this.drawShrineStatue(ctx, o.x, o.y, time, sprites);
            } else {
              this.drawMossPillar(ctx, o.x, o.y);
            }
          }
        });
      });
      // 西桥红木牌坊（参考图1）
      props.push({
        y: 276,
        draw: (ctx, time) => this.drawToriiArch(ctx, 178, 276, time)
      });
      return props;
    }

    drawMossPillar(ctx, x, y) {

      ctx.save();ctx.translate(x,y);
      const rect=(u,v,w,h,col)=>{ctx.fillStyle=col;ctx.fillRect(u,v,w,h)};
      ctx.fillStyle='#07101d77';ctx.beginPath();ctx.ellipse(3,3,15,6,0,0,Math.PI*2);ctx.fill();
      for(const [a,b,w,h,col] of [
        [-10,-4,20,7,'#101c29'],[-9,-5,18,3,'#627473'],[-7,-24,14,19,'#142630'],[-6,-22,3,16,'#40525a'],
        [-6,-22,1,15,'#71817c'],[4,-22,2,16,'#2a3c41'],[-8,-26,16,4,'#0c1a24'],[-9,-27,18,2,'#97724e'],
        [-7,-34,14,7,'#402927'],[-5,-34,10,6,'#ec772f'],[-3,-34,6,6,'#fff19f'],[-1,-34,1,6,'#804028'],
        [-12,-36,24,3,'#101b27'],[-9,-38,18,3,'#42535b'],[-6,-40,12,3,'#657370'],[-3,-43,6,4,'#25313a'],
        [-1,-45,2,3,'#c19362'],[-11,-37,4,1,'#8b9e8c'],[7,-37,4,1,'#8b9e8c'],
        [-3,-19,6,1,'#a08054'],[-1,-18,2,7,'#b9955f'],[-2,-16,4,1,'#ffd280'],[-2,-11,4,1,'#a08054']
      ])rect(a,b,w,h,col);
      const g=ctx.createRadialGradient(0,-31,0,0,-31,23);
      g.addColorStop(0,'#ffbc4b88');g.addColorStop(1,'#ff922300');rect(-24,-55,48,48,g);ctx.restore();
    }
    drawShrineStatue(ctx, x, y, time, sprites) {
      // 背后微光像素法轮（参考图1 & 图2）
      const pulse = 0.72 + Math.sin(time * 2.1) * 0.22;
      ctx.save();
      ctx.strokeStyle = `rgba(218, 250, 232, ${0.42 * pulse})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y - 54, 26, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(116, 234, 214, ${0.24 * pulse})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(x, y - 54, 33, 0, Math.PI * 2);
      ctx.stroke();

      // 底座阴影
      ctx.fillStyle = 'rgba(4, 12, 16, 0.52)';
      ctx.beginPath();
      ctx.ellipse(x, y + 4, 28, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      const img = sprites && sprites.shrine_statue;
      if (img && img.complete && img.naturalWidth > 0) {
        const targetH = 76;
        const targetW = Math.round(targetH * (img.naturalWidth / img.naturalHeight));
        ctx.drawImage(img, Math.round(x - targetW / 2), Math.round(y - targetH + 10), targetW, targetH);
      } else {
        // 像素风手绘青苔古佛石像兜底
        ctx.fillStyle = '#2d4145';
        ctx.fillRect(x - 18, y - 10, 36, 14);
        ctx.fillStyle = '#425b5f';
        ctx.fillRect(x - 14, y - 48, 28, 40);
        ctx.fillStyle = '#536f72';
        ctx.fillRect(x - 9, y - 68, 18, 22);
        ctx.fillStyle = '#3a7a3a';
        ctx.fillRect(x - 14, y - 34, 10, 14);
        ctx.fillRect(x + 6, y - 46, 8, 10);
        ctx.fillStyle = '#82cf50';
        ctx.fillRect(x - 12, y - 32, 5, 7);
        ctx.fillStyle = '#dffff6';
        ctx.fillRect(x - 1, y - 62, 2, 2);
      }
      ctx.restore();
    }

    drawToriiArch(ctx, x, y, time) {
      // 朱红古刹牌坊（跨西桥北沿，带缠藤与3盏摇曳暖灯笼）
      ctx.save();
      const sway = Math.sin(time * 2.4) * 1.4;
      // 左右红柱影
      ctx.fillStyle = 'rgba(4, 12, 16, 0.4)';
      ctx.fillRect(x - 42, y - 2, 12, 6);
      ctx.fillRect(x + 30, y - 2, 12, 6);
      // 红柱
      ctx.fillStyle = '#6d231d';
      ctx.fillRect(x - 40, y - 66, 9, 68);
      ctx.fillRect(x + 31, y - 66, 9, 68);
      ctx.fillStyle = '#a43b2a';
      ctx.fillRect(x - 39, y - 66, 5, 66);
      ctx.fillRect(x + 32, y - 66, 5, 66);
      // 顶横梁
      ctx.fillStyle = '#581b17';
      ctx.fillRect(x - 52, y - 74, 104, 10);
      ctx.fillStyle = '#b4432e';
      ctx.fillRect(x - 50, y - 72, 100, 6);
      ctx.fillStyle = '#8b2f24';
      ctx.fillRect(x - 44, y - 56, 88, 6);

      for(let u=-56;u<=56;u+=2){
        const a=Math.floor(Math.pow(Math.abs(u)/56,4)*9);
        ctx.fillStyle='#101e2b';ctx.fillRect(x+u,y-80-a,2,9);
        ctx.fillStyle=u%4?'#344355':'#5c6567';ctx.fillRect(x+u,y-80-a,2,5);
        ctx.fillStyle='#b58142';ctx.fillRect(x+u,y-72-a,2,1);
      }
      for(const dx of [-36,35]){
        for(const v of [-65,-58,-12,-7]){ctx.fillStyle='#c28c52';ctx.fillRect(x+dx-5,y+v,10,2)}
        ctx.fillStyle='#101c29';ctx.fillRect(x+dx-7,y-6,14,8);
        ctx.fillStyle='#6b766c';ctx.fillRect(x+dx-6,y-6,12,2);
      }
      ctx.fillStyle='#c38849';ctx.fillRect(x-15,y-67,30,15);
      ctx.fillStyle='#172331';ctx.fillRect(x-14,y-66,28,13);
      ctx.fillStyle='#ffdc90';ctx.textAlign='center';ctx.font='bold 10px KaiTi,serif';ctx.fillText('禁 地',x,y-56);
      // 三盏暖黄灯笼
      [-18, 0, 18].forEach((ox, idx) => {
        const lx = x + ox + sway * (idx === 1 ? 1 : 0.7);
        const ly = y - 45;
        ctx.fillStyle = 'rgba(255, 174, 72, 0.22)';
        ctx.beginPath();
        ctx.arc(lx, ly + 4, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#361611';
        ctx.fillRect(lx - 1, y - 50, 2, 5);
        ctx.fillStyle = '#f58f2b';
        ctx.fillRect(lx - 4, ly, 8, 9);
        ctx.fillStyle = '#ffe89c';
        ctx.fillRect(lx - 2, ly + 2, 4, 5);
      });
      ctx.restore();
    }

    update(dt) {
      this.centerGlow = Math.max(0, this.centerGlow - dt * 1.4);
      for (let i = 0; i < this.koi.length; i++) {
        this.koi[i].angle += this.koi[i].speed * dt;
      }
      for (let i = 0; i < this.petals.length; i++) {
        const p = this.petals[i];
        p.x += p.vx * dt;
        p.y += (p.vy + Math.sin(p.phase + p.x * 0.03) * 4) * dt;
        if (p.x > WORLD_W + 12) p.x = -12;
        if (p.y > WORLD_H + 12) p.y = -12;
      }
    }

    drawBase(ctx, time) {
      ctx.drawImage(this.baseCanvas, 0, 0);

      // 动态水面波光细纹
      ctx.fillStyle = 'rgba(154, 245, 232, 0.28)';
      for (let i = 0; i < 24; i++) {
        const wx = ((i * 97 + Math.floor(time * 8)) % (WORLD_W - 40)) + 20;
        const wy = ((i * 71) % (WORLD_H - 40)) + 20;
        if (!pointInRects(wx, wy, -18)) {
          const w = 6 + Math.floor(Math.sin(time * 2 + i) * 3);
          ctx.fillRect(wx, wy, Math.max(3, w), 1);
        }
      }

      // 游动像素锦鲤
      for (let i = 0; i < this.koi.length; i++) {
        const k = this.koi[i];
        const x = k.cx + Math.cos(k.angle) * k.rx;
        const y = k.cy + Math.sin(k.angle) * k.ry;
        const dir = k.angle + (k.speed > 0 ? Math.PI / 2 : -Math.PI / 2);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(dir);
        // 水波尾迹
        ctx.strokeStyle = 'rgba(162, 246, 236, 0.25)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, 0, 8 + Math.sin(time * 4 + i) * 1.5, 0, Math.PI * 2);
        ctx.stroke();
        // 鱼身
        ctx.fillStyle = k.color;
        ctx.fillRect(-5, -2, 10, 4);
        ctx.fillStyle = k.spot;
        ctx.fillRect(-2, -1, 4, 2);
        // 摆尾
        const tailY = Math.sin(time * 9 + i) * 2;
        ctx.fillStyle = k.color;
        ctx.fillRect(-9, -1 + tailY, 4, 2);
        ctx.restore();
      }

      // 中央石阵灵气微光（施法/战斗时亮起）
      const idlePulse = 0.14 + Math.sin(time * 1.8) * 0.05 + this.centerGlow * 0.45;
      ctx.save();
      ctx.strokeStyle = `rgba(116, 246, 206, ${idlePulse})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(this.center.x, this.center.y, 58, 58 * 0.78, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // 水面漂浮河灯
      for (let i = 0; i < LANTERNS.length; i++) {
        const l = LANTERNS[i];
        if (l.type === 'water') {
          const bob = Math.sin(time * 2.2 + l.phase) * 1.5;
          const ly = l.y + bob;
          ctx.strokeStyle = 'rgba(166, 245, 232, 0.24)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(l.x, ly + 3, 10 + Math.sin(time * 2 + l.phase) * 2, 5, 0, 0, Math.PI * 2);
          ctx.stroke();
          const halo=ctx.createRadialGradient(l.x,ly,1,l.x,ly,14);
          halo.addColorStop(0,'#ffb732a6');halo.addColorStop(1,'#ff862500');ctx.fillStyle=halo;
          ctx.beginPath();
          ctx.arc(l.x, ly - 1, 13, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#402719';
          ctx.fillRect(l.x - 4, ly + 2, 8, 2);
          ctx.fillStyle = '#f5922f';
          ctx.fillRect(l.x - 3, ly - 4, 6, 6);
          ctx.fillStyle = '#fff0b2';
          ctx.fillRect(l.x - 2, ly - 3, 4, 4);
        }
      }
    }

    drawAtmosphere(ctx, time) {
      // 石灯暖色光晕叠层
      for (let i = 0; i < LANTERNS.length; i++) {
        const l = LANTERNS[i];
        if (l.type === 'stone') {
          const flk = 0.85 + Math.sin(time * 5.2 + i * 1.7) * 0.15;
          const g = ctx.createRadialGradient(l.x, l.y - 5, 2, l.x, l.y - 5, 38);
          g.addColorStop(0, `rgba(255, 210, 118, ${0.32 * flk})`);
          g.addColorStop(1, 'rgba(255, 160, 60, 0)');
          ctx.fillStyle = g;
          ctx.fillRect(l.x - 28, l.y - 33, 56, 56);
        }
      }

      // 飘散花瓣与翠绿灵萤
      for (let i = 0; i < this.petals.length; i++) {
        const p = this.petals[i];
        if (p.kind === 'firefly') {
          const alpha = 0.4 + Math.sin(time * 4 + p.phase) * 0.35;
          ctx.fillStyle = `rgba(142, 255, 206, ${alpha})`;
          ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 2);
        } else {
          ctx.fillStyle = 'rgba(255, 109, 68, 0.78)';
          ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 2);
        }
      }
    }
  }

  global.ShrineMap = ShrineMap;
  global.MapUtil = { WORLD_W, WORLD_H, WALK_RECTS, OBSTACLES, isWalkable, clampToWalkable };
})(window);
