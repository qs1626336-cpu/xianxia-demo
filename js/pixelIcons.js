// 像素风格图标绘笔：为材料、丹药法器、符箓、修炼器物与全部兵器（含黑市封印剪影）提供统一像素美术
(function (global) {
  'use strict';

  function px(c, x, y, w, h, col) {
    c.fillStyle = col;
    c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function drawMaterial(c, id) {
    // 32x32
    if (id === 0) { // 凝露草
      px(c, 15, 16, 2, 11, '#267855');
      px(c, 10, 14, 5, 3, '#4ad695'); px(c, 8, 12, 4, 3, '#7effc0');
      px(c, 17, 13, 5, 3, '#4ad695'); px(c, 20, 11, 4, 3, '#7effc0');
      px(c, 13, 9, 6, 6, '#5be8a6'); px(c, 14, 6, 4, 5, '#b8ffe0');
      px(c, 15, 5, 2, 2, '#ffffff');
      px(c, 11, 25, 10, 3, '#1a4236');
    } else if (id === 1) { // 玄铁
      px(c, 8, 13, 16, 12, '#3a546d');
      px(c, 10, 9, 12, 6, '#5f87ab');
      px(c, 12, 7, 8, 4, '#92c7eb');
      px(c, 11, 12, 5, 4, '#cbeeff');
      px(c, 17, 16, 6, 7, '#243547');
      px(c, 7, 23, 18, 3, '#172330');
    } else if (id === 2) { // 妖血
      px(c, 13, 5, 6, 4, '#7d4d3a');
      px(c, 12, 9, 8, 3, '#d7b57c');
      px(c, 9, 12, 14, 14, '#591624');
      px(c, 10, 14, 12, 10, '#c72c41');
      px(c, 11, 15, 5, 6, '#ff6a7a');
      px(c, 12, 15, 2, 3, '#ffd4db');
      px(c, 10, 26, 12, 2, '#300b14');
    } else { // 妖丹
      px(c, 9, 9, 14, 14, '#a66316');
      px(c, 11, 7, 10, 18, '#e39a29');
      px(c, 7, 11, 18, 10, '#e39a29');
      px(c, 10, 10, 12, 12, '#ffcf54');
      px(c, 11, 10, 5, 5, '#fff6c2');
      px(c, 12, 11, 2, 2, '#ffffff');
      px(c, 16, 16, 5, 5, '#c46c19');
    }
  }

  function drawGood(c, id) {
    if (id === 0) { // 回春丹
      px(c, 10, 7, 12, 3, '#cfa35a');
      px(c, 8, 10, 16, 15, '#1d544a');
      px(c, 9, 11, 14, 13, '#33a384');
      px(c, 11, 13, 10, 9, '#7effc8');
      px(c, 12, 13, 4, 4, '#e6fff4');
      px(c, 9, 25, 14, 2, '#12312d');
    } else if (id === 1) { // 青锋剑
      for (let i = 0; i < 14; i++) {
        px(c, 9 + i, 21 - i, 3, 2, '#6de2ff');
        px(c, 10 + i, 21 - i, 1, 1, '#e8fbff');
      }
      px(c, 7, 19, 7, 2, '#e2b658');
      px(c, 9, 17, 2, 7, '#e2b658');
      px(c, 5, 23, 4, 3, '#543528');
      px(c, 22, 6, 4, 4, '#b8f4ff');
    } else if (id === 2) { // 赤焰符
      px(c, 10, 5, 12, 22, '#e6b84c');
      px(c, 11, 6, 10, 20, '#ffda78');
      px(c, 13, 9, 6, 2, '#c8291e');
      px(c, 15, 11, 2, 11, '#c8291e');
      px(c, 12, 14, 8, 2, '#e33b24');
      px(c, 13, 19, 6, 2, '#c8291e');
      px(c, 21, 7, 3, 5, '#ff7330');
    } else { // 筑基丹
      px(c, 7, 11, 18, 10, '#6a2f82');
      px(c, 11, 7, 10, 18, '#6a2f82');
      px(c, 9, 9, 14, 14, '#c77dff');
      px(c, 11, 11, 10, 10, '#ffdc73');
      px(c, 12, 11, 4, 4, '#ffffff');
      px(c, 5, 8, 2, 2, '#ffe899');
      px(c, 25, 22, 2, 2, '#c599ff');
    }
  }

  function drawUpgrade(c, id) {
    if (id === 0) { // 本命剑
      for (let i = 0; i < 16; i++) {
        px(c, 8 + i, 23 - i, 3, 2, '#5df0ae');
        px(c, 9 + i, 23 - i, 1, 1, '#e8fff5');
      }
      px(c, 6, 20, 8, 2, '#ffd66b');
      px(c, 9, 18, 2, 7, '#ffd66b');
      px(c, 5, 24, 3, 3, '#2d4745');
    } else if (id === 1) { // 储物袋
      px(c, 12, 6, 8, 4, '#cfa154');
      px(c, 11, 10, 10, 2, '#f7d57c');
      px(c, 7, 12, 18, 14, '#5e3824');
      px(c, 8, 13, 16, 12, '#8c5334');
      px(c, 10, 15, 5, 4, '#b8764a');
      px(c, 14, 17, 4, 4, '#ffda78');
    } else if (id === 2) { // 护体玉
      px(c, 10, 6, 12, 20, '#1e6e68');
      px(c, 8, 9, 16, 14, '#3cc4b2');
      px(c, 11, 8, 10, 16, '#7effe8');
      px(c, 14, 12, 4, 8, '#174247');
      px(c, 12, 9, 3, 4, '#e6fffb');
    } else { // 筑基境界
      px(c, 6, 23, 20, 4, '#274f5e');
      px(c, 9, 19, 14, 4, '#3e8999');
      px(c, 12, 11, 8, 8, '#73f2ff');
      px(c, 14, 7, 4, 6, '#fff2b3');
      px(c, 8, 12, 2, 5, '#ffd770');
      px(c, 22, 12, 2, 5, '#ffd770');
    }
  }

  function drawTalisman(c, id, locked) {
    c.save();
    if (locked) c.filter = 'grayscale(1) brightness(0.42)';
    const bg = ['#ffcf58', '#6fe0ff', '#ff7b47', '#6bf0a8', '#d19eff'][id] || '#ffcf58';
    const ink = ['#a31f1a', '#16456b', '#7d1515', '#135737', '#4b1669'][id] || '#a31f1a';
    px(c, 8, 4, 16, 24, '#7d4d18');
    px(c, 9, 5, 14, 22, bg);
    px(c, 10, 6, 12, 2, '#fff5d1');
    // 像素符纹
    px(c, 12, 10, 8, 2, ink);
    px(c, 15, 10, 2, 13, ink);
    px(c, 11, 15, 10, 2, ink);
    px(c, 13, 20, 6, 2, ink);
    if (id === 4) { // 星回符星芒
      px(c, 15, 13, 2, 6, '#ffffff');
      px(c, 13, 15, 6, 2, '#ffffff');
    }
    c.restore();
    if (locked) drawLockStamp(c, 32, 32);
  }

  function drawLockStamp(c, w, h) {
    const cx = Math.floor(w / 2), cy = Math.floor(h / 2) + 2;
    px(c, cx - 5, cy - 2, 10, 8, '#1a202b');
    px(c, cx - 4, cy - 1, 8, 6, '#8b99ab');
    px(c, cx - 3, cy - 6, 6, 4, '#8b99ab');
    px(c, cx - 2, cy - 5, 4, 3, '#10151f');
    px(c, cx - 1, cy + 1, 2, 3, '#10151f');
  }

  // 48x36 精细像素兵器（0-2 现行可解锁，3-6 黑市镇阁未解锁吊胃口神兵）
  function drawWeapon(c, id, locked) {
    const w = c.canvas.width, h = c.canvas.height;
    c.clearRect(0, 0, w, h);

    const drawSwordDiag = (main, core, guard, hilt, ox, oy, len, thick) => {
      for (let i = 0; i < len; i++) {
        px(c, ox + i, oy - Math.round(i * 0.72), thick, thick, main);
        if (!locked && thick >= 3) px(c, ox + i + 1, oy - Math.round(i * 0.72), 1, 1, core);
      }
      px(c, ox - 2, oy - 3, 6, 2, guard);
      px(c, ox + 1, oy - 5, 2, 6, guard);
      px(c, ox - 5, oy + 1, 5, 3, hilt);
    };

    const mCol = (col) => locked ? '#1a222e' : col;
    const cCol = (col) => locked ? '#2b374a' : col;
    const gCol = (col) => locked ? '#3c4a5e' : col;

    // 柔和背景灵晕（锁定态给极淡幽光勾勒剪影）
    const aura = ['#54f0aa', '#ff7b3b', '#69dcff', '#a97dff', '#59e8ff', '#ff476e', '#ffd466'][id] || '#89ffcb';
    const grad = c.createRadialGradient(w * 0.5, h * 0.5, 2, w * 0.5, h * 0.5, 22);
    grad.addColorStop(0, locked ? aura + '26' : aura + '55');
    grad.addColorStop(1, 'transparent');
    c.fillStyle = grad;
    c.fillRect(0, 0, w, h);

    if (id === 0) { // 青竹剑匣（三柄青竹飞剑）
      drawSwordDiag(mCol('#38c987'), cCol('#d6fff0'), gCol('#e8bd5d'), '#2b3d3a', 10, 26, 18, 2);
      drawSwordDiag(mCol('#6effb8'), cCol('#ffffff'), gCol('#ffe17d'), '#2b3d3a', 15, 28, 21, 3);
      drawSwordDiag(mCol('#38c987'), cCol('#d6fff0'), gCol('#e8bd5d'), '#2b3d3a', 22, 29, 17, 2);
    } else if (id === 1) { // 朱雀环（烈焰火环）
      c.save();
      c.translate(24, 18);
      c.strokeStyle = mCol('#d44419'); c.lineWidth = 5;
      c.beginPath(); c.arc(0, 0, 11, 0, Math.PI * 2); c.stroke();
      c.strokeStyle = cCol('#ffcf6b'); c.lineWidth = 2;
      c.beginPath(); c.arc(0, 0, 11, 0, Math.PI * 2); c.stroke();
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        px(c, Math.cos(a) * 14 - 2, Math.sin(a) * 14 - 2, 4, 4, k % 2 ? gCol('#ff7b30') : cCol('#ffe88c'));
      }
      c.restore();
    } else if (id === 2) { // 乾蓝冰剑（寒晶重剑）
      drawSwordDiag(mCol('#3fa9f5'), cCol('#e0ffff'), gCol('#ffd875'), '#1c3b66', 11, 29, 25, 4);
      px(c, 19, 11, 3, 3, cCol('#a8f4ff'));
      px(c, 32, 20, 3, 3, cCol('#a8f4ff'));
      px(c, 34, 8, 4, 4, cCol('#ffffff'));
    } else if (id === 3) { // 辟邪神雷剑（紫霄金雷重剑）
      drawSwordDiag(mCol('#8e5eff'), cCol('#f0d9ff'), gCol('#73f2ff'), '#261a45', 11, 29, 25, 4);
      // 锯齿雷弧剪影
      px(c, 16, 8, 5, 2, locked ? '#5e4c85' : '#b794ff');
      px(c, 19, 10, 4, 2, locked ? '#5e4c85' : '#8ef5ff');
      px(c, 28, 18, 6, 2, locked ? '#5e4c85' : '#b794ff');
      px(c, 32, 20, 4, 2, locked ? '#5e4c85' : '#8ef5ff');
    } else if (id === 4) { // 虚天残鼎（三足通天古鼎）
      px(c, 14, 11, 20, 4, gCol('#5ce0ff'));
      px(c, 16, 15, 16, 12, mCol('#255c78'));
      px(c, 18, 17, 12, 8, cCol('#4bb8db'));
      px(c, 11, 9, 4, 6, gCol('#8cf2ff'));
      px(c, 33, 9, 4, 6, gCol('#8cf2ff'));
      px(c, 16, 27, 4, 6, mCol('#1a3d52'));
      px(c, 22, 27, 4, 6, mCol('#1a3d52'));
      px(c, 28, 27, 4, 6, mCol('#1a3d52'));
      px(c, 22, 6, 4, 5, locked ? '#4a6b7d' : '#ffcf66');
    } else if (id === 5) { // 血色煞魂剑（锯齿魔剑）
      drawSwordDiag(mCol('#b81d46'), cCol('#ff7aa2'), gCol('#ff476e'), '#260b16', 10, 29, 26, 4);
      px(c, 21, 13, 4, 4, locked ? '#6e283b' : '#ff3366');
      px(c, 28, 9, 4, 4, locked ? '#6e283b' : '#ff85a8');
      px(c, 13, 18, 3, 3, locked ? '#6e283b' : '#ff3366');
    } else { // 玄天斩灵剑（混沌灵宝双翼巨剑）
      drawSwordDiag(mCol('#e8b848'), cCol('#fff7c7'), gCol('#7affd6'), '#3b2412', 10, 30, 27, 4);
      px(c, 14, 10, 8, 2, locked ? '#695c38' : '#7affd6');
      px(c, 26, 24, 8, 2, locked ? '#695c38' : '#7affd6');
      px(c, 34, 6, 5, 5, locked ? '#78683d' : '#fff7c7');
    }

    if (locked) {
      // 暗金封印斜纹 + 锁印
      c.strokeStyle = 'rgba(196, 152, 86, 0.35)';
      c.lineWidth = 1;
      c.beginPath(); c.moveTo(6, 30); c.lineTo(42, 6); c.stroke();
      drawLockStamp(c, w, h);
    }
  }

  function draw(canvas, kind, id, locked) {
    if (!canvas) return;
    const c = canvas.getContext('2d');
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, canvas.width, canvas.height);
    if (kind === 'mat') drawMaterial(c, id);
    else if (kind === 'good') drawGood(c, id);
    else if (kind === 'up') drawUpgrade(c, id);
    else if (kind === 'seal') drawTalisman(c, id, locked);
    else if (kind === 'weapon') drawWeapon(c, id, locked);
  }

  function renderAll(root) {
    if (!root) return;
    root.querySelectorAll('canvas[data-px-kind]').forEach(cv => {
      draw(cv, cv.dataset.pxKind, Number(cv.dataset.pxId), cv.dataset.pxLocked === '1');
    });
  }

  global.PixelIcons = { draw, renderAll };
})(window);
