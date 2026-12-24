// 休整期独立全屏场景像素动效：丹炉火焰与丹气 / 主角盘膝打坐吐纳 / 黑市神秘商人
(function (global) {
  'use strict';

  let rafId = 0;

  function stop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  // 计算 background-size: cover (16:9 图源) 在当前画布中的精确归一化映射，确保角色/火焰严丝合缝贴在背景物体上
  function coverPoint(w, h, nx, ny, imgAspect = 16 / 9) {
    const viewAspect = w / Math.max(1, h);
    let drawW = w, drawH = h, ox = 0, oy = 0;
    if (viewAspect > imgAspect) {
      drawW = w;
      drawH = w / imgAspect;
      oy = (h - drawH) * 0.5;
    } else {
      drawH = h;
      drawW = h * imgAspect;
      ox = (w - drawW) * 0.5;
    }
    return { x: ox + nx * drawW, y: oy + ny * drawH, scale: drawW / 512 };
  }

  function px(c, x, y, w, h, col) {
    c.fillStyle = col;
    c.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  }

  // ===== 1. 丹房工坊：丹炉火焰 + 炉腹炭火 + 翡翠丹气 + 锻剑火星 =====
  function runBrew(canvas) {
    const ctx = canvas.getContext('2d');
    const embers = Array.from({ length: 34 }, (_, i) => ({
      side: i < 20 ? 0 : 1, // 0: 丹炉, 1: 剑砧
      phase: Math.random() * 6.28,
      speed: 0.45 + Math.random() * 0.65,
      spread: (Math.random() - 0.5) * 26,
      size: 2 + Math.floor(Math.random() * 2)
    }));

    function frame(ts) {
      const t = ts * 0.001;
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width)), h = Math.max(1, Math.round(rect.height));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, w, h);

      const mouth = coverPoint(w, h, 0.212, 0.475);
      const holeL = coverPoint(w, h, 0.168, 0.675);
      const holeR = coverPoint(w, h, 0.266, 0.675);
      const anvil = coverPoint(w, h, 0.495, 0.625);
      const s = Math.max(0.7, mouth.scale);

      // 炉口翡翠灵火光晕
      const g1 = ctx.createRadialGradient(mouth.x, mouth.y - 6 * s, 2, mouth.x, mouth.y - 10 * s, 58 * s);
      const pulse = 0.62 + Math.sin(t * 7.5) * 0.14;
      g1.addColorStop(0, `rgba(140, 255, 205, ${pulse})`);
      g1.addColorStop(0.45, `rgba(56, 214, 152, ${pulse * 0.45})`);
      g1.addColorStop(1, 'transparent');
      ctx.fillStyle = g1;
      ctx.fillRect(mouth.x - 62 * s, mouth.y - 70 * s, 124 * s, 120 * s);

      // 跳动像素丹火舌（炉口）
      for (let k = -4; k <= 4; k++) {
        const fh = (12 + Math.sin(t * 10 + k * 1.4) * 7 + (4 - Math.abs(k)) * 3.5) * s;
        const fx = mouth.x + k * 4.2 * s;
        px(ctx, fx - 2 * s, mouth.y - fh, 4.5 * s, fh, Math.abs(k) <= 1 ? '#d8fff0' : Math.abs(k) <= 2 ? '#6effbe' : '#2bc48a');
      }

      // 炉腹两处暖金炭火呼吸光
      for (const hole of [holeL, holeR]) {
        const fg = ctx.createRadialGradient(hole.x, hole.y, 1, hole.x, hole.y, 20 * s);
        const fp = 0.55 + Math.sin(t * 9 + hole.x) * 0.22;
        fg.addColorStop(0, `rgba(255, 224, 122, ${fp})`);
        fg.addColorStop(0.55, `rgba(255, 118, 36, ${fp * 0.6})`);
        fg.addColorStop(1, 'transparent');
        ctx.fillStyle = fg;
        ctx.fillRect(hole.x - 22 * s, hole.y - 22 * s, 44 * s, 44 * s);
      }

      // 剑砧暖焰脉冲
      const ag = ctx.createRadialGradient(anvil.x, anvil.y, 2, anvil.x, anvil.y, 38 * s);
      const ap = 0.48 + Math.sin(t * 6.2) * 0.18;
      ag.addColorStop(0, `rgba(255, 210, 110, ${ap})`);
      ag.addColorStop(0.5, `rgba(92, 255, 190, ${ap * 0.45})`);
      ag.addColorStop(1, 'transparent');
      ctx.fillStyle = ag;
      ctx.fillRect(anvil.x - 40 * s, anvil.y - 40 * s, 80 * s, 80 * s);

      // 飘升丹气与火星粒子
      for (const e of embers) {
        const prog = ((t * e.speed + e.phase) % 1);
        const base = e.side === 0 ? mouth : anvil;
        const x = base.x + e.spread * s + Math.sin(t * 3 + e.phase) * 7 * s;
        const y = base.y - prog * (e.side === 0 ? 95 : 75) * s;
        ctx.globalAlpha = Math.sin(prog * Math.PI) * 0.88;
        const col = e.side === 0 ? (e.size > 2 ? '#9affd4' : '#ffe38c') : (e.size > 2 ? '#ffbe5c' : '#8affd0');
        px(ctx, x, y, e.size * s, e.size * s, col);
      }
      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(frame);
    }
    rafId = requestAnimationFrame(frame);
  }

  // ===== 2. 修炼静室：主角韩立盘膝打坐吐纳 + 悬浮青竹剑 + 聚灵阵纹 =====
  function runCultivate(canvas) {
    const ctx = canvas.getContext('2d');
    const motes = Array.from({ length: 28 }, (_, i) => ({
      ang: (i / 28) * Math.PI * 2,
      r: 32 + (i % 5) * 14,
      speed: 0.7 + (i % 4) * 0.22,
      hOff: Math.random()
    }));

    function frame(ts) {
      const t = ts * 0.001;
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width)), h = Math.max(1, Math.round(rect.height));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, w, h);

      // 蒲团精确中心位置
      const seat = coverPoint(w, h, 0.358, 0.688);
      const s = Math.max(0.75, seat.scale);
      const bob = Math.sin(t * 2.4) * 1.6 * s;

      // 聚灵周天灵环（贴地椭圆脉冲）
      ctx.save();
      ctx.translate(seat.x, seat.y + 4 * s);
      ctx.scale(1, 0.44);
      const ringR = (38 + Math.sin(t * 2.6) * 4) * s;
      ctx.strokeStyle = 'rgba(110, 245, 255, 0.55)';
      ctx.lineWidth = 2 * s;
      ctx.beginPath(); ctx.arc(0, 0, ringR, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 224, 130, 0.48)';
      ctx.lineWidth = 1.5 * s;
      ctx.beginPath(); ctx.arc(0, 0, ringR * 0.72, t * 0.7, t * 0.7 + Math.PI * 1.4); ctx.stroke();
      ctx.restore();

      // 柔和气海灵光
      const aura = ctx.createRadialGradient(seat.x, seat.y - 16 * s, 2, seat.x, seat.y - 16 * s, 52 * s);
      aura.addColorStop(0, 'rgba(116, 252, 232, 0.36)');
      aura.addColorStop(0.55, 'rgba(72, 188, 214, 0.14)');
      aura.addColorStop(1, 'transparent');
      ctx.fillStyle = aura;
      ctx.fillRect(seat.x - 54 * s, seat.y - 70 * s, 108 * s, 108 * s);

      // 身后横悬「青竹蜂云剑」（静室吐纳温和悬浮）
      const swY = seat.y - 36 * s + Math.sin(t * 3.1) * 3.2 * s;
      px(ctx, seat.x - 28 * s, swY, 44 * s, 3 * s, '#54f0aa');
      px(ctx, seat.x - 24 * s, swY + 1 * s, 36 * s, 1.2 * s, '#ebfff6');
      px(ctx, seat.x + 15 * s, swY - 3 * s, 2.5 * s, 9 * s, '#ffd872');
      px(ctx, seat.x + 17.5 * s, swY, 7 * s, 2.5 * s, '#273a3d');

      // 主角韩立盘膝打坐像素绘（居中于蒲团）
      const u = 1.55 * s;
      const cx = seat.x;
      const by = seat.y + 3 * s + bob;

      // 阴影
      ctx.fillStyle = 'rgba(4, 12, 18, 0.55)';
      ctx.beginPath(); ctx.ellipse(cx, seat.y + 4 * s, 17 * u, 6 * u, 0, 0, Math.PI * 2); ctx.fill();

      // 盘膝道袍下摆（深青黑外摆 + 暖金镶边 + 膝盖轮廓）
      px(ctx, cx - 14 * u, by - 7 * u, 28 * u, 7 * u, '#18242e');
      px(ctx, cx - 12 * u, by - 9 * u, 24 * u, 4 * u, '#243742');
      px(ctx, cx - 13 * u, by - 2 * u, 26 * u, 2 * u, '#cfa152');
      // 双膝白袍折纹
      px(ctx, cx - 11 * u, by - 7 * u, 7 * u, 5 * u, '#dfe5db');
      px(ctx, cx + 4 * u, by - 7 * u, 7 * u, 5 * u, '#dfe5db');
      px(ctx, cx - 4 * u, by - 8 * u, 8 * u, 6 * u, '#1d323b');

      // 上身白黑金道袍与广袖
      px(ctx, cx - 9 * u, by - 19 * u, 18 * u, 11 * u, '#e6ebe0');
      px(ctx, cx - 6 * u, by - 19 * u, 12 * u, 11 * u, '#1c2a33');
      // 交领金边 + 红金腰带
      px(ctx, cx - 5 * u, by - 18 * u, 3 * u, 6 * u, '#e5b960');
      px(ctx, cx + 2 * u, by - 18 * u, 3 * u, 6 * u, '#e5b960');
      px(ctx, cx - 7 * u, by - 11 * u, 14 * u, 2.5 * u, '#8c2d29');
      px(ctx, cx - 2 * u, by - 11 * u, 4 * u, 3 * u, '#f2c768');

      // 胸前双手合诀 + 吐纳灵珠光点
      px(ctx, cx - 5 * u, by - 14 * u, 10 * u, 3 * u, '#f1c7a6');
      const orbGlow = 0.65 + Math.sin(t * 4.5) * 0.35;
      ctx.fillStyle = `rgba(126, 255, 224, ${orbGlow})`;
      ctx.beginPath(); ctx.arc(cx, by - 13.5 * u, 3.2 * u, 0, Math.PI * 2); ctx.fill();
      px(ctx, cx - 1 * u, by - 14.5 * u, 2 * u, 2 * u, '#ffffff');

      // 头部、闭目静容、黑发与金冠道髻
      px(ctx, cx - 5 * u, by - 27 * u, 10 * u, 8 * u, '#f2cbb0'); // 脸
      px(ctx, cx - 6 * u, by - 29 * u, 12 * u, 4 * u, '#1c1d28'); // 发顶
      px(ctx, cx - 6 * u, by - 27 * u, 2 * u, 8 * u, '#1c1d28'); // 左鬓发
      px(ctx, cx + 4 * u, by - 27 * u, 2 * u, 8 * u, '#1c1d28'); // 右鬓发
      px(ctx, cx - 3 * u, by - 33 * u, 6 * u, 4 * u, '#1c1d28'); // 发髻
      px(ctx, cx - 3.5 * u, by - 31 * u, 7 * u, 2 * u, '#e8bc5c'); // 金冠
      px(ctx, cx - 5 * u, by - 31.5 * u, 10 * u, 1 * u, '#fff0a8'); // 发簪
      // 眉间朱砂 + 闭目凝神线
      px(ctx, cx - 0.5 * u, by - 25.5 * u, 1.2 * u, 1.5 * u, '#d4453b');
      px(ctx, cx - 3.2 * u, by - 23.2 * u, 2.2 * u, 1 * u, '#3b2d2c');
      px(ctx, cx + 1 * u, by - 23.2 * u, 2.2 * u, 1 * u, '#3b2d2c');

      // 聚灵吸收光点（从阵法四周向丹田螺旋汇聚升腾）
      for (const m of motes) {
        const prog = (t * m.speed * 0.45 + m.hOff) % 1;
        const rad = m.r * (1 - prog * 0.65) * s;
        const a = m.ang + t * m.speed;
        const mx = cx + Math.cos(a) * rad;
        const my = seat.y + Math.sin(a) * rad * 0.42 - prog * 56 * s;
        ctx.globalAlpha = Math.sin(prog * Math.PI) * 0.85;
        px(ctx, mx, my, 2.2 * s, 2.2 * s, m.r > 60 ? '#ffe594' : '#7ef8ff');
      }
      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(frame);
    }
    rafId = requestAnimationFrame(frame);
  }

  // ===== 3. 鬼市黑市：神秘斗笠黑市商人（呼吸 + 幽紫魂灯轻晃 + 鬼火光点） =====
  function runMarket(canvas) {
    const ctx = canvas.getContext('2d');
    const wisps = Array.from({ length: 18 }, (_, i) => ({
      x: 0.1 + (i * 0.05) % 0.85,
      y: 0.12 + (i * 0.13) % 0.45,
      phase: i * 0.9
    }));

    function frame(ts) {
      const t = ts * 0.001;
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width)), h = Math.max(1, Math.round(rect.height));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, w, h);

      // 将黑市商人稳妥放在上方清晰可见区域（不被底部黑市货架遮挡）
      const compact = h < 520;
      const mx = w * (compact ? 0.72 : 0.68);
      const my = compact ? Math.min(h * 0.44, 150) : Math.min(h * 0.41, 275);
      const s = compact ? 1.55 : 2.1;
      const bob = Math.sin(t * 2.2) * 1.4 * s;

      // 幽紫雾光背景
      const mg = ctx.createRadialGradient(mx, my - 22 * s, 4, mx, my - 20 * s, 56 * s);
      mg.addColorStop(0, 'rgba(168, 96, 255, 0.34)');
      mg.addColorStop(0.6, 'rgba(92, 34, 138, 0.16)');
      mg.addColorStop(1, 'transparent');
      ctx.fillStyle = mg;
      ctx.fillRect(mx - 60 * s, my - 80 * s, 120 * s, 110 * s);

      // 暗木摊台边缘
      px(ctx, mx - 34 * s, my - 4 * s, 68 * s, 8 * s, '#221526');
      px(ctx, mx - 36 * s, my - 6 * s, 72 * s, 3 * s, '#63416e');
      px(ctx, mx - 32 * s, my - 5 * s, 64 * s, 1.5 * s, '#c49052');

      // 黑市商人本体（暗紫黑大氅 + 宽斗笠 + 幽光双目）
      const cy = my - 4 * s + bob;
      // 宽肩黑紫斗篷
      px(ctx, mx - 16 * s, cy - 22 * s, 32 * s, 22 * s, '#171124');
      px(ctx, mx - 14 * s, cy - 20 * s, 28 * s, 18 * s, '#291b3d');
      px(ctx, mx - 16 * s, cy - 20 * s, 3 * s, 18 * s, '#7d4d9c');
      px(ctx, mx + 13 * s, cy - 20 * s, 3 * s, 18 * s, '#7d4d9c');
      // 胸前金纹与暗红里襟
      px(ctx, mx - 4 * s, cy - 19 * s, 8 * s, 17 * s, '#4a1b30');
      px(ctx, mx - 1.5 * s, cy - 16 * s, 3 * s, 11 * s, '#d4a353');
      // 斗笠阴影下的脸与微亮双目
      px(ctx, mx - 7 * s, cy - 29 * s, 14 * s, 8 * s, '#100c1a');
      const eyeBlink = Math.sin(t * 0.9) > -0.94 ? 1 : 0.15;
      ctx.globalAlpha = eyeBlink;
      px(ctx, mx - 4.5 * s, cy - 25.5 * s, 2.5 * s, 1.8 * s, '#ffd878');
      px(ctx, mx + 2 * s, cy - 25.5 * s, 2.5 * s, 1.8 * s, '#ffd878');
      ctx.globalAlpha = 1;
      // 宽竹编黑斗笠 + 朱红流苏
      px(ctx, mx - 20 * s, cy - 31 * s, 40 * s, 3.5 * s, '#362730');
      px(ctx, mx - 15 * s, cy - 34.5 * s, 30 * s, 4 * s, '#523b45');
      px(ctx, mx - 9 * s, cy - 38 * s, 18 * s, 4 * s, '#6b4d56');
      px(ctx, mx - 4 * s, cy - 40.5 * s, 8 * s, 3 * s, '#c9974d');
      px(ctx, mx - 19 * s, cy - 28 * s, 2.5 * s, 11 * s, '#c93848'); // 红流苏

      // 商人右手提着的幽冥鬼灯（轻晃）
      const sway = Math.sin(t * 2.8) * 2.5 * s;
      const lx = mx - 23 * s + sway;
      const ly = cy - 12 * s;
      px(ctx, mx - 22 * s, cy - 22 * s, 1.5 * s, 10 * s, '#9c7344');
      const lg = ctx.createRadialGradient(lx, ly, 1, lx, ly, 20 * s);
      lg.addColorStop(0, 'rgba(220, 140, 255, 0.72)');
      lg.addColorStop(0.5, 'rgba(148, 66, 214, 0.32)');
      lg.addColorStop(1, 'transparent');
      ctx.fillStyle = lg;
      ctx.fillRect(lx - 22 * s, ly - 22 * s, 44 * s, 44 * s);
      px(ctx, lx - 4 * s, ly - 5 * s, 8 * s, 10 * s, '#4c2266');
      px(ctx, lx - 2.5 * s, ly - 3.5 * s, 5 * s, 7 * s, '#e5b8ff');
      px(ctx, lx - 1 * s, ly - 2 * s, 2 * s, 4 * s, '#ffffff');

      // 飘浮幽火
      for (const wp of wisps) {
        const wx = wp.x * w + Math.sin(t * 1.4 + wp.phase) * 8;
        const wy = wp.y * h + Math.cos(t * 1.7 + wp.phase) * 5;
        ctx.globalAlpha = 0.35 + Math.sin(t * 3 + wp.phase) * 0.25;
        px(ctx, wx, wy, 2.5, 2.5, wp.phase % 2 > 1 ? '#d79eff' : '#ff8c7a');
      }
      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(frame);
    }
    rafId = requestAnimationFrame(frame);
  }

  function mount(root) {
    stop();
    if (!root) return;
    const cv = root.querySelector('canvas[data-scene-fx]');
    if (!cv) return;
    const kind = cv.dataset.sceneFx;
    if (kind === 'brew') runBrew(cv);
    else if (kind === 'cultivate') runCultivate(cv);
    else if (kind === 'market') runMarket(cv);
  }

  global.SceneFx = { mount, stop };
})(window);
