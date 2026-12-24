// 三境多房间地图与环境渲染：每境 4 间相连秘室（外阵 -> 幽廊 -> 禁室 -> 魔坛），随深入递进变化地形与强度
(() => {
  const { WALK_RECTS, OBSTACLES } = MapUtil;
  const original = WALK_RECTS.slice();
  const props = OBSTACLES.slice();

  const regions = [
    {
      name: '古潭残阵',
      lord: '黑煞教主',
      previewKey: 'preview_pool',
      preview: 'assets/scenes/preview_pool.jpg',
      theme: '#56e8b5',
      rooms: ['外阵 · 浅潭水台', '幽廊 · 沉碑双桥', '禁室 · 聚煞石殿', '魔坛 · 血凝祭台'],
      story: '他曾守护古潭。为救夭亡的弟子，他将一门魂魄炼进血阵，至今还在等一声师父。',
      reward: '朱雀环 · 开启赤焰峡',
      lines: [
        '入了此阵，便是我的药引。',
        '你连护体灵气都快守不住了。',
        '住手！阵破了，他们便再也回不来了。',
        '借你一身精血，续我百年灯火。'
      ]
    },
    {
      name: '赤焰峡',
      lord: '焚炉真人',
      previewKey: 'preview_canyon',
      preview: 'assets/scenes/preview_canyon.jpg',
      theme: '#ff9648',
      rooms: ['峡口 · 断桥火道', '熔廊 · 铁索双崖', '丹窟 · 地火禁室', '炉坛 · 焚天古鼎'],
      story: '地火倒灌那夜，他亲手合上炉门，将同门封在火海里。此后每一声锤响，都是有人在敲门。',
      reward: '乾蓝冰剑 · 开启霜天台',
      lines: [
        '听，炉中又缺一味生魂。',
        '这点火候，你就站不稳了？',
        '师弟……当年我该开门的。',
        '让这炉火，替我烧尽旧债！'
      ]
    },
    {
      name: '霜天台',
      lord: '照雪宫主',
      previewKey: 'preview_frost',
      preview: 'assets/scenes/preview_frost.jpg',
      theme: '#89dcff',
      rooms: ['雪径 · 冰阶前庭', '寒廊 · 霜林双桥', '镜殿 · 玄冰禁室', '雪坛 · 归墟冰台'],
      story: '她以千年修为冻结山巅，想留住故乡最后一天的春色。冰封的城中，已无人记得她的名字。',
      reward: '星回符 · 双份技能卡',
      lines: [
        '雪落无声，送你归寂。',
        '你握剑的手在发抖。',
        '别碎……我只想再看一次春天。',
        '这座城，还容得下你。'
      ]
    }
  ];

  // 4 种截然不同的房间可走矩形拓扑（保证入口南门 [520,505] 与北门 [520,130] 全部畅通）
  const ROOM_LAYOUTS = [
    // Room 0: 宽敞前庭（入口区）
    [[210, 175, 830, 465], [455, 108, 585, 535]],
    // Room 1: 双翼长廊（左右翼室 + 中央石桥）
    [[145, 125, 365, 505], [340, 235, 700, 395], [675, 125, 895, 505], [455, 108, 585, 530]],
    // Room 2: 八角禁室（核心大殿 + 四向探室）
    [[115, 225, 925, 415], [275, 130, 765, 505], [450, 106, 590, 535]],
    // Room 3: 首领祭坛（按三境特征）
    null
  ];

  const BOSS_SHAPES = [
    null, // zone 0 使用原始古潭水台 + 北门连通
    [[154, 114, 363, 515], [331, 216, 710, 418], [677, 114, 886, 515], [455, 108, 585, 535]],
    [[38, 196, 1002, 439], [212, 117, 828, 510], [336, 70, 704, 560]]
  ];

  const mapCache = {};

  function getRects(zone, roomIdx) {
    if (roomIdx === 3) {
      if (zone === 0) return original.map(r => ({ ...r }));
      return BOSS_SHAPES[zone].map(([x1, y1, x2, y2]) => ({ x1, y1, x2, y2 }));
    }
    return ROOM_LAYOUTS[roomIdx].map(([x1, y1, x2, y2]) => ({ x1, y1, x2, y2 }));
  }

  function make(zone, roomIdx) {
    const key = zone + '_' + roomIdx;
    if (mapCache[key]) return mapCache[key];

    const ice = zone === 2, pool = zone === 0;
    const cv = document.createElement('canvas');
    cv.width = 1040;
    cv.height = 620;
    const c = cv.getContext('2d');
    let seed = 169 + zone * 97 + roomIdx * 313;
    const rand = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);

    function rect(x, y, w, h, col) { c.fillStyle = col; c.fillRect(Math.floor(x), Math.floor(y), w, h); }
    function line(points, col, w = 1, fill = false) {
      c.strokeStyle = c.fillStyle = col; c.lineWidth = w; c.beginPath();
      for (const a of points) c.lineTo(...a);
      if (fill) c.fill(); else c.stroke();
    }
    function halo(x, y, r, col) {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, col); g.addColorStop(1, 'transparent');
      rect(x - r, y - r, 2 * r, 2 * r, g);
    }

    const accent = ice ? '#91efff' : pool ? '#66f0c2' : '#ff9648';
    const wall = ice ? '#193455' : pool ? '#142d35' : '#321624';
    const bgBase = ice ? '#102345' : pool ? '#0d2e35' : '#531521';

    rect(0, 0, 1040, 620, bgBase);
    for (let i = 0; i < 75; i++) {
      halo(rand() * 1040, rand() * 620, 30 + rand() * 95, ice ? '#4293c577' : pool ? '#29a89a66' : '#ff4a0acc');
    }
    for (let i = 0; i < 3200; i++) {
      rect(rand() * 1040, rand() * 620, rand() * 22, 1 + rand() * 2, rand() < 0.7 ? wall + '55' : accent + '48');
    }
    for (let i = 0; i < 160; i++) {
      const x = rand() * 1040, y = rand() * 620, r = rand() * 32 + 8;
      line([[x - r, y], [x, y - r * 1.9], [x + r, y]], wall, 1, true);
      line([[x - r, y], [x, y - r * 1.9], [x - r * 0.35, y]], ice ? '#316890' : pool ? '#1c5c5d' : '#8f2922', 1, true);
    }

    for (const { x1: x, y1: y, x2: u, y2: v } of WALK_RECTS) {
      rect(x - 6, y - 6, u - x + 12, v - y + 26, wall);
      rect(x - 3, y - 3, u - x + 6, v - y + 7, accent);
    }

    c.save();
    c.beginPath();
    for (const r of WALK_RECTS) c.rect(r.x1, r.y1, r.x2 - r.x1, r.y2 - r.y1);
    c.clip();
    rect(0, 0, 1040, 620, ice ? '#1a3653' : pool ? '#22383c' : '#281c27');

    // 随房间深度略微变化石砖明暗与符阵复杂度
    const tilePalette = ice
      ? ['#304c68', '#345670', '#395873']
      : pool
        ? ['#2d4548', '#334e4f', '#283f42']
        : ['#41303a', '#493139', '#372b36'];

    for (let y = 0; y < 620; y += 28) {
      for (let x = -30 + (y % 56); x < 1040; x += 53) {
        rect(x, y, 52, 27, tilePalette[Math.floor(rand() * 3)]);
        rect(x + 2, y, 48, 1, '#ffeec826');
        for (let i = 0; i < 16; i++) rect(x + rand() * 50, y + rand() * 26, rand() * 5, 1, '#07172a25');
      }
    }

    // 地面裂隙/青苔/霜痕
    for (let i = 0; i < 80; i++) {
      let x = rand() * 1040, y = rand() * 620;
      for (let j = 0; j < 16; j++) {
        rect(x, y, 3, 1, ice ? '#e5faff46' : pool ? '#66e89b44' : '#ff683646');
        x += 2; y += Math.round(rand() * 4) - 2;
      }
    }

    // 房间中央专属阵纹（越深入阵纹越繁复）
    halo(520, 320, 210 + roomIdx * 20, ice ? '#6fbce84d' : pool ? '#4be3b233' : '#ee673128');
    c.save();
    c.translate(520, 320);
    c.scale(1, 0.74);
    c.globalAlpha = 0.42 + roomIdx * 0.08;
    const spokes = 6 + roomIdx * 2;
    for (let i = 0; i < spokes; i++) {
      c.rotate((Math.PI * 2) / spokes);
      line([[0, -40], [14, -72], [0, -102], [-14, -72], [0, -40]], accent);
      line([[0, -52], [0, -92]], accent);
      rect(-2, -110, 4, 4, accent);
    }
    for (const r of [38, 46, 88 + roomIdx * 8, 112]) {
      c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.strokeStyle = accent; c.stroke();
    }
    c.restore();
    c.restore();

    function landmark(x, y) {
      halo(x, y - 15, 44, ice ? '#7dfbff7f' : pool ? '#ffba5278' : '#ff721582');
      if (ice) {
        for (let k = -1; k <= 1; k++) {
          const a = x + k * 13, h = k ? 30 : 54;
          line([[a - 8, y], [a - 7, y - h * 0.72], [a + k * 8, y - h], [a + 8, y - h * 0.64], [a + 7, y]], '#4cb5dc', 1, true);
          line([[a, y], [a + k * 8, y - h], [a + 8, y - h * 0.64]], '#c0f7ff', 1, true);
          rect(a - 6, y - 18, 2, 16, '#8beeff');
        }
      } else if (pool) {
        // 古潭石灯笼
        rect(x - 7, y - 6, 14, 6, '#395254');
        rect(x - 4, y - 22, 8, 16, '#4c696b');
        rect(x - 8, y - 34, 16, 12, '#2d4245');
        rect(x - 5, y - 32, 10, 8, '#ffba59');
        rect(x - 3, y - 30, 6, 5, '#fff3b8');
        rect(x - 10, y - 38, 20, 4, '#243638');
      } else {
        for (let j = 0; j < 4; j++) {
          rect(x - 11 + j, y - j * 8, 22 - j * 2, 7, wall);
          rect(x - 9 + j, y - j * 8, 16 - j * 2, 1, '#b16349');
        }
        rect(x - 14, y - 28, 28, 5, '#b28250');
        rect(x - 11, y - 27, 22, 2, '#ffbd58');
        for (let k = -7; k <= 7; k++) {
          rect(x + k, y - 29, 1, -(9 + rand() * 17 - Math.abs(k)), Math.abs(k) > 4 ? '#ff5d19' : '#ffcf60');
        }
      }
    }

    for (const r of WALK_RECTS) {
      for (const x of [r.x1 + 14, r.x2 - 14]) {
        for (const y of [r.y1 + 14, r.y2 - 6]) {
          if (!WALK_RECTS.some(o => o !== r && x > o.x1 && x < o.x2 && y > o.y1 && y < o.y2)) {
            landmark(x, y);
          }
        }
      }
    }

    const stone = (x, y) => WALK_RECTS.some(r => x >= r.x1 && x < r.x2 && y >= r.y1 && y < r.y2);
    for (const r of WALK_RECTS) {
      for (let x = r.x1; x < r.x2; x += 3) {
        for (const edge of [-1, 1]) {
          const y = edge < 0 ? r.y1 : r.y2 - 1;
          if (stone(x, y + edge * 2)) continue;
          const h = rand() * 5 + 2;
          rect(x, y - (edge > 0 ? h : 0), 3, h, ice ? '#78aac3' : pool ? '#3e856d' : '#773a29');
          rect(x, y - (edge > 0 ? 2 : 0), 3, 3, ice ? '#e0f9ff' : pool ? '#7effbe' : '#e88339');
        }
      }
    }

    // 古潭水台外围锦鲤点缀
    if (pool) {
      for (let k = 0; k < 14; k++) {
        const fx = 60 + rand() * 920, fy = 50 + rand() * 520;
        if (stone(fx, fy)) continue;
        rect(fx, fy, 8, 3, k % 2 ? '#ff8b54' : '#ffe8a8');
        rect(fx - 3, fy + 1, 3, 2, '#ff683b');
      }
    }

    const mapObj = {
      drawBase(ctx) { ctx.drawImage(cv, 0, 0); },
      getRenderProps() { return []; },
      center: { x: 520, y: 326 },
      pulseCenter() {},
      update() {},
      drawAtmosphere(ctx, time) {
        for (let k = 0; k < 90; k++) {
          ctx.fillStyle = k % 3 ? '#ffffff66' : accent;
          ctx.fillRect((k * 327 + time * 11) % 1040, ((k * 89 + time * (ice ? 22 : pool ? -16 : -35)) % 620 + 620) % 620, 2, ice ? 2 : 3);
        }
      }
    };

    mapCache[key] = mapObj;
    return mapObj;
  }

  window.Regions = {
    list: regions,
    select(g, z, roomIdx = 3) {
      if (!g.originMap) g.originMap = g.map;
      const rects = getRects(z, roomIdx);
      WALK_RECTS.splice(0, WALK_RECTS.length, ...rects);
      OBSTACLES.splice(0, OBSTACLES.length, ...(z === 0 && roomIdx === 3 ? props : []));
      g.map = (z === 0 && roomIdx === 3) ? g.originMap : make(z, roomIdx);
      const roomLabel = g.estate?.trip ? ' · ' + regions[z].rooms[roomIdx] : '';
      document.getElementById('hud-stage-name').textContent = regions[z].name + roomLabel;
    }
  };
})();
