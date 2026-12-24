// 秘境奇遇交互点（遗匣 / 残碑 / 灵泉）与首领/秘宝特写展示（支持多房间独立配置）
(() => {
  const tau = Math.PI * 2;
  function ring(c, r, col, w = 1) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(0, 0, r, 0, tau); c.stroke(); }
  function glow(c, r, col) {
    const g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, col); g.addColorStop(1, 'transparent'); c.fillStyle = g; c.fillRect(-r, -r, 2 * r, 2 * r);
  }
  function path(c, color, ...pts) { c.fillStyle = color; c.beginPath(); for (const [x, y] of pts) c.lineTo(x, y); c.closePath(); c.fill(); }

  function item(c, i, x, y, scale, shard = false) {
    c.save(); c.translate(x, y); c.scale(scale, scale);
    const col = ['#ff8031', '#60ddff', '#e4a1ff'][i];
    glow(c, 96, col + '72'); c.shadowColor = col; c.shadowBlur = 8;
    if (shard) {
      path(c, col, [0, -57], [30, -18], [23, 22], [0, 58], [-23, 26], [-32, -16]);
      path(c, '#fff6df', [0, -57], [-8, 12], [-32, -16]); path(c, '#512771', [30, -18], [23, 22], [0, 58], [-8, 12]);
    } else if (i === 0) {
      c.rotate(-0.5);
      for (let k = 0; k < 8; k++) { c.rotate(tau / 8); path(c, '#e84b17', [0, -35], [15, -52], [13, -67], [28, -50], [26, -34]); path(c, '#ffd174', [1, -38], [18, -55], [19, -44]); }
      ring(c, 40, '#95311b', 12); ring(c, 43, '#ffcf6b', 5); ring(c, 36, '#fff1b3', 2);
      for (let k = 0; k < 4; k++) { c.rotate(tau / 4); path(c, '#fff4b1', [0, -55], [8, -41], [0, -28], [-8, -41]); path(c, '#ff6839', [0, -50], [5, -41], [0, -34], [-5, -41]); }
    } else if (i === 1) {
      c.rotate(0.59); path(c, '#d6ffff', [0, -82], [11, -40], [7, 28], [0, 36], [-7, 28], [-11, -40]); path(c, '#42abf4', [0, -82], [8, -38], [4, 26], [0, 33]); path(c, '#1b558a', [-3, 24], [0, -48], [3, 24]);
      c.fillStyle = '#133568'; c.fillRect(-4, 29, 8, 36); c.fillStyle = '#ffc86a'; for (let j = 0; j < 5; j++) c.fillRect(-5, 38 + j * 6, 10, 2);
      path(c, '#ffda86', [-29, 17], [-8, 24], [0, 17], [8, 24], [29, 17], [18, 31], [0, 36], [-18, 31]); path(c, '#5aefff', [0, 14], [8, 26], [0, 40], [-8, 26]);
    } else {
      c.rotate(0.22); c.fillStyle = '#ffc25b'; c.fillRect(-33, -59, 66, 118); c.fillStyle = '#54175c'; c.fillRect(-29, -55, 58, 110);
      ring(c, 22, '#ffdd92', 2); for (let k = 0; k < 8; k++) { c.rotate(tau / 8); path(c, '#fff7b7', [0, -31], [4, -6], [0, 0], [-4, -6]); }
      c.fillStyle = '#ffda79'; c.font = 'bold 16px KaiTi,serif'; c.textAlign = 'center'; c.fillText('星回', 0, 46);
    }
    c.restore();
  }

  function showcase(e) {
    const c = document.getElementById('relic-art')?.getContext('2d'); if (!c) return;
    const t = e.trip, z = t.zone, col = Duels.palette[z];
    c.clearRect(0, 0, 360, 360); c.save(); c.translate(180, 180);
    for (const r of [113, 130, 144, 149]) ring(c, r, col + '88', 2);
    for (let j = 0; j < 48; j++) { c.rotate(tau / 48); c.fillStyle = '#ffd587'; c.fillRect(-1, 132, 2, j % 6 ? 6 : 20); if (j % 6 === 0) path(c, '#ffe4ab', [0, 155], [4, 162], [0, 169], [-4, 162]); }
    c.restore(); if (e.tab === 'lore') Duels.body(c, z, 180, 312, 267, z === 2); else item(c, z, 180, 180, 1.72, t.repeat);
  }

  function scene(e, t, lore) {
    const z = t.zone, v = Regions.list[z];
    const note = ['血阵命中会为教主疗伤，影仆出现后先清场。', '熔河会持续灼烧。巨鼎落下时，避开中心，站进两环间的空隙。', '冰镜会交叉射击。暴雪将至时，尽快躲进金色风眼。'][z];
    const details = ['五道火羽穿透敌阵，朱雀焚天连续六轮齐射。', '双枪减速，冰爆追敌。需在修炼堂突破筑基后装备。', '祭出即重置四项神通，恢复全部闪避并获得 60 护盾。'][z];
    const text = lore ? v.story : t.repeat ? '重复宝物将折算为灵石，随本次撤离一并入账。' : details;
    const extra = lore ? note : '随行技能卡　' + t.cards.map(i => 'QWER'[i] + (e.data.cards[i] >= 2 ? '（已满，折 30 灵石）' : ' +1')).join('　');
    return `<div class="relic" style="--a:${Duels.palette[z]}"><canvas id="relic-art" width="360" height="360"></canvas><div><small>${v.name}　✦　${lore ? '镇境首领' : t.repeat ? '重获 · 灵材' : z === 2 ? '天品 · 秘符' : '上品 · 法器'}</small><h3>${lore ? v.lord : t.prize}</h3><p>${text}</p><aside>${extra}</aside></div></div>`;
  }

  // 为指定房间生成专属奇遇点（Room 0 遗匣 / Room 1 残碑 / Room 2 灵泉+秘匣 / Room 3 灵泉补给）
  function seedRoom(roomIdx) {
    if (roomIdx === 0) return [{ x: 280, y: 315, type: 0, used: false }];
    if (roomIdx === 1) return [{ x: 785, y: 205, type: 1, used: false }, { x: 255, y: 425, type: 0, used: false }];
    if (roomIdx === 2) return [{ x: 205, y: 318, type: 2, used: false }, { x: 835, y: 318, type: 1, used: false }];
    return [{ x: 520, y: 455, type: 2, used: false }];
  }

  function seed(t) {
    t.secrets = seedRoom(t.roomIdx ?? 0);
  }

  function touch(e) {
    const g = e.g, t = e.trip, p = g.player;
    const list = t.rooms ? t.rooms[t.roomIdx].secrets : t.secrets;
    for (const o of list) {
      if (o.used || Math.hypot(o.x - p.x, o.y - p.y) > 28) continue;
      o.used = true;
      let msg = '';
      if (o.type === 0) {
        const n = 22 + t.zone * 16 + (t.roomIdx || 0) * 10;
        g.stones += n;
        msg = '遗匣 · 灵石 +' + n;
      }
      if (o.type === 1) {
        g.grantSpin('残碑悟道');
        msg = '残碑 · 命盘 +1 · 护盾 +45';
        p.shield = Math.min(240, p.shield + 45);
      }
      if (o.type === 2) {
        p.hp = Math.min(p.maxHp, p.hp + 85);
        t.air = Math.min(e.air, t.air + 24);
        msg = '灵泉 · 气血 +85 · 灵气 +24s';
      }
      g.spawnBurst(o.x, o.y, '#ffe3a1', 20, 110);
      g.showBanner(msg);
    }
  }

  function landmarks(c, e) {
    const t = e.trip, time = e.g.time;
    const list = t.rooms ? t.rooms[t.roomIdx].secrets : t.secrets;
    for (const o of list) {
      c.save(); c.translate(o.x, o.y); if (o.used) c.globalAlpha = 0.36;
      const rect = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
      const col = ['#ffd570', '#b9a5ff', '#78ffdc'][o.type];
      glow(c, 39, col + '60'); c.save(); c.scale(1, 0.5); ring(c, 19, col, 1); c.restore();
      if (!o.type) {
        rect(-13, -12, 26, 15, '#45241c'); rect(-11, -11, 22, 12, '#995021'); rect(-14, o.used ? -21 : -16, 28, 6, '#ffd374'); rect(-12, o.used ? -20 : -15, 24, 4, '#723224');
        for (const a of [-10, 7]) rect(a, -12, 3, 14, '#edb355'); rect(-3, -11, 6, 7, '#fff1ab');
      } else if (o.type === 1) {
        rect(-11, -4, 22, 7, '#19203c'); rect(-8, -29, 16, 26, '#2b3453'); rect(-6, -31, 12, 3, '#747897'); rect(-6, -27, 2, 21, '#676486');
        for (let j = 0; j < 4; j++) { rect(-2, -24 + j * 4, 6 - j, 1, col); rect(j - 2, -24 + j * 4, 1, 4, col); }
      } else {
        c.save(); c.scale(1, 0.5); for (let j = 0; j < 3; j++) ring(c, 5 + (j * 6 + time * 9) % 18, col, 1.3); c.restore();
        for (let j = -2; j <= 2; j++) { c.save(); c.rotate(j * 0.65); path(c, j % 2 ? '#38baa6' : '#abffe3', [0, -15], [-4, -7], [0, 0], [4, -7]); c.restore(); }
      }
      if (!o.used) {
        c.font = 'bold 10px sans-serif'; c.textAlign = 'center'; c.fillStyle = col; c.shadowBlur = 4; c.shadowColor = 'black';
        c.fillText(['遗匣', '残碑', '灵泉'][o.type], 0, -37 + Math.sin(time * 2) * 2);
      }
      c.restore();
    }
  }

  window.Wonders = { item, showcase, scene, seed, seedRoom, touch, landmarks };
})();
