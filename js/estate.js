// 本地存档 gt.market.v1（兼容旧版进度）：全屏独立休整场景 + 4 间连环秘室探索 + 黑市镇阁未解锁神兵展示
(function () {
  const key = 'gt.market.v1';
  const $ = id => document.getElementById(id);
  const mats = ['凝露草', '玄铁', '妖血', '妖丹'];
  const colors = ['#84ffc0', '#8bd5ff', '#ff8674', '#ffdb73'];
  const goods = [
    ['回春丹', [2, 0, 0, 0], 24],
    ['青锋剑', [0, 2, 0, 0], 36],
    ['赤焰符', [1, 0, 1, 0], 45],
    ['筑基丹', [1, 0, 0, 1], 108]
  ];
  const periods = ['清晨', '午后', '入夜'];
  const ROOM_SHORT = ['外阵', '幽廊', '禁室', '魔坛'];

  // 黑市镇阁封印奇宝（暂不开放解锁，陈列吊胃口，含专属像素剪影、品阶与神通预览）
  const SEALED_WEAPONS = [
    {
      pxId: 3,
      name: '辟邪神雷剑',
      grade: '古宝 · 雷系',
      lockTag: '需结丹境 · 暂未开放',
      priceTag: '封印陈列 · 1280 灵石',
      desc: '金雷竹裹挟紫霄神雷，普攻连锁五道电弧并破除魔煞护体。',
      preview: 'Q 紫霄雷弧 · W 九天引雷 · R 万雷天牢'
    },
    {
      pxId: 4,
      name: '虚天残鼎',
      grade: '通天灵宝',
      lockTag: '虚天殿未启 · 暂不可购',
      priceTag: '黑市镇阁 · 2600 灵石',
      desc: '内蕴乾蓝冰焰与修罗圣火，鼎镇四方压制首领行动。',
      preview: 'Q 乾蓝鼎压 · W 冰火双旋 · R 虚天镇魔'
    },
    {
      pxId: 5,
      name: '血色煞魂剑',
      grade: '魔道奇宝',
      lockTag: '需元婴煞气 · 暂未解锁',
      priceTag: '暗阁密藏 · 3400 灵石',
      desc: '饮尽禁地魔髓锻成，斩出巨幅嗜血剑弧并吞噬敌血回春。',
      preview: 'Q 嗜血狂弧 · W 血海沸腾 · R 万魂噬天'
    },
    {
      pxId: 6,
      name: '玄天斩灵剑',
      grade: '混沌灵宝',
      lockTag: '需化神飞升 · 绝世非卖',
      priceTag: '非卖珍品 · 传世禁封',
      desc: '传闻灵界第一杀伐至宝，一剑可断法则与大阵屏障。',
      preview: 'Q 一剑断界 · W 混沌剑域 · R 斩灵灭道'
    }
  ];

  const sum = a => a.reduce((x, y) => x + y, 0);
  const empty = () => [0, 0, 0, 0];
  const names = a => a.map((n, i) => n ? mats[i] + ' ×' + n : '').filter(Boolean).join('　') || '空';
  const button = (id, label, cls = '', off = false) =>
    `<button data-act="${id}" class="${cls}${off ? ' is-disabled' : ''}" ${off ? 'disabled aria-disabled="true"' : ''}>${label}</button>`;
  const pxIcon = (kind, id, locked = false, w = 32, h = 32) =>
    `<canvas class="px-ico${kind === 'weapon' ? ' px-weapon' : ''}" width="${w}" height="${h}" data-px-kind="${kind}" data-px-id="${id}" data-px-locked="${locked ? '1' : '0'}"></canvas>`;

  class Estate {
    constructor(game) {
      this.g = game;
      this.box = $('estate');
      this.roomTracker = $('room-tracker');
      this.visible = false;
      this.trip = null;
      this.data = {
        arms: [true, false, false],
        seals: [true, false, false, false, false],
        cards: empty(),
        tier: 0,
        realm: 0,
        reach: 0,
        day: 1,
        slot: 0,
        money: 0,
        stock: [2, 0, 0, 0],
        wares: empty(),
        level: [0, 0, 0],
        weapon: 0,
        seal: 0,
        night: null,
        report: null
      };
      try {
        const raw = localStorage.getItem(key);
        if (raw) {
          Object.assign(this.data, JSON.parse(raw));
          $('enter-life').firstElementChild.textContent = '返回洞府';
        }
      } catch {
        this.unsaved = true;
      }
      this.validKit();
      this.preloadAssets();
      $('enter-life').onclick = () => this.home();
      $('pack-btn').onclick = () => this.bag();
      $('return-btn').onclick = () => this.bag();
      this.box.onclick = e => {
        const b = e.target.closest('button[data-act]');
        if (b && !b.disabled) this.act(b.dataset.act);
      };
    }

    preloadAssets() {
      // 6 张新场景与地图预览已内联在 js/sceneData.js（零请求秒出），仅需预热 shops.jpg
      setTimeout(() => {
        const img = new Image(); img.decoding = 'async'; img.src = 'shops.jpg?v=20261224c';
      }, 150);
    }

    save() {
      try {
        localStorage.setItem(key, JSON.stringify(this.data));
        this.unsaved = false;
      } catch {
        this.unsaved = true;
      }
    }

    get cap() { return 10 + 3 * this.data.level[1]; }
    // 适配 4 间连环秘室探索，基础灵气提升至 85s，每阶护体玉 +18s
    get air() { return 85 + 18 * this.data.level[2]; }

    validKit() {
      const d = this.data;
      if (!d.arms[d.weapon] || (d.weapon === 2 && !d.realm)) d.weapon = 0;
      if (!d.seals[d.seal]) d.seal = 0;
    }

    price(i, exact) {
      return Math.floor(goods[i][2] * (1 + 0.2 * this.data.tier) * (exact ? 1.25 : 1));
    }

    // 扩建三档店景卡片（实景像素预览 + 明确可点/暗灰状态）
    ladder() {
      const d = this.data;
      const costs = [0, 120, 420];
      return '<div class="wares three">' + Hall.tiers.map((name, i) => {
        const isCurrent = i === d.tier;
        const isBuilt = i < d.tier;
        const isNext = i === d.tier + 1;
        const canBuy = isNext && d.money >= costs[i];
        const statusTag = isCurrent
          ? '<span class="state-tag state-active">当前店面</span>'
          : isBuilt
            ? '<span class="state-tag state-done">已落成</span>'
            : !isNext
              ? '<span class="state-tag state-locked">需先扩建上一级</span>'
              : canBuy
                ? `<span class="state-tag state-buy">可扩建 · ${costs[i]} 灵石</span>`
                : `<span class="state-tag state-locked">灵石不足 · 需 ${costs[i]}</span>`;
        return button(
          'expand' + i,
          `<div class="view lv${i}"></div><strong>${name}</strong><small>每晚 ${4 + 2 * i} 客 · 售价 +${20 * i}%</small>${statusTag}`,
          'item ' + (isCurrent ? 'chosen' : canBuy ? 'can-act' : ''),
          !canBuy
        );
      }).join('') + '</div>';
    }

    // 黑市现货 + 4 件镇阁封印奇宝（吊胃口，不可解锁，清晰暗色锁印）
    market() {
      const d = this.data;
      const buyable = [
        { name: '朱雀环', price: 180, owned: d.arms[1], effect: '上品火宝 · 五羽穿透 · 六轮焚天', kind: 'weapon', pxId: 1, w: 48, h: 36 },
        { name: '金刚罩符', price: 40, owned: d.seals[1], effect: '护盾 +110 并震散周围魔弹', kind: 'seal', pxId: 1, w: 32, h: 32 },
        { name: '火鸟符', price: 65, owned: d.seals[2], effect: '四周爆发十道穿透火羽', kind: 'seal', pxId: 2, w: 32, h: 32 },
        { name: '回春符', price: 80, owned: d.seals[3], effect: '回血 +100 并缩减全神通冷却', kind: 'seal', pxId: 3, w: 32, h: 32 }
      ];

      const shelf1 = '<div class="shelf-head"><span>黑市现货 · 一次买断永久可用</span><small>星回符仅在霜天台首领掉落</small></div>' +
        '<div class="wares market-grid">' + buyable.map((it, i) => {
          const canBuy = !it.owned && d.money >= it.price;
          const tag = it.owned
            ? '<span class="state-tag state-done">已收入囊中</span>'
            : canBuy
              ? `<span class="state-tag state-buy">点击购买 · ${it.price} 灵石</span>`
              : `<span class="state-tag state-locked">灵石不足 · ${it.price} 灵石</span>`;
          return button(
            'buy' + i,
            `<div class="card-top">${pxIcon(it.kind, it.pxId, false, it.w, it.h)}<div><strong>${it.name}</strong><small>${it.effect}</small></div></div>${tag}`,
            'item ' + (canBuy ? 'can-act' : it.owned ? 'is-owned' : ''),
            !canBuy
          );
        }).join('') + '</div>';

      const shelf2 = '<div class="shelf-head sealed-head"><span>镇阁奇宝 · 暗阁封印陈列（暂未开放解锁）</span><small>高阶法宝仅作鉴赏，后续境界开放获取</small></div>' +
        '<div class="wares market-grid sealed-grid">' + SEALED_WEAPONS.map(w => `
          <div class="sealed-card" aria-disabled="true">
            <div class="sealed-ribbon">${w.grade}</div>
            <div class="card-top">
              ${pxIcon('weapon', w.pxId, true, 48, 36)}
              <div>
                <strong>${w.name}</strong>
                <small class="sealed-price">${w.priceTag}</small>
              </div>
            </div>
            <small class="sealed-desc">${w.desc}</small>
            <small class="sealed-skills">${w.preview}</small>
            <span class="state-tag state-sealed">${w.lockTag}</span>
          </div>`).join('') + '</div>';

      return shelf1 + shelf2;
    }

    // 三境真实像素风景预览（内联 Base64 <img> 零请求秒出）+ 4 间秘室说明 + 未解锁暗色灰化
    routes() {
      const art = window.SCENE_ART || {};
      return '<div class="wares three route-cards">' + Regions.list.map((v, i) => {
        const locked = i > this.data.reach;
        const imgSrc = art[v.previewKey] || v.preview;
        const sub = ['4 间相连古潭秘室 · 递进魔群', '4 间险峡栈桥熔窟 · 地火灼烧', '4 间霜林镜殿冰台 · 极寒减速'][i];
        const tag = locked
          ? `<span class="state-tag state-locked">未解锁 · 需击败${Regions.list[i - 1].lord}并撤离</span>`
          : `<span class="state-tag state-buy">点击整备 · 掉 ${v.reward}</span>`;
        return button(
          'zone' + i,
          `<div class="route-art">
            <img class="route-art-img" src="${imgSrc}" alt="${v.name}">
            <span class="route-badge">${locked ? '封印未启' : '4 室探索'}</span>
            ${locked ? '<div class="route-lock-veil">暂未解锁</div>' : ''}
          </div>
          <strong>${v.name}</strong>
          <small>${sub}</small>
          ${tag}`,
          'item route-item ' + (locked ? 'locked' : 'can-act'),
          locked
        );
      }).join('') + '</div>';
    }

    encounter() {
      this.tab = 'lore';
      this.paint();
    }

    fight() {
      const t = this.trip, g = this.g, z = t.zone;
      t.boss = true;
      if (this.roomTracker) this.roomTracker.hidden = true;
      const b = g.spawnSingleEnemy('boss_demon', 520, 275, [1.25, 1.85, 2.55][z]);
      b.cfg = { ...b.cfg, name: Regions.list[z].lord };
      b.region = z;
      b.bossSkillIdx = 0;
      b.cfg.spriteH = 80;
      b.attackCd = 1.15;
      t.air = Math.max(t.air, 42);
      t.talk = 0; t.said = -1; t.lines = 0;
      g.grantSpin('魔主现身');
      globalThis.SFX.setBossMode(true);
      this.resume();
      g.showBanner(b.cfg.name + ' · 破阵');
    }

    speak(dt) {
      const g = this.g, t = this.trip, b = g.enemies.find(o => o.isBoss && o.alive), box = $('boss-words');
      if (!b) { box.hidden = true; return; }
      const above = b.y < g.cam.y - 25;
      box.style.top = above ? '64%' : '18%';
      t.talk -= dt;
      const ratio = b.hp / b.maxHp;
      const line = ratio < 0.24 ? 2 : (g.player.hp / g.player.maxHp < ratio - 0.1 || g.player.hp < g.player.maxHp * 0.35) ? 1 : t.lines % 2 ? 3 : 0;
      if (t.talk <= 0 || (line === 2 && t.said !== 2)) {
        const r = Regions.list[t.zone];
        t.talk = 4.6; t.said = line; t.lines++;
        box.textContent = r.lord + '　「' + r.lines[line] + '」';
        box.hidden = false;
      } else if (t.talk < 1.6) {
        box.hidden = true;
      }
    }

    loot(e) {
      const t = this.trip, g = this.g, z = t.zone;
      const room = t.rooms ? t.rooms[t.roomIdx] : null;
      const dropList = room ? room.nodes : t.nodes;
      dropList.push({ x: e.x, y: e.y, i: e.isBoss ? 3 : 2 });
      if (!e.isBoss) return;
      const card = Math.floor(Math.random() * 4);
      t.clear = true; t.cards.push(card); if (z === 2) t.cards.push((card + 1) % 4);
      t.prize = [
        this.data.arms[1] ? '朱雀环残片 · 40 灵石' : '朱雀环',
        this.data.arms[2] ? '乾蓝冰晶 · 80 灵石' : '乾蓝冰剑',
        this.data.seals[4] ? '星砂 · 140 灵石' : '星回符'
      ][z];
      t.repeat = !!(z === 2 ? this.data.seals[4] : this.data.arms[z + 1]);
      t.rewardPending = true;
      t.fields = []; t.blast = null; g.enemyProjectiles = [];
      g.enemies.forEach(m => { if (m.servant) m.alive = false; });
      t.slow = 1.4; t.trophy = { x: e.x, y: e.y };
      this.reveal = t.prize + '　·　' + t.cards.map(i => 'QWER'[i]).join('、') + ' 技能卡';
      g.addPopup(e.x, e.y - 38, t.prize, '#ffde7e', true);
      for (let k = 0; k < z; k++) dropList.push({ x: e.x + 18 * (k + 1), y: e.y + 12, i: 3 });
    }

    claim() {
      const t = this.trip, d = this.data;
      if (!t.clear) return '';
      d.reach = Math.max(d.reach, Math.min(2, t.zone + 1));
      const own = t.zone === 2 ? d.seals : d.arms;
      const index = t.zone === 2 ? 4 : t.zone + 1;
      if (own[index]) d.money += [40, 80, 140][t.zone];
      own[index] = true;
      for (const i of t.cards) { if (d.cards[i] < 2) d.cards[i]++; else d.money += 30; }
      return this.reveal + ' · 已入库';
    }

    trialKit() {
      this.trial = true;
      this.g.atGate = false;
      this.g.gate.classList.add('hidden');
      this.g.gameoverOverlay.classList.add('hidden');
      this.tab = 'kit';
      this.paint();
    }

    home(msg = '') {
      this.trial = false;
      this.g.gate.classList.add('hidden');
      this.g.atGate = false;
      this.g.tutorialOpen = false;
      this.g.tutorialOverlay.classList.add('hidden');
      this.tab = this.data.report ? 'report' : this.data.night ? 'night' : 'home';
      this.paint(msg);
    }

    back() {
      if (this.busy || this.tab === 'lore') return;
      if (this.trial) return this.act('gate');
      if (this.trip) { if (!this.g.gameOver) this.resume(); }
      else if (this.tab === 'home') this.act('gate');
      else this.home();
    }

    // 全屏独立场景渲染 + 下方/右侧浮窗交互（彻底取消居中标签页弹窗）
    paint(msg = '') {
      const d = this.data, g = this.g, t = this.tab, n = d.night;
      this.visible = true;
      this.box.hidden = false;
      this.box.inert = false;
      g.pointerDown = false;
      g.resetJoystick();

      const nav = [['home', '万仙阁'], ['brew', '丹房工坊'], ['up', '修炼静室'], ['market', '鬼市黑市'], ['upgrade', '扩建']];
      const titles = {
        home: Hall.tiers[d.tier],
        upgrade: '万仙阁 · 扩建图谱',
        market: '鬼市暗阁 · 黑市',
        routes: '禁地舆图 · 择境启程',
        lore: '北坛封印',
        prize: '灵宝现世',
        brew: '丹炉与剑台工坊',
        up: '静室修炼堂',
        kit: '剑台整备 · 携器出征',
        night: Hall.tiers[d.tier] + ' · 夜市迎客',
        report: '今夜账簿',
        bag: '储物袋',
        dead: '魂归古潭'
      };

      const inv = a => `<div class="ledger">${a.map((v, i) =>
        `<span class="mat-chip" style="--ink:${colors[i]}">${pxIcon('mat', i, false, 24, 24)}<em>${mats[i]}</em><b>${v}</b></span>`
      ).join('')}</div>`;

      const isRestHub = ['home', 'brew', 'up', 'market', 'upgrade'].includes(t);
      const isModalOverlay = ['lore', 'prize', 'bag', 'dead', 'report'].includes(t);

      // 1. 顶部细长悬浮状态与场景直达条（非标签页盒子）
      let topNav = '';
      if (isRestHub) {
        topNav = nav.map(([id, name]) => button(id, name, 'scene-pill ' + (t === id ? 'chosen' : ''))).join('') +
          button('gate', '标题', 'scene-pill');
      } else if (t === 'routes') {
        topNav = button('home', '返回万仙阁', 'scene-pill');
      } else if (t === 'kit') {
        topNav = button(this.trial ? 'gate' : 'routes', '返回上一步', 'scene-pill');
      }

      // 2. 全屏像素场景层（内联图秒出 + 丹炉火焰/主角打坐/黑市商人动态像素层）
      const art = window.SCENE_ART || {};
      let backdrop = '';
      if (t === 'home') {
        backdrop = `<div class="scene-bg scene-hall-bg">${Hall.stage(d.tier, -1, '', true)}</div>`;
      } else if (t === 'night') {
        const i = n.orders[n.index];
        backdrop = `<div class="scene-bg scene-hall-bg">${Hall.stage(d.tier, i, '掌柜，可有' + goods[i][0] + '？', true)}</div>`;
      } else if (t === 'upgrade') {
        backdrop = `<div class="scene-bg scene-hall-bg">${Hall.stage(d.tier, -1, '', true)}<div class="scene-vignette"></div></div>`;
      } else if (t === 'brew') {
        backdrop = `<div class="scene-bg scene-img"><img class="scene-bg-img" src="${art.scene_brew || 'assets/scenes/scene_brew.jpg'}" alt=""><canvas class="scene-fx-canvas" data-scene-fx="brew"></canvas><div class="scene-vignette right-fade"></div></div>`;
      } else if (t === 'up') {
        backdrop = `<div class="scene-bg scene-img"><img class="scene-bg-img" src="${art.scene_cultivate || 'assets/scenes/scene_cultivate.jpg'}" alt=""><canvas class="scene-fx-canvas" data-scene-fx="cultivate"></canvas><div class="scene-vignette right-fade"></div></div>`;
      } else if (t === 'kit') {
        backdrop = `<div class="scene-bg scene-img"><img class="scene-bg-img" src="${art.scene_cultivate || 'assets/scenes/scene_cultivate.jpg'}" alt=""><div class="sparks cyan"></div><div class="scene-vignette bottom-fade"></div></div>`;
      } else if (t === 'market') {
        const mLine = msg && msg.includes('行囊') ? '嘿嘿，好眼力……此宝与道友有缘。' : '鬼市夜开，灵石换宝……镇阁奇宝只待破境有缘人。';
        backdrop = `<div class="scene-bg scene-img"><img class="scene-bg-img" src="${art.scene_market || 'assets/scenes/scene_market.jpg'}" alt=""><canvas class="scene-fx-canvas" data-scene-fx="market"></canvas><div class="market-speech"><span class="ms-name">鬼市掌柜</span>${mLine}</div><div class="scene-vignette bottom-fade"></div></div>`;
      } else {
        backdrop = `<div class="scene-bg scene-moon"><div class="scene-vignette"></div></div>`;
      }

      // 3. 浮窗面板位置（bottom 底部浮窗 / right 右侧浮窗 / center 叙事特写）
      let dockMode = 'dock-bottom';
      if (t === 'brew' || t === 'up') dockMode = 'dock-right';
      if (isModalOverlay) dockMode = 'dock-center';

      let body = '', foot = '', intro = '';
      if (isRestHub) {
        foot = button(d.slot === 2 ? 'open' : 'routes', d.slot === 2 ? '开门迎客' : '择境出行', 'main');
        if (d.slot !== 2) foot = button('rest', '休整半日') + foot;
      }

      if (t === 'home') {
        intro = ['晨雾未散。今日可探秘境两次，入夜后开阁迎客。', '日影西斜。再探一次深处秘室，或休整到夜里开阁。', '坊市灯火已明。先去丹房工坊备货，再开门迎客。'][d.slot];
        body = `<div class="shop-info"><span>今夜 <b>${4 + d.tier * 2}</b> 客 · 售价加成 <b>+${d.tier * 20}%</b> · 待售 <b>${sum(d.wares)}</b> 件</span><small>点击上方场景前往工坊 / 修炼 / 黑市</small></div>${inv(d.stock)}`;
      } else if (t === 'upgrade') {
        intro = '用营业灵石扩建万仙阁，解锁高阶店景、更多客流与全局溢价。';
        body = this.ladder();
      } else if (t === 'market') {
        intro = '现货一次买断永久携带；下方镇阁奇宝目前封印展示，静待后续高阶境界解封。';
        body = this.market();
      } else if (t === 'routes') {
        intro = '每处秘境由 4 间相连秘室组成，越深入妖魔越强、收获越丰。随时可撤离。';
        body = this.routes();
        foot = button('home', '返回万仙阁');
      } else if (t === 'lore') {
        body = Wonders.scene(this, this.trip, true);
        foot = button('resume', '暂不挑战') + button('fight', '破开封印', 'main');
        msg = '开战时灵气至少恢复至 42 秒';
      } else if (t === 'prize') {
        body = Wonders.scene(this, this.trip, false);
        msg = '宝物已入袋，安全撤离后永久保留。';
        foot = button('resume', '继续采集') + button('leave', '携宝撤离', 'main');
      } else if (t === 'brew') {
        intro = '消耗采集灵材炼丹铸剑，成品自动摆上万仙阁货架。';
        body = inv(d.stock) + '<div class="wares brew-grid">' + goods.map(([name, cost], i) => {
          const lack = cost.some((v, k) => v > d.stock[k]);
          const tag = lack
            ? '<span class="state-tag state-locked">原料不足</span>'
            : `<span class="state-tag state-buy">点击炼制 · 售 ${this.price(i, false)} 灵石</span>`;
          return button(
            'craft' + i,
            `<div class="card-top">${pxIcon('good', i, false, 32, 32)}<div><strong>${name} <span class="qty">×${d.wares[i]}</span></strong><small>耗：${names(cost)}</small></div></div>${tag}`,
            'item ' + (lack ? '' : 'can-act'),
            lack
          );
        }).join('') + '</div>';
      } else if (t === 'up') {
        intro = '永久强化在三境多室探索中生效（独立六波试剑保持基准数值）。';
        body = '<div class="wares up-grid">' + ['本命剑', '储物袋', '护体玉'].map((v, i) => {
          const l = d.level[i], cost = 50 + l * 45;
          const maxed = l >= 5, canUp = !maxed && d.money >= cost;
          const tag = maxed
            ? '<span class="state-tag state-done">已达满阶</span>'
            : canUp
              ? `<span class="state-tag state-buy">点击进阶 · ${cost} 灵石</span>`
              : `<span class="state-tag state-locked">灵石不足 · 需 ${cost}</span>`;
          return button(
            'level' + i,
            `<div class="card-top">${pxIcon('up', i, false, 32, 32)}<div><strong>${v} · ${l}阶</strong><small>${['伤害 +' + 12 * l + '%', '容量 ' + this.cap, '灵气 ' + this.air + 's'][i]} → ${['+12%', '+3', '+18s'][i]}</small></div></div>${tag}`,
            'item ' + (canUp ? 'can-act' : maxed ? 'is-owned' : ''),
            !canUp
          );
        }).join('') + '</div>';
        const canAscend = !d.realm && d.money >= 150;
        const ascendTag = d.realm
          ? '<span class="state-tag state-done">已入筑基</span>'
          : canAscend
            ? '<span class="state-tag state-buy">点击突破 · 150 灵石</span>'
            : '<span class="state-tag state-locked">灵石不足 · 需 150</span>';
        body += `<div class="ascend-row">${button('ascend',
          `<div class="card-top">${pxIcon('up', 3, false, 32, 32)}<div><strong>${d.realm ? '筑基初期 · 气血 +80' : '炼气大圆满 → 突破筑基'}</strong><small>解锁装备极品「乾蓝冰剑」并提升气血上限</small></div></div>${ascendTag}`,
          'item ascend-btn ' + (canAscend ? 'can-act' : d.realm ? 'is-owned' : ''),
          !canAscend
        )}</div>`;
        body += `<div class="skill-card-bar">永久技能卡：${d.cards.map((v, i) => `<span><b>${'QWER'[i]}</b> +${v}</span>`).join('')} <small>（每项至多 +2，溢出折 30 灵石）</small></div>`;
      } else if (t === 'kit') {
        const a = g.armory();
        intro = '择一主战法器与随行灵符出战（暗色为未解锁/未达境界，黑市另有 4 件镇阁神兵封印陈列）。';
        body = '<div class="wares three kit-weapons">' + a.map((w, i) => {
          const locked = !d.arms[i] || (i === 2 && !d.realm);
          const chosen = !locked && i === d.weapon;
          const lockReason = i === 1 ? '古潭首领掉落 或 黑市 180 灵石' : d.arms[i] ? '已得剑胚 · 需先去修炼堂突破筑基' : '赤焰峡首领掉落 · 需筑基';
          return button(
            locked ? 'locked' : 'weapon' + i,
            `<div class="card-top">${pxIcon('weapon', i, locked, 48, 36)}<div><strong style="color:${locked ? '#738291' : w.color}">${locked ? (d.arms[i] ? w.name + '（未筑基）' : '？？？未辨法器') : w.name}</strong>${locked ? `<small>${lockReason}</small>` : w.skills.map((v, k) => `<small>${'QWER'[k]} ${v[0]} · ${v[1]}</small>`).join('')}</div></div>
            <span class="state-tag ${locked ? 'state-locked' : chosen ? 'state-active' : 'state-buy'}">${locked ? '不可装备' : chosen ? '当前出战' : '点击换装'}</span>`,
            'item ' + (locked ? 'locked' : chosen ? 'chosen' : 'can-act'),
            locked
          );
        }).join('') + '</div><div class="seals">' + g.seals().map((v, i) => {
          const locked = !d.seals[i];
          const chosen = !locked && d.seal === i;
          return button(
            'seal' + i,
            `${pxIcon('seal', i, locked, 28, 28)}<span><b>${locked ? (i === 4 ? '未获秘符' : '黑市未购') : v.name}</b><small>${locked ? '未解锁' : chosen ? '已携带' : '可选'}</small></span>`,
            'seal-btn ' + (locked ? 'locked' : chosen ? 'chosen' : 'can-act'),
            locked
          );
        }).join('') + '</div><p class="kit-seal-tip">当前灵符：' + g.seals()[d.seal].desc() + '（出发携带 1 张）</p>';
        foot = button(this.trial ? 'gate' : 'routes', '返回') + button('go', this.trial ? '开启六波试剑' : '踏入' + Regions.list[this.zone || 0].name, 'main');
      } else if (t === 'night') {
        const i = n.orders[n.index], guest = Hall.guests[i];
        intro = `第 ${n.index + 1} / ${n.orders.length} 位来客 · ${guest}求购「${goods[i][0]}」　今夜已入账 ${n.income} 灵石`;
        body = '<div class="wares night-grid">' + goods.map(([name], j) => {
          const emptyStock = !d.wares[j];
          const exact = i === j;
          const tag = emptyStock
            ? '<span class="state-tag state-locked">货架无存货</span>'
            : exact
              ? `<span class="state-tag state-buy">应单 +25% · 收 ${this.price(j, true)} 灵石</span>`
              : `<span class="state-tag state-active">推销 · 收 ${this.price(j, false)} 灵石</span>`;
          return button(
            'sell' + j,
            `<div class="card-top">${pxIcon('good', j, false, 32, 32)}<div><strong>${name} <span class="qty">×${d.wares[j]}</span></strong></div></div>${tag}`,
            'item ' + (emptyStock ? '' : exact ? 'chosen can-act' : 'can-act'),
            emptyStock
          );
        }).join('') + '</div>';
        foot = button('pass', '礼貌送客') + button('close', '提前打烊', 'main');
      } else if (t === 'report') {
        const r = d.report;
        intro = '坊市灯火渐息，余货与原料已收入库房，留待明日再续。';
        body = `<div class="wares three"><article>成交<strong>${r.sold} 笔</strong></article><article>应单<strong>${r.exact} 笔</strong></article><article>今夜营收<strong>${r.income} 灵石</strong></article></div>`;
        foot = button('next', '歇息至明晨', 'main');
      } else {
        const a = this.trip.bag;
        body = inv(a) + (this.trip.clear ? '<p class="prize-note">秘宝 · ' + this.reveal + '（撤离保留，阵亡丢失）</p>' : '');
        intro = t === 'dead'
          ? '探索失利。可从储物袋中抢救一件灵材，本次未带回灵石散失。'
          : `已装 ${sum(a)} / ${this.cap}　·　已探索 ${this.trip.rooms.filter(r => r.cleared).length}/4 间秘室　·　可带回 ${g.stones} 灵石`;
        if (t === 'dead') {
          foot = sum(a) ? a.map((v, i) => v ? button('keep' + i, '抢救 ' + mats[i], 'can-act') : '').join('') : button('lost', '返回万仙阁', 'main');
        } else {
          body += '<div class="seals">' + a.map((v, i) => v ? button('discard' + i, '丢弃一份 ' + mats[i]) : '').join('') + '</div>';
          foot = button('resume', '继续探索') + button('leave', '携物撤离', 'main');
        }
      }

      this.box.dataset.tab = t;
      this.box.innerHTML = `
        ${backdrop}
        <div class="scene-top-bar">
          <div class="stb-left">
            <span class="stb-title">${titles[t]}</span>
            <span class="stb-meta">第 ${d.day} 日 ◇ ${periods[d.slot]}</span>
            <span class="stb-money">◆ ${d.money} 灵石</span>
          </div>
          <nav class="stb-nav">${topNav}</nav>
        </div>
        <div class="scene-dock ${dockMode}">
          <p class="dock-intro">${intro}</p>
          <div class="dock-scroll">${body}</div>
          <footer class="dock-foot">
            <small role="status">${this.unsaved ? '未能写入本地存档' : msg || '自动存档 · ' + (this.trip ? '撤离后入库' : '本机浏览器')}</small>
            <div class="dock-actions">${foot}</div>
          </footer>
        </div>`;

      Hall.mount();
      if (window.PixelIcons) window.PixelIcons.renderAll(this.box);
      if (window.SceneFx) window.SceneFx.mount(this.box);
      if (t === 'lore' || t === 'prize') {
        Wonders.showcase(this);
        const sheet = $('lord-art');
        if (t === 'lore' && !sheet.complete) {
          sheet.addEventListener('load', () => { if (this.tab === 'lore') Wonders.showcase(this); }, { once: true });
        }
      }
    }

    act(id) {
      if (this.busy) return;
      const d = this.data, j = Number(id.slice(-1));
      let msg = '';
      if (id === 'fight') return this.fight();
      if (id.startsWith('zone')) { this.zone = j; this.tab = 'kit'; this.paint(); return; }
      if (id.startsWith('expand')) { d.money -= [0, 120, 420][j]; d.tier = j; this.save(); return this.home(Hall.tiers[j] + ' 落成！'); }
      if (id === 'ascend') { d.realm = 1; d.money -= 150; this.save(); this.paint('突破筑基成功 · 气血上限 +80'); return; }
      if (id.startsWith('buy')) { d.money -= [180, 40, 65, 80][j]; if (j) d.seals[j] = true; else d.arms[1] = true; this.save(); this.paint('已收入行囊'); return; }
      if (id === 'gate') { if (window.SceneFx) window.SceneFx.stop(); this.visible = false; this.box.hidden = true; this.g.gate.classList.remove('hidden'); this.g.atGate = true; this.g.tutorialOpen = true; globalThis.SFX.setBossMode(false); return; }
      if (id === 'go' && this.trial) { if (window.SceneFx) window.SceneFx.stop(); this.visible = false; this.box.hidden = true; Regions.select(this.g, 0, 3); this.g.closeTutorial(); this.g.resetRun(); return; }
      if (id === 'go') return this.start();
      if (id === 'resume') return this.resume();
      if (id === 'leave') return this.bank(this.trip.bag, this.g.stones);
      if (id === 'lost' || id.startsWith('keep')) { const a = empty(); if (id !== 'lost') a[j] = 1; return this.bank(a, 0); }
      if (id.startsWith('discard')) this.trip.bag[j]--;
      else if (id.startsWith('weapon')) d.weapon = j;
      else if (id.startsWith('seal')) d.seal = j;
      else if (id.startsWith('craft')) {
        goods[j][1].forEach((v, i) => d.stock[i] -= v);
        d.wares[j]++;
        msg = goods[j][0] + ' 已炼成上架';
      } else if (id.startsWith('level')) {
        d.money -= 50 + 45 * d.level[j];
        d.level[j]++;
        msg = '修炼精进！';
      } else if (id === 'rest') {
        d.slot++;
        this.tab = 'home';
      } else if (id === 'open') {
        d.night = { orders: Array.from({ length: 4 + d.tier * 2 }, (_, k) => (d.day - 1 + k) % 4), index: 0, income: 0, sold: 0, exact: 0 };
        this.tab = 'night';
      } else if (id === 'close' || id === 'pass' || id.startsWith('sell')) {
        const n = d.night;
        let pay = 0, match = false;
        if (id.startsWith('sell')) {
          const exact = j === n.orders[n.index], v = this.price(j, exact);
          pay = v; match = exact;
          d.wares[j]--; n.sold++; if (exact) n.exact++; n.income += v; d.money += v;
          msg = goods[j][0] + ' 售出 · +' + v + ' 灵石';
        }
        if (++n.index >= n.orders.length || id === 'close') { d.report = n; d.night = null; this.tab = 'report'; }
        if (id !== 'close') {
          this.save(); this.busy = true; Hall.trade(this, id === 'pass' ? -1 : j, pay, match);
          this.box.querySelectorAll('button').forEach(b => b.disabled = true);
          setTimeout(() => { this.busy = false; this.paint(msg); }, 1350);
          return;
        }
      } else if (id === 'next') {
        d.report = null; d.day++; d.slot = 0; this.tab = 'home';
      } else {
        this.tab = id;
      }
      this.save();
      this.paint(msg);
    }

    // ===== 4 间连环秘室探索系统 =====
    start() {
      const g = this.g;
      this.trip = {
        zone: this.zone || 0,
        roomIdx: 0,
        rooms: [],
        cards: [],
        clear: false,
        slow: 0,
        bag: empty(),
        nodes: [],
        boss: false,
        air: this.air,
        roomFade: 0,
        portalCd: 0.6
      };
      Regions.select(g, this.trip.zone, 0);
      g.closeTutorial();
      g.resetRun();
      this.resume();
      $('btn-restart').hidden = true;
      $('game-root').classList.add('exploring');
      g.hintEl.textContent = '肃清本室妖魔开启北门 · 共 4 间递进秘室，尽头北坛迎战首领';
      g.hintLife = 6;
    }

    buildRoomNodes(roomIdx) {
      const spots = [
        [[300, 320, 0], [410, 260, 0], [640, 265, 1], [740, 360, 1], [520, 420, 0]],
        [[215, 220, 0], [260, 405, 1], [450, 315, 0], [595, 315, 1], [775, 225, 1], [815, 415, 2]],
        [[195, 300, 1], [355, 195, 1], [685, 195, 2], [845, 330, 1], [385, 445, 0], [665, 445, 2]],
        [[365, 330, 1], [675, 330, 2], [455, 235, 1], [585, 235, 2]]
      ][roomIdx];
      return spots.map(([x, y, i]) => {
        const a = MapUtil.clampToWalkable(x + Math.random() * 18 - 9, y + Math.random() * 14 - 7, 8);
        return { ...a, i };
      });
    }

    populate() {
      const t = this.trip;
      t.fields = [];
      t.rooms = [0, 1, 2, 3].map(idx => ({
        idx,
        visited: false,
        cleared: false,
        nodes: [],
        secrets: Wonders.seedRoom(idx)
      }));
      this.enterRoom(0, 'south');
    }

    enterRoom(roomIdx, fromDir) {
      const g = this.g, t = this.trip;
      t.roomIdx = roomIdx;
      const room = t.rooms[roomIdx];
      Regions.select(g, t.zone, roomIdx);

      // 清理残留投射物与旧室敌人
      g.enemies = [];
      g.enemyProjectiles = [];
      g.projectiles = [];
      t.fields = [];
      t.blast = null;

      // 放置主角到对应门扉位置
      const spawnPos = fromDir === 'north' ? { x: 520, y: 168 } : { x: 520, y: 472 };
      const clamped = MapUtil.clampToWalkable(spawnPos.x, spawnPos.y, 12);
      g.player.x = clamped.x;
      g.player.y = clamped.y;
      g.player.target = null;
      g.cam.x = clamped.x;
      g.cam.y = clamped.y - 20;
      t.portalCd = 0.85;
      t.roomFade = 0.34;
      t.declined = false;

      if (!room.visited) {
        room.visited = true;
        room.nodes = this.buildRoomNodes(roomIdx);
        this.spawnRoomEnemies(roomIdx);
      }
      t.nodes = room.nodes;
      t.secrets = room.secrets;

      const rTitle = Regions.list[t.zone].rooms[roomIdx];
      g.showBanner(`第 ${roomIdx + 1}/4 室 · ${rTitle}`);
      this.renderRoomTracker();
    }

    // 随房间深度递进刷新越来越强的妖魔配置（Room 0 -> Room 3 阶梯成长）
    spawnRoomEnemies(roomIdx) {
      const g = this.g, t = this.trip, z = t.zone;
      const baseZoneScale = 1 + z * 0.42;
      const depthHpMul = [1.18, 1.55, 2.02, 2.45][roomIdx];
      const depthDmgMul = [1.10, 1.26, 1.44, 1.58][roomIdx];
      const depthSpdMul = [1.04, 1.10, 1.17, 1.22][roomIdx];
      const totalScale = baseZoneScale * depthHpMul;

      const rosters = [
        // Room 0: 前阵热身（3~4 怪）
        [
          ['shadow_blade', 360, 290],
          ['torch_wraith', 680, 290],
          ['shadow_blade', 520, 220],
          ...(z >= 1 ? [['torch_wraith', 520, 315]] : [])
        ],
        // Room 1: 幽廊强敌（4~5 怪，含石傀）
        [
          ['shadow_blade', 260, 240],
          ['torch_wraith', 780, 250],
          ['stone_sentinel', 520, 295],
          ['shadow_blade', 760, 410],
          ...(z >= 1 ? [['torch_wraith', 270, 390]] : [])
        ],
        // Room 2: 禁室精英群（5~6 怪，双石傀/双法师）
        [
          ['stone_sentinel', 350, 260],
          ['stone_sentinel', 690, 260],
          ['torch_wraith', 220, 330],
          ['torch_wraith', 820, 330],
          ['shadow_blade', 520, 210],
          ...(z >= 1 ? [['shadow_blade', 520, 360]] : [])
        ],
        // Room 3: 北坛镇守精锐（2~3 只高阶护法，清完激活北坛唤魔）
        [
          ['stone_sentinel', 420, 260],
          ['stone_sentinel', 620, 260],
          ['torch_wraith', 520, 210]
        ]
      ][roomIdx];

      for (const [type, x, y] of rosters) {
        const pos = MapUtil.clampToWalkable(x, y, 14);
        const enemy = g.spawnSingleEnemy(type, pos.x, pos.y, totalScale);
        enemy.affinity = z;
        const mage = type === 'torch_wraith', rock = type === 'stone_sentinel';
        const prefix = roomIdx >= 2 ? '精英·' : '';
        const baseName = z === 0
          ? enemy.cfg.name
          : z === 1
            ? (mage ? '执火使' : rock ? '熔岩傀' : '炉卫')
            : (mage ? '寒灯使' : rock ? '霜甲傀' : '雪影');
        enemy.cfg = {
          ...enemy.cfg,
          name: prefix + baseName,
          damage: Math.round(enemy.cfg.damage * (1 + 0.12 * z) * depthDmgMul),
          speed: enemy.cfg.speed * (z === 2 ? 1.12 : 1) * depthSpdMul,
          stones: Math.round(enemy.cfg.stones * (1 + roomIdx * 0.35))
        };
        if (rock) enemy.cfg.slamRadius += z * 6 + roomIdx * 4;
      }
    }

    renderRoomTracker() {
      if (!this.roomTracker || !this.trip) return;
      const t = this.trip;
      this.roomTracker.hidden = !!t.boss;
      if (t.boss) return;
      this.roomTracker.innerHTML = t.rooms.map((r, idx) => {
        const cls = idx === t.roomIdx ? 'rt-now' : r.cleared ? 'rt-done' : r.visited ? 'rt-seen' : 'rt-lock';
        return `<span class="rt-node ${cls}"><i>${idx + 1}</i>${ROOM_SHORT[idx]}</span>`;
      }).join('<span class="rt-sep">›</span>');
    }

    drop(e) { this.loot(e); }

    bag() {
      if (this.trip && !this.trip.rewardPending && !this.g.gameOver && !this.g.weaponPickPause && !this.g.codexOpen && !this.g.tutorialOpen && this.g.player.hp > 0) {
        this.tab = 'bag';
        this.paint();
      }
    }

    resume() {
      if (window.SceneFx) window.SceneFx.stop();
      this.visible = false;
      this.box.hidden = true;
      $('trip-panel').hidden = false;
      if (this.roomTracker && this.trip) this.renderRoomTracker();
    }

    fall() {
      if (this.g.gameOver) return;
      this.g.gameOver = true;
      this.tab = 'dead';
      this.paint();
    }

    bank(a, stones) {
      const d = this.data, g = this.g;
      const prize = g.gameOver ? '' : this.claim();
      $('boss-words').hidden = true;
      if (this.roomTracker) this.roomTracker.hidden = true;
      Regions.select(g, 0, 3);
      d.slot++;
      d.money += stones;
      a.forEach((v, i) => d.stock[i] += v);
      this.trip = null;
      g.gameOver = true;
      g.clearTrip();
      $('trip-panel').hidden = true;
      $('game-root').classList.remove('exploring');
      $('btn-restart').hidden = false;
      globalThis.SFX.setBossMode(false);
      this.save();
      this.home(prize || '带回 ' + names(a) + ' · ' + stones + ' 灵石');
    }

    tick(dt) {
      const t = this.trip, g = this.g, p = g.player;
      if (g.gameOver || p.hp <= 0) return;
      if (t.roomFade > 0) t.roomFade = Math.max(0, t.roomFade - dt);
      if (t.portalCd > 0) t.portalCd = Math.max(0, t.portalCd - dt);
      if (t.rewardPending) { $('boss-words').hidden = true; return; }

      t.air -= dt;
      if (t.boss) { this.speak(dt); Duels.tick(g, dt); }
      Wonders.touch(this);

      if (t.air < 0) {
        t.drain = (t.drain || 0) - dt;
        if (t.drain <= 0) { t.drain = 1; g.damagePlayer(22); }
      }
      if (g.gameOver || p.hp <= 0) return;
      if (t.air < 14) g.guide('air', '灵气将尽，可寻找灵泉或点击撤离', 4);

      const room = t.rooms[t.roomIdx];

      // 房间清怪判定与推进奖励
      if (!room.cleared && !t.boss && g.enemies.length === 0) {
        room.cleared = true;
        t.air = Math.min(this.air, t.air + 14);
        if (t.roomIdx === 1 || t.roomIdx === 2) g.grantSpin('破室悟道');
        globalThis.SFX.wheelResult();
        this.renderRoomTracker();
        if (t.roomIdx < 3) {
          g.showBanner(`本室肃清 · 灵气 +14s · 踏入北门前往【${ROOM_SHORT[t.roomIdx + 1]}】`);
        } else {
          g.showBanner('护法已诛 · 靠近北坛「唤魔」金印迎战首领！');
        }
      }

      // 传送门检测（北门深入下一室 / 南门回退前室）
      if (t.portalCd <= 0 && !t.boss) {
        if (room.cleared && t.roomIdx < 3 && Math.hypot(p.x - 520, p.y - 126) < 30) {
          this.enterRoom(t.roomIdx + 1, 'south');
          return;
        }
        if (t.roomIdx > 0 && Math.hypot(p.x - 520, p.y - 512) < 30) {
          this.enterRoom(t.roomIdx - 1, 'north');
          return;
        }
      }

      // 第 4 室（魔坛）清完护法后触碰北坛金印触发首领战
      if (t.roomIdx === 3 && !t.boss && room.cleared) {
        if (Math.hypot(p.x - 520, p.y - 213) >= 44) t.declined = false;
        g.guide('altar', '北上靠近金印挑战镇境首领，或直接撤离', 5);
        if (!t.declined && Math.hypot(p.x - 520, p.y - 213) < 35) {
          t.declined = true;
          this.encounter();
          return;
        }
      }

      // 拾取当前房间的灵材节点
      room.nodes = room.nodes.filter(o => {
        if (Math.hypot(p.x - o.x, p.y - o.y) > 29) return true;
        if (sum(t.bag) >= this.cap) { g.guide('full', '储物袋已满，可整理或撤离'); return true; }
        t.bag[o.i]++;
        g.addPopup(o.x, o.y - 18, mats[o.i] + ' +1', colors[o.i], true);
        g.spawnBurst(o.x, o.y, colors[o.i], 9, 52);
        return false;
      });
      t.nodes = room.nodes;
    }

    hud() {
      const t = this.trip, g = this.g;
      const room = t.rooms[t.roomIdx];
      g.hudWave.textContent = `${t.roomIdx + 1}/4 ${ROOM_SHORT[t.roomIdx]} · 灵气`;
      g.hudTimer.textContent = Math.max(0, Math.ceil(t.air)) + 's';
      g.hudTimer.style.color = t.air < 14 ? '#ff886e' : '';
      g.hudObjective.textContent = g.enemies.length
        ? '余敌 ' + g.enemies.length
        : t.clear
          ? '已破阵'
          : t.roomIdx < 3
            ? '北门已开 → ' + ROOM_SHORT[t.roomIdx + 1]
            : '北坛可唤魔';
      $('pack-btn').textContent = '储物袋 ' + sum(t.bag) + '/' + this.cap;
      if (this.roomTracker && this.roomTracker.hidden && !this.visible) this.renderRoomTracker();
      if (room && this.roomTracker) {
        const cur = this.roomTracker.querySelector('.rt-now');
        if (!cur) this.renderRoomTracker();
      }
    }

    points() {
      const t = this.trip;
      const room = t.rooms[t.roomIdx];
      return t.roomIdx === 3 && !t.boss && room.cleared ? [...room.nodes, { x: 520, y: 213, i: 4 }] : room.nodes;
    }

    mini() {
      const c = this.g.miniCtx, t = this.trip, room = t.rooms[t.roomIdx];
      for (const o of this.points()) {
        c.fillStyle = colors[o.i] || '#ffe078';
        c.fillRect(o.x / 10 - 1, o.y / 620 * 64 - 1, 2, 2);
      }
      if (t.roomIdx < 3) {
        c.fillStyle = room.cleared ? '#7cffbe' : '#ff6868';
        c.fillRect(52 - 3, 12, 6, 3);
      }
      if (t.roomIdx > 0 && !t.boss) {
        c.fillStyle = '#7cdfff';
        c.fillRect(52 - 3, 52, 6, 3);
      }
    }

    drawPortal(c, x, y, open, label, col, time) {
      c.save();
      c.translate(x, y);
      const pulse = 0.75 + Math.sin(time * 4.5) * 0.25;
      // 底座阵环
      c.save();
      c.scale(1, 0.52);
      c.beginPath();
      c.arc(0, 0, open ? 26 : 20, 0, Math.PI * 2);
      c.fillStyle = open ? col + '33' : '#2b121888';
      c.fill();
      c.lineWidth = open ? 2.5 : 1.5;
      c.strokeStyle = open ? col : '#8c3b46';
      c.stroke();
      c.restore();

      // 像素石门柱
      c.fillStyle = '#253542';
      c.fillRect(-26, -34, 7, 34);
      c.fillRect(19, -34, 7, 34);
      c.fillStyle = open ? col : '#6e343c';
      c.fillRect(-28, -38, 56, 6);
      if (open) {
        // 旋转光幕
        c.fillStyle = col + '44';
        c.fillRect(-18, -31, 36, 28);
        c.fillStyle = '#ffffffcc';
        c.fillRect(-2, -28 + Math.sin(time * 6) * 4, 4, 18);
      } else {
        // 封印交叉锁条
        c.strokeStyle = '#ff6b6b88';
        c.lineWidth = 2;
        c.beginPath(); c.moveTo(-16, -28); c.lineTo(16, -4); c.moveTo(16, -28); c.lineTo(-16, -4); c.stroke();
      }
      c.globalAlpha = open ? pulse : 0.75;
      c.font = 'bold 11px sans-serif';
      c.textAlign = 'center';
      c.fillStyle = open ? '#fff6c7' : '#d19ca4';
      c.shadowBlur = 4; c.shadowColor = '#000';
      c.fillText(label, 0, -44 + (open ? Math.sin(time * 4) * 2.5 : 0));
      c.restore();
    }

    draw(c) {
      const t = this.trip, room = t.rooms[t.roomIdx], time = this.g.time;
      Wonders.landmarks(c, this);

      // 绘制房间连通传送门
      if (t.roomIdx < 3) {
        const nextCol = t.roomIdx === 2 ? '#ff8566' : '#6effbe';
        const label = room.cleared ? `▲ 前往 ${ROOM_SHORT[t.roomIdx + 1]}` : `封印（余敌 ${this.g.enemies.length}）`;
        this.drawPortal(c, 520, 126, room.cleared, label, nextCol, time);
      }
      if (t.roomIdx > 0 && !t.boss) {
        this.drawPortal(c, 520, 514, true, `▼ 返回 ${ROOM_SHORT[t.roomIdx - 1]}`, '#7cdfff', time);
      }

      if (t.slow > 0) {
        const { x, y } = t.trophy;
        c.save(); c.translate(x, y);
        c.fillStyle = '#ffdf8245'; c.fillRect(-12, -200, 24, 200);
        c.fillStyle = '#fff1a6'; c.fillRect(-2, -190, 4, 190);
        Wonders.item(c, t.zone, 0, -24 - (1.4 - t.slow) * 29, 0.43, t.repeat);
        c.restore();
      }

      for (const { x, y, i } of this.points()) {
        c.save(); c.translate(x, y);
        const col = colors[i] || '#ffda76';
        c.shadowColor = col; c.shadowBlur = 7;
        c.beginPath(); c.ellipse(0, 1, i === 4 ? 26 : 10, i === 4 ? 15 : 5, 0, 0, Math.PI * 2);
        c.strokeStyle = col; c.lineWidth = 1; c.stroke();
        c.translate(0, -8 + Math.sin(time * 3 + x) * 2);
        c.fillStyle = col;
        if (i === 0) {
          for (let k = -1; k < 2; k++) { c.save(); c.rotate(k * 0.83); c.fillRect(-2, -8, 4, 9); c.restore(); }
          c.fillRect(-1, 0, 2, 7);
        } else if (i === 4) {
          c.font = 'bold 14px KaiTi,serif'; c.textAlign = 'center'; c.fillText('唤魔', 0, 2);
        } else {
          c.rotate(Math.PI / 4); c.fillRect(-5, -5, 10, 10); c.fillStyle = '#fff'; c.fillRect(-4, -4, 5, 2);
        }
        c.restore();
      }

      // 切换房间时的平滑黑玉转场幕
      if (t.roomFade > 0) {
        c.save();
        c.fillStyle = `rgba(4, 14, 22, ${Math.min(0.85, (t.roomFade / 0.34) * 0.85)})`;
        c.fillRect(0, 0, 1040, 620);
        c.restore();
      }
    }
  }

  window.Estate = Estate;
})();
