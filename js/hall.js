// 万仙阁全屏舞台与结账动画：交易先入账，演出结束再换客
(() => {
  const $ = s => document.querySelector(s);
  const tiers = ['山间药铺', '灯市宝楼', '云上仙阁'];
  const guests = ['采药散修', '游方剑客', '符堂弟子', '云游长老'];
  const palette = ['#8df4af', '#91daf8', '#ff9e68', '#ffdf87'];
  const portrait = (kind, cls = '') => `<div class="actor ${cls}" data-style="${kind}"><canvas width="40" height="48"></canvas></div>`;

  function actors() {
    for (const el of document.querySelectorAll('.actor')) {
      const c = el.firstChild.getContext('2d'), i = Number(el.dataset.style), s = window.SPRITES.hero;
      c.imageSmoothingEnabled = false;
      const rect = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
      const ink = ['#1d5046', '#203d65', '#7c2d36', '#655376', '#154947'][i], trim = palette[i] || '#f2b862';
      const draw = () => {
        c.clearRect(0, 0, 40, 48);
        c.save(); if (i !== 4) { c.translate(40, 0); c.scale(-1, 1); }
        if (i === 1 || i === 4) { rect(9, 10, 2, 29, '#19202d'); rect(8, 9, 4, 2, trim); rect(9, 5, 2, 4, '#e2ad52'); }
        c.drawImage(s, 8, 9, 23, 36);
        for (let j = 0; j < 20; j++) {
          const w = 4 + Math.floor(j * 0.24); rect(18 - w, 22 + j, w + 1, 1, ink);
          rect(17 - w, 22 + j, 1, 1, trim);
        }
        rect(14, 28, 11, 2, '#361f24'); rect(19, 28, 4, 2, '#efbe68');
        if (i === 0) { for (let j = 0; j < 7; j++) rect(19 - j * 2, 9 + j, 2 + j * 4, 1, j % 2 ? '#a77135' : '#e0aa56'); rect(4, 16, 31, 2, '#503320'); rect(5, 15, 29, 1, '#f5d282'); }
        if (i === 2) { rect(12, 11, 15, 4, ink); rect(9, 13, 20, 2, trim); rect(10, 15, 2, 11, '#fa5d32'); }
        if (i === 3) { rect(14, 10, 11, 4, '#e3dfca'); rect(16, 7, 6, 4, '#fff4d9'); rect(23, 19, 4, 8, '#eee4d3'); rect(25, 23, 2, 8, '#eee4d3'); rect(31, 15, 2, 30, '#a97745'); rect(30, 12, 4, 4, trim); }
        c.restore();
      };
      if (s.complete && s.naturalWidth) draw(); else s.addEventListener('load', draw, { once: true });
    }
  }

  function stage(tier, i = -1, phrase = '', full = true) {
    return `<div class="hall hall${tier} ${full ? 'hall-full' : ''}">${portrait(4, 'clerk')}<div class="counter"></div><div class="shop-sign">万仙阁</div>
      ${i < 0 ? '' : portrait(i, 'buyer') + '<span class="speech">' + phrase + '</span>'}
      <div class="sparks"></div></div>`;
  }

  function mount() {
    actors();
    const dust = $('.sparks');
    if (!dust) return;
    dust.innerHTML = '';
    for (let i = 0; i < 22; i++) {
      const b = document.createElement('i');
      b.style.cssText = `left:${3 + i * 4.4}%;top:${20 + (i * 17) % 68}%;animation-delay:-${i * 0.37}s`;
      dust.append(b);
    }
  }

  function trade(estate, j, amount, exact) {
    const h = $('.hall'); if (!h) return;
    h.classList.add('deal');
    const sp = h.querySelector('.speech');
    if (sp) sp.textContent = j < 0 ? '改日再来。' : exact ? '正合我意，多谢！' : '此物也用得上。';
    if (j >= 0) {
      const item = document.createElement('b'); item.className = 'parcel'; item.style.color = palette[j]; item.textContent = ['丹', '剑', '符', '丹'][j]; h.append(item);
      const gain = document.createElement('strong'); gain.className = 'gain'; gain.textContent = '+' + amount + ' 灵石'; h.append(gain);
      for (let k = 0; k < 7; k++) { const gold = document.createElement('i'); gold.className = 'coin'; gold.style.animationDelay = (0.25 + 0.043 * k) + 's'; h.append(gold); }
    }
  }

  window.Hall = { stage, tiers, guests, mount, trade };
})();
