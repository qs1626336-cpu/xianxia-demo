// 古刹试剑 - 像素版《梦之形》修仙动作战斗 + 命盘普攻进化 + 临时武器化形引擎（Step 4）
(function (global) {
  'use strict';

  const { WORLD_W, WORLD_H, WALK_RECTS, isWalkable, clampToWalkable } = global.MapUtil;

  const SKILL_DEFS = [
    { id: 'sword_wave', key: 'Q', name: '青竹蜂云', cd: 2.2, color: '#6effb8' },
    { id: 'thunder_bagua', key: 'W', name: '辟邪神雷', cd: 6.0, color: '#b59aff' },
    { id: 'dodge_blink', key: 'E', name: '罗烟步', cd: 4.2, isDodge: true, baseCharges: 2, color: '#6eefff' },
    { id: 'ten_thousand_swords', key: 'R', name: '大庚剑阵', cd: 12.0, color: '#ffd96e' }
  ];

  const ENEMY_TYPES = {
    shadow_blade: {
      name: '魔道散修', sprite: 'shadow_blade', hp: 175, speed: 82, radius: 12, spriteH: 34,
      attackRange: 66, windup: 0.50, attackCd: 1.38, damage: 34, stones: 5
    },
    torch_wraith: {
      name: '炼尸宗邪修', sprite: 'torch_wraith', hp: 148, speed: 58, radius: 12, spriteH: 36,
      attackRange: 185, preferredDist: 146, windup: 0.62, attackCd: 1.82, damage: 29, stones: 6
    },
    stone_sentinel: {
      name: '上古石傀', sprite: 'stone_sentinel', hp: 340, speed: 44, radius: 16, spriteH: 44,
      attackRange: 58, slamRadius: 72, windup: 0.80, attackCd: 2.15, damage: 56, stones: 11
    },
    boss_demon: {
      name: '黑煞教主 · 血凝煞尊', sprite: 'boss_demon', isBoss: true, hp: 3000, speed: 50, radius: 22, spriteH: 60,
      attackRange: 305, windup: 0.96, attackCd: 2.0, damage: 66, stones: 55
    }
  };

  // 凡人修仙传经典法宝临时化形（升级体 / 元素体，抽出时停三选一，持续 22 秒）
  const TEMP_WEAPONS = [
    {
      id: 'upgrade_seven_swords',
      tag: '升级体',
      tagBg: '#185443',
      tagColor: '#8cffca',
      color: '#7cffbe',
      name: '青竹蜂云·三剑匣',
      duration: 22,
      desc: '掌天灵液催发三柄青竹飞剑并列身后，普攻齐射追踪微剑，射程+35且攻速+18%'
    },
    {
      id: 'elem_thunder',
      tag: '雷元素',
      tagBg: '#3c2569',
      tagColor: '#dec2ff',
      color: '#b694ff',
      name: '辟邪神雷剑',
      duration: 22,
      desc: '金雷竹裹挟辟邪紫雷，普攻穿透并拉出3道连锁雷弧（+26%伤，附带麻痹眩晕）'
    },
    {
      id: 'elem_fire',
      tag: '火元素',
      tagBg: '#662415',
      tagColor: '#ffb982',
      color: '#ff8a47',
      name: '朱雀环·离火剑',
      duration: 22,
      desc: '古宝离火附锋，普攻挥出宽幅赤金烈焰剑波，命中爆裂炎莲并持续灼烧'
    },
    {
      id: 'elem_ice',
      tag: '冰元素',
      tagBg: '#16455c',
      tagColor: '#9ef4ff',
      color: '#7ceeff',
      name: '乾蓝冰焰剑',
      duration: 22,
      desc: '凝结乾蓝冰焰，普攻射出双道寒冰枪碎裂4枚冰棱，强效冰冻迟缓45%且命中+5护盾'
    },
    {
      id: 'upgrade_void',
      tag: '魔剑体',
      tagBg: '#571832',
      tagColor: '#ff9ec4',
      color: '#ff6699',
      name: '血色魔剑·煞魂',
      duration: 22,
      desc: '禁地魔煞化形，普攻斩出大范围穿透血弧，暴伤+35%且每次命中回血+4'
    }
  ];

  // 掌天命盘奖池（《凡人修仙传》功法、神通、符箓与法宝化形）
  const WHEEL_POOL = [
    // ===== 增益类 =====
    {
      id: 'dmg_up', cat: 'buff', catLabel: '增益类', name: '青元剑诀', short: '青元剑诀',
      maxStacks: 5, weight: 13,
      desc: lv => `全神通与普攻伤害 +8%（累计 +${lv * 8}%）`,
      statText: lv => `+${lv * 8}%`
    },
    {
      id: 'vitality', cat: 'buff', catLabel: '增益类', name: '玄骨炼体', short: '玄骨炼体',
      maxStacks: 4, weight: 11,
      desc: lv => `气血上限 +30 并获 25 青元护盾（累计 +${lv * 30} 血）`,
      statText: lv => `+${lv * 30}血`
    },
    {
      id: 'dodge_cap', cat: 'buff', catLabel: '增益类', name: '罗烟身法', short: '罗烟身法',
      maxStacks: 2, weight: 10,
      desc: lv => `E 罗烟步存能 +1、遁速 +6%（当前 ${2 + lv} 层）`,
      statText: lv => `${2 + lv}层`
    },
    {
      id: 'crit_mind', cat: 'buff', catLabel: '增益类', name: '大衍神识', short: '大衍神识',
      maxStacks: 4, weight: 11,
      desc: lv => `会心暴率 +6%、暴伤 +10%（累计 +${lv * 6}%）`,
      statText: lv => `+${lv * 6}%`
    },
    {
      id: 'cdr_all', cat: 'buff', catLabel: '增益类', name: '长春周天', short: '长春周天',
      maxStacks: 4, weight: 10,
      desc: lv => `全部神通冷却 -8%（累计 -${lv * 8}%）`,
      statText: lv => `-${lv * 8}%`
    },
    {
      id: 'cdr_dodge', cat: 'buff', catLabel: '增益类', name: '风雷遁诀', short: '风雷遁诀',
      maxStacks: 3, weight: 9,
      desc: lv => `E 罗烟步独立冷却 -12%、残符伤 +14`,
      statText: lv => `-${lv * 12}%`
    },

    // ===== 效果类（普攻递进特效进化） =====
    {
      id: 'basic_split', cat: 'effect', catLabel: '效果类', name: '青竹分影', short: '青竹分影',
      maxStacks: 5, weight: 12,
      desc: lv => ['','普攻同时射出两道剑芒，每道造成 65% 伤害','普攻射出三道扇形剑波','本命剑波穿透沿途敌人','本命剑波命中时分裂出两枚剑气','万剑归宗 · 每三次普攻追加五柄追踪剑'][lv],
      statText: lv => ['','双剑','三剑','穿透','分裂','万剑归宗'][lv]
    },
    {
      id: 'basic_haste', cat: 'effect', catLabel: '效果类', name: '御剑疾风', short: '御剑疾风',
      maxStacks: 3, weight: 11,
      desc: lv => `御剑攻速 +15% 并附带青风拖尾残影（+${lv * 15}%）`,
      statText: lv => `+${lv * 15}%`
    },
    {
      id: 'basic_thunder', cat: 'effect', catLabel: '效果类', name: '辟邪雷刃', short: '辟邪雷刃',
      maxStacks: 3, weight: 12,
      desc: lv => `每${lv >= 3 ? 2 : 3}次普攻落辟邪小雷+连锁电弧（${18 + lv * 8}伤）`,
      statText: lv => `${18 + lv * 8}雷链`
    },
    {
      id: 'basic_fire', cat: 'effect', catLabel: '效果类', name: '离火炎莲', short: '离火炎莲',
      maxStacks: 3, weight: 12,
      desc: lv => `普攻附带赤炎轨迹，命中爆裂炎莲范围伤（${14 + lv * 8}）并灼烧`,
      statText: lv => `${14 + lv * 8}炎爆`
    },
    {
      id: 'basic_leech', cat: 'effect', catLabel: '效果类', name: '掌天吸灵', short: '掌天吸灵',
      maxStacks: 3, weight: 10,
      desc: lv => `普攻命中抽出青灵光丝回流护体（+${2 + lv * 2}护盾）`,
      statText: lv => `+${2 + lv * 2}盾`
    },

    // ===== 符箓类（明黄朱印立体按键，点击或按数字键即刻祭出） =====
    {
      id: 'talisman_thunder', cat: 'talisman', catLabel: '符箓类', name: '五雷符', short: '五雷符', glyph: '雷',
      weight: 11,
      desc: () => '点击祭出：锁定最多 3 名魔修齐降五雷轰顶'
    },
    {
      id: 'talisman_turtle', cat: 'talisman', catLabel: '符箓类', name: '金刚罩符', short: '金刚罩', glyph: '盾',
      weight: 10,
      desc: () => '点击祭出：立即 +110 护盾并震散周围魔弹'
    },
    {
      id: 'talisman_fire', cat: 'talisman', catLabel: '符箓类', name: '火鸟符', short: '火鸟符', glyph: '火',
      weight: 10,
      desc: () => '点击祭出：四周爆发 10 道穿透赤焰火鸟弹'
    },
    {
      id: 'talisman_heal', cat: 'talisman', catLabel: '符箓类', name: '回春符', short: '回春符', glyph: '丹',
      weight: 9,
      desc: () => '点击祭出：回复 100 气血并缩减全神通 CD 2.2秒'
    },

    {id:'talisman_star',cat:'talisman',catLabel:'符箓类',name:'星回符',short:'星回符',glyph:'星',weight:0,desc:()=> '祭出后重置神通冷却，回复全部闪避并获得 60 护盾'},

    // ===== 临时化形武器（触发时停三选一） =====
    {
      id: 'weapon_morph', cat: 'weapon', catLabel: '法宝化形', name: '掌天灵宝化形', short: '灵宝化形',
      weight: 22,
      desc: () => '时停择宝！从3件凡人传经典化形灵宝中任选其一（22秒）'
    }
  ];

  const WHEEL_NODES = [
    { cat: 'buff', color: '#6effb8' },
    { cat: 'effect', color: '#ffd96e' },
    { cat: 'talisman', color: '#ff9c54' },
    { cat: 'weapon', color: '#cf9eff' },
    { cat: 'buff', color: '#6effb8' },
    { cat: 'effect', color: '#ffd96e' },
    { cat: 'talisman', color: '#ff9c54' },
    { cat: 'weapon', color: '#cf9eff' }
  ];

  const KILLS_PER_SPIN = 3;
  const TIME_PER_SPIN = 18.0;
  const PERFECT_WINDOW = 0.30;
  const TIME_STOP_SEC = 0.30;

  // 进游戏前 4 步分步教学内容（凡人修仙传世界观）
  const TUTORIAL_STEPS = [
    {
      title: '御剑走位与三大神通',
      visual: `
        <div class="tv-row"><span class="tv-key">Q</span><span class="tv-key">W</span><span class="tv-key gold">R</span></div>
        <div class="tv-sub">手机摇杆 / 电脑点击</div>
        <span class="tv-pill">靠近自动御剑</span>`,
      lines: [
        '<b>走位操作</b>：手机拖动<b>左下大摇杆</b>游走，电脑直接<b>点击地面</b>移动；靠近魔修时身后青竹剑会自动御剑攻敌。',
        '<b>三大神通</b>：<b>Q 青竹蜂云</b>（穿透三剑）、<b>W 辟邪神雷</b>（范围落雷眩晕）、<b>R 大庚剑阵</b>（护盾 + 8 剑齐射）。'
      ]
    },
    {
      title: '罗烟步与 0.3 秒完美闪避',
      visual: `
        <div class="tv-row"><span class="tv-key cyan" style="width:36px;height:36px;font-size:15px;">E</span></div>
        <span class="tv-pill">±0.3秒 时停</span>
        <div class="tv-sub">2 层独立充能</div>`,
      lines: [
        '<b>E 罗烟步</b>默认拥有 <b>2 层独立冷却存能</b>，瞬移拉扯并在原位留下引爆火符。',
        '在<b>受击前 0.3 秒</b>闪离危险、或<b>刚受击后 0.3 秒内</b>闪避化影（自动返还伤势），将触发<b>完美闪避</b>：全局 <b>0.3 秒时停</b>并强化下次普攻。命盘 +1 每 1.6 秒可触发一次。'
      ]
    },
    {
      title: '掌天命盘 · 祭符与法宝化形',
      visual: `
        <div class="tv-row"><span class="tv-key fire" style="width:34px;height:34px;font-size:11px;">命盘</span><span class="tv-pill talisman">祭符</span></div>
        <div class="tv-row"><span class="tv-pill">增益</span><span class="tv-pill gold">效果</span><span class="tv-pill purple">化形</span></div>`,
      lines: [
        '<b>获取次数</b>：击杀 3 敌、每 18 秒或完美闪避均会充能右侧<b>掌天命盘</b>（按<b>空格</b>或点击转动；首次和每第五次可选剑诀，攒够 5 次可五连转）。',
        '可抽得<b>增益功法</b>、<b>普攻进化特效</b>、明黄立体的<b>「点击祭符」</b>消耗符，以及<b>时停三选一「法宝临时化形」</b>；点底部<b>「机缘」</b>可随时翻看掌天录。'
      ]
    },
    {
      title: '血色禁地 · 斩灭黑煞教主',
      visual: `
        <div class="tv-row"><span class="tv-key boss" style="width:38px;height:38px;font-size:12px;">BOSS</span></div>
        <span class="tv-pill purple">二阶血煞暴怒</span>
        <div class="tv-sub">躲红圈 · 抓时停</div>`,
      lines: [
        '共六波，每逢偶数波迎战教主。第 1 波先清理 <b>3 名外围魔修</b>热身积攒机缘，第 2 波即直面强敌 <b>黑煞教主 · 血凝煞尊</b>！',
        '黑煞教主拥有<b>超大范围血煞巨环、十字贯空光刃与九幽魔陨</b>，看清地上红紫预警用罗烟步完美闪避、祭符与化形灵宝破阵！'
      ]
    }
  ];

  function dist(ax, ay, bx, by) {
    return Math.hypot(bx - ax, by - ay);
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function drawSkillIcons() {
    const canvases = document.querySelectorAll('.skill-icon-canvas');
    canvases.forEach((cv, idx) => {
      const ctx = cv.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, 36, 36);


      const col=['#55eeb1','#bb95ff','#4dd8fb','#ffbf4b'][idx];
      const stroke=(points,w,c)=>{
        ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();
        for(const [x,y] of points)ctx.lineTo(x,y);
        ctx.stroke();
      };
      const sword=(x,y,a,k)=>{
        ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.scale(k,k);
        ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(0,-17);ctx.lineTo(3,-9);ctx.lineTo(2,7);ctx.lineTo(-2,7);ctx.lineTo(-3,-9);ctx.fill();
        ctx.fillStyle='#fffce3';ctx.fillRect(-1,-12,1.8,20);
        ctx.fillStyle='#ce793a';ctx.fillRect(-1,7,2,8);
        stroke([[-5,5],[-3,8],[3,8],[5,5]],1.7,'#ffe395');
        ctx.fillStyle='#fff9cd';ctx.fillRect(-1,14,2,2);ctx.restore()
      };
      ctx.shadowBlur=4;ctx.shadowColor=col;
      if(idx===0){
        sword(11,14,.78,.59);sword(22,25,.78,.59);sword(18,18,.78,1.08);
      }else if(idx===1){
        stroke([[9,6],[6,14],[11,15],[4,26]],1.5,col);
        stroke([[29,11],[25,20],[31,20],[25,29]],1.5,col);
        const bolt=[[24,2],[11,19],[21,16],[12,34]];
        stroke(bolt,4,col);stroke(bolt,1.8,'#fffbec');
      }else if(idx===2){
        for(let j=0;j<3;j++){
          ctx.strokeStyle=j===1?'#efffff':col;ctx.lineWidth=2.5;
          ctx.beginPath();ctx.moveTo(2+j*4,12+j*8);
          ctx.bezierCurveTo(17,16+j*9,23+j*3,3+j*6,32,7+j*6);ctx.stroke()
        }
        stroke([[18,6],[28,16],[17,29]],2,'#dffbff')
      }else{
        sword(9,19,-.42,.75);sword(27,19,.42,.75);sword(18,18,0,1.05);
      }
    });
  }

  // 绘制三选一卡片上的像素风化形飞剑图标
  function drawWeaponPreviewIcon(cv, weaponId) {
    const ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 48, 48);

    const drawMiniSword = (cx, cy, ang, mainCol, coreCol, guardCol, len) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      ctx.fillStyle = mainCol;
      ctx.fillRect(-len * 0.35, -3, len, 6);
      ctx.fillStyle = coreCol;
      ctx.fillRect(-len * 0.25, -1, len * 0.85, 2);
      ctx.fillStyle = guardCol;
      ctx.fillRect(-len * 0.38, -6, 3, 12);
      ctx.fillStyle = '#2c3d42';
      ctx.fillRect(-len * 0.38 - 6, -2, 6, 4);
      ctx.restore();
    };

    if (weaponId === 'upgrade_seven_swords') {
      drawMiniSword(15, 28, -0.95, '#4ee09c', '#e5fff4', '#ffd86b', 24);
      drawMiniSword(24, 24, -0.78, '#6bffbe', '#ffffff', '#ffe585', 28);
      drawMiniSword(33, 28, -0.60, '#4ee09c', '#e5fff4', '#ffd86b', 24);
    } else if (weaponId === 'elem_thunder') {
      ctx.strokeStyle = 'rgba(182, 148, 255, 0.45)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(24, 24, 18, 0, Math.PI * 2); ctx.stroke();
      drawMiniSword(24, 25, -0.78, '#9b72ff', '#eefaff', '#7cf2ff', 30);
      ctx.strokeStyle = '#9cf5ff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(12, 14); ctx.lineTo(22, 18); ctx.lineTo(18, 28); ctx.lineTo(35, 32); ctx.stroke();
    } else if (weaponId === 'elem_fire') {
      ctx.fillStyle = 'rgba(255, 118, 44, 0.28)';
      ctx.beginPath(); ctx.arc(26, 22, 16, 0, Math.PI * 2); ctx.fill();
      drawMiniSword(24, 25, -0.78, '#ff6026', '#fff2a6', '#ffd24c', 30);
      ctx.fillStyle = '#ffaa3b';
      ctx.fillRect(30, 9, 4, 4); ctx.fillRect(14, 14, 3, 3); ctx.fillRect(34, 20, 3, 3);
    } else if (weaponId === 'elem_ice') {
      ctx.strokeStyle = 'rgba(130, 240, 255, 0.5)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(24, 24, 17, 0, Math.PI * 2); ctx.stroke();
      drawMiniSword(24, 25, -0.78, '#4dd8f5', '#f2ffff', '#b8f7ff', 30);
      ctx.fillStyle = '#ccfaff';
      ctx.fillRect(10, 22, 4, 4); ctx.fillRect(34, 22, 4, 4); ctx.fillRect(22, 8, 4, 4);
    } else {
      ctx.fillStyle = 'rgba(214, 48, 108, 0.28)';
      ctx.beginPath(); ctx.arc(24, 24, 17, 0, Math.PI * 2); ctx.fill();
      drawMiniSword(24, 25, -0.78, '#d9326a', '#ffd4e6', '#72f5b8', 32);
      ctx.fillStyle = '#7effc4';
      ctx.fillRect(11, 14, 3, 3); ctx.fillRect(35, 29, 3, 3);
    }
  }

  class ActionXianxiaGame {
    constructor() {
      this.shell = document.getElementById('stage-shell');
      this.canvas = document.getElementById('battle-canvas');
      this.ctx = this.canvas.getContext('2d');
      this.miniCanvas = document.getElementById('minimap-canvas');
      this.miniCtx = this.miniCanvas.getContext('2d');
      this.wheelCanvas = document.getElementById('wheel-canvas');
      this.wheelCtx = this.wheelCanvas.getContext('2d');
      this.wheelFlameCanvas = document.getElementById('wheel-flame-canvas');
      this.wheelFlameCtx = this.wheelFlameCanvas.getContext('2d');

      this.rotateGuard = document.getElementById('rotate-guard');
      this.gameoverOverlay = document.getElementById('gameover-overlay');
      this.weaponModal = document.getElementById('weapon-modal');
      this.weaponChoicesEl = document.getElementById('weapon-choices');
      this.codexModal = document.getElementById('fate-codex-modal');
      this.codexBodyEl = document.getElementById('codex-body');
      this.codexCountEl = document.getElementById('codex-count');
      this.tutorialOverlay = document.getElementById('tutorial-overlay');
      this.tutStepBadgeEl = document.getElementById('tut-step-badge');
      this.tutDotsEl = document.getElementById('tut-dots');
      this.tutVisualEl = document.getElementById('tut-visual');
      this.tutTitleEl = document.getElementById('tut-title');
      this.tutListEl = document.getElementById('tut-list');
      this.tutPrevBtn = document.getElementById('btn-tut-prev');
      this.tutNextBtn = document.getElementById('btn-tut-next');
      this.bannerEl = document.getElementById('banner-toast');
      this.hintEl = document.getElementById('hint-tip');

      this.hudWave = document.getElementById('hud-wave');
      this.hudTimer = document.getElementById('hud-timer');
      this.hudObjective = document.getElementById('hud-objective');
      this.hudKillCharge = document.getElementById('hud-kill-charge');
      this.hpFill = document.getElementById('hp-fill');
      this.shieldFill = document.getElementById('shield-fill');
      this.hpText = document.getElementById('hp-text');
      this.hudStones = document.getElementById('hud-stones');
      this.hudKills = document.getElementById('hud-kills');
      this.gameoverTitle = document.getElementById('gameover-title');
      this.gameoverStat = document.getElementById('gameover-stat');

      this.bossHudEl = document.getElementById('boss-hud');
      this.bossNameEl = document.getElementById('boss-name');
      this.bossHpFillEl = document.getElementById('boss-hp-fill');
      this.bossHpTextEl = document.getElementById('boss-hp-text');
      this.bossPhaseBadgeEl = document.getElementById('boss-phase-badge');

      this.weaponActiveBarEl = document.getElementById('weapon-active-bar');
      this.wabTagEl = document.getElementById('wab-tag');
      this.wabNameEl = document.getElementById('wab-name');
      this.wabTimeEl = document.getElementById('wab-time');
      this.wabFillEl = document.getElementById('wab-fill');

      this.talismanWrapEl = document.getElementById('talisman-wrap');
      this.talismanBarEl = document.getElementById('talisman-bar');

      this.wheelBtnEl = document.getElementById('wheel-btn');
      this.wheelTimerRingEl = document.getElementById('wheel-timer-ring');
      this.wheelSpinsEl = document.getElementById('wheel-spins');

      this.drawNamePillEl = document.getElementById('draw-name-pill');
      this.dnpCatEl = document.getElementById('dnp-cat');
      this.dnpNameEl = document.getElementById('dnp-name');
      this.dnpStackEl = document.getElementById('dnp-stack');

      // 手机虚拟摇杆元素与独立多点触控状态（加大尺寸）
      this.joystickZoneEl = document.getElementById('joystick-zone');
      this.joystickBaseEl = document.getElementById('joystick-base');
      this.joystickKnobEl = document.getElementById('joystick-knob');
      this.joy = {
        active: false,
        pointerId: null,
        originX: 0,
        originY: 0,
        dx: 0,
        dy: 0,
        lastDirX: 1,
        lastDirY: 0,
        maxRadius: 46
      };

      // 命盘火焰粒子池（>=5次未抽时熊熊燃烧）
      this.wheelFlames = [];
      for (let i = 0; i < 34; i++) {
        this.wheelFlames.push({
          angle: Math.random() * Math.PI * 2,
          r: 24 + Math.random() * 14,
          yOff: Math.random() * 26,
          vy: 28 + Math.random() * 38,
          size: 3 + Math.floor(Math.random() * 4),
          life: Math.random(),
          speed: 0.9 + Math.random() * 1.1
        });
      }

      this.skillEls = SKILL_DEFS.map((_, i) => ({
        slot: document.getElementById('skill-slot-' + i),
        mask: document.querySelector('#skill-slot-' + i + ' .skill-cd-mask'),
        num: document.querySelector('#skill-slot-' + i + ' .skill-cd-num'),
        charges: document.getElementById('skill-charges-' + i),
        pips: i === 2 ? document.getElementById('dodge-pips') : null
      }));

      this.map = new global.ShrineMap();
      this.forceLandscape = false;
      this.viewW = 760;
      this.viewH = 428;

      this.pointerDown = false;
      this.pointerWorld = { x: this.map.center.x, y: this.map.center.y };
      this.hasMousePos = false;
      this.lastMoveTapTime = 0;

      this.bannerTimer = 0;
      this.popoutTimer = 0;
      this.hintDismissed = false;

      drawSkillIcons();
      this.tutorialOpen = true;
      this.tutorialStep = 0;
      this.bindEvents();
      this.handleResize();
      this.resetRun();
      this.initGate();
      this.estate = new Estate(this);

      this.lastFrame = performance.now();
      requestAnimationFrame(ts => this.loop(ts));
    }



    armory(){
      return [
        {name:'青竹剑匣',color:'#89ffcb',id:'upgrade_seven_swords',skills:[['青竹蜂云','三道穿透剑气'],['辟邪神雷','定点落雷眩晕'],['罗烟步','原地留爆符'],['大庚剑阵','护盾与追踪飞剑']]},
        {name:'朱雀环',color:'#ff9f64',id:'elem_fire',skills:[['流火扇','五枚穿透火羽'],['离火莲','周身引燃群敌'],['焰影遁','落点爆燃'],['朱雀焚天','六轮火羽齐射']]},
        {name:'乾蓝冰剑',color:'#89dcff',id:'elem_ice',skills:[['冰魄刺','双枪穿透减速'],['寒狱','远程冰封牵制'],['踏雪','起步冰环护盾'],['霜天雪葬','六轮追敌冰爆']]}
      ];
    }
    seals(){return WHEEL_POOL.filter(v=>v.cat==='talisman')}
    equipTrip(){
      const d=this.estate.data;
      this.kit=this.armory()[d.weapon];this.rank=this.estate.trip?d.cards.slice():[0,0,0,0];this.ultimate=null;
      if(this.estate.trip&&d.realm){this.player.hp+=80;this.player.maxHp+=80}
      this.seal=this.seals()[d.seal];
      this.talismanCounts={[this.seal.id]:1};this.talismanOrder=[this.seal.id];
      this.renderTalismanBar();this.syncCodexCount();this.skillLabels();
      this.tempWeapon.def=this.kit;
      document.getElementById('hud-realm').textContent=this.kit.name;
    }
    clearTrip(){this.kit=null;this.ultimate=null;this.tempWeapon.def=null;this.hudTimer.style.color=''}
    skillLabels(){
      this.kit.skills.forEach(([name,desc],i)=>{
        const el=document.getElementById('skill-slot-'+i);
        el.querySelector('.skill-name').textContent=name+(this.rank[i]?' +'+this.rank[i]:'');
        el.title=name+' · '+desc;el.setAttribute('aria-label',el.title);
        el.querySelector('canvas').style.filter=this.kit.id==='elem_fire'?'sepia(1) saturate(4) hue-rotate(325deg)':this.kit.id==='elem_ice'?'hue-rotate(45deg)':'';
      });
    }
    rollKit(){
      this.stats.draws++;
      let pool=[0,1,2,3].filter(i=>this.rank[i]<5);pool.push(4);
      const choose=this.stats.draws===1||this.stats.draws%5===0;
      const choices=[];
      while(pool.length&&choices.length<(choose?3:1))choices.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0]);
      if(choices.length===1){this.takeKit(choices[0]);return}
      this.weaponPickPause=true;this.resetJoystick();this.pointerDown=false;
      this.kitChoices=choices;global.SFX.weaponReveal();
      this.weaponModal.querySelector('.wm-title').textContent=this.kit.name+' · 参悟神通';
      this.weaponModal.querySelector('.wm-sub').textContent='择一强化 · 本次战斗有效';
      this.weaponChoicesEl.style.gridTemplateColumns='repeat('+choices.length+',1fr)';
      this.weaponChoicesEl.innerHTML='';
      choices.forEach((i,j)=>{
        const el=document.createElement('button');el.className='weapon-card';el.style.setProperty('--a',this.kit.color);
        const text=i===4?this.seal.desc():this.kit.skills[i][1]+' · '+(i===2?'闪避冷却 −10%':'伤害 +25%');
        el.innerHTML=`<span class="wc-hotkey">${j+1}</span><span class="sigil">${i===4?this.seal.glyph:'QWER'[i]}</span><div class="wc-name">${i===4?this.seal.name+' ×1':this.kit.skills[i][0]+' +'+(this.rank[i]+1)}</div><div class="wc-desc">${text}</div>`;
        el.onclick=()=>this.selectTempWeapon(j);this.weaponChoicesEl.append(el);
      });
      this.weaponModal.classList.remove('hidden');
    }
    takeKit(i){
      if(i===4)this.applyFate(this.seal);
      else{
        this.rank[i]++;this.skillLabels();
        const name=this.kit.skills[i][0];this.showDrawName('effect','神通',name,'+'+this.rank[i]);
        this.addPopup(this.player.x,this.player.y-37,name+' +'+this.rank[i],this.kit.color,true);
        this.wheel.resonanceTimer=.85;this.wheel.resonanceColor=this.kit.color;this.wheel.matchedNodes=[i,(i+3)%8,(i+5)%8];
        global.SFX.wheelResult();this.syncCodexCount();
      }
    }
    elementalBurst(x,y,r,power,ice){
      this.effects.push({kind:ice?'cast_wind_ring':'fire_lotus',x,y,radius:r,timer:.38,maxTimer:.38});
      this.spawnBurst(x,y-6,ice?'#93ecff':'#ffa74a',24,140);
      for(const e of this.enemies.slice()){
        if(!e.alive||dist(e.x,e.y,x,y)>r)continue;
        if(ice)e.slowTimer=2.6;else e.burnTimer=2.4;
        this.damageEnemy(e,power,.2,Math.atan2(e.y-y,e.x-x),22,ice?1.5:0);
      }
    }
    volley(x,y,a,n,spread,ice,power){
      for(let j=0;j<n;j++){
        const angle=a+(j-(n-1)/2)*spread;
        this.projectiles.push({kind:ice?'ice_lance':'fire_orb',x,y:y-9,angle,vx:Math.cos(angle)*375,vy:Math.sin(angle)*375,
          radius:ice?13:10,damage:power,critChance:.2,pierce:true,hitSet:new Set(),life:.83,maxLife:.83,knockback:30,element:ice?'frost':'flame'});
      }
    }
    invokeUltimate(){
      const p=this.player;
      this.ultimate={start:this.time,ticks:0,next:0,age:0};
      this.hitstop=.3;this.screenFlash=.23;this.screenFlashColor=this.kit.color;
      this.map.pulseCenter(1);this.addShake(4);global.SFX.swordDomainCast();
      this.showBanner(this.kit.skills[3][0]);
      this.spawnBurst(p.x,p.y-10,this.kit.color,35,148);
    }
    pulseUltimate(dt){
      const u=this.ultimate,p=this.player;
      if(!u)return;
      u.age+=dt;
      if(u.age>4.6){this.ultimate=null;return}
      if(this.kit.id==='upgrade_seven_swords'||u.ticks>=6||u.age<u.next)return;
      u.next+=.54;u.ticks++;
      const mul=this.getDamageMul()*(1+this.rank[3]*.25);
      if(this.kit.id==='elem_fire'){
        this.volley(p.x,p.y,u.ticks*.29,14,Math.PI/7,false,33*mul);
        this.elementalBurst(p.x,p.y,83,25*mul,false);
      }else{
        const targets=this.enemies.filter(e=>e.alive&&dist(e.x,e.y,p.x,p.y)<360).sort((a,b)=>dist(a.x,a.y,p.x,p.y)-dist(b.x,b.y,p.x,p.y)).slice(0,3);
        if(!targets.length)this.elementalBurst(p.x,p.y,84,55*mul,true);
        for(const e of targets)this.elementalBurst(e.x,e.y,62,57*mul,true);
      }
    }
    renderUltimate(c){
      if(!this.ultimate)return;
      const t=this.time-this.ultimate.start,p=this.player,col=this.kit.color;
      if(t>1.16)return;
      c.save();c.translate(p.x,p.y-12);
      const k=Math.min(1,t/.3),fade=Math.min(1,(1.16-t)*1.65);
      if(t<.46){
        const shade=c.createRadialGradient(0,0,24,0,0,245);
        shade.addColorStop(0,'#02131b00');shade.addColorStop(1,'#020515ac');c.globalAlpha=Math.min(1,(.46-t)/.16);
        c.fillStyle=shade;c.fillRect(-1100,-700,2200,1400);
      }
      c.globalAlpha=fade;c.globalCompositeOperation='lighter';
      const radius=38+52*k+Math.max(0,t-.3)*111;
      c.strokeStyle=col;c.shadowColor=col;c.shadowBlur=6;
      if(this.kit.id==='elem_fire'){
        // 尾羽由外向内收拢，时停结束后向两侧散开。
        const reach=65+75*k+Math.max(0,t-.3)*105;
        for(const side of [-1,1]){
          c.save();c.scale(side,1);
          for(let i=0;i<8;i++){
            const x=reach*(1-i*.075),y=(-.69+i*.16)*reach+Math.sin(t*10+i*.7)*6;
            c.fillStyle=i%2?'#ff651ebf':'#ffb537bf';c.beginPath();c.moveTo(10,-4);
            c.quadraticCurveTo(x*.38,-48+i*7,x,y);c.quadraticCurveTo(x*.6,y+23,10,8);c.fill();
          }
          c.restore()
        }
        c.rotate(t*.85)
      }else if(this.kit.id==='elem_ice'){
        c.rotate(-t*1.4);
        for(let i=0;i<6;i++){
          c.rotate(Math.PI/3);c.lineWidth=2;c.beginPath();c.moveTo(0,-22);c.lineTo(0,-radius*1.38);
          for(const side of [-1,1])for(const r of [.65,.95]){c.moveTo(0,-radius*r);c.lineTo(radius*.22*side,-radius*(r+.2))}
          c.stroke()
        }
      }else c.rotate(t*.85);
      c.globalAlpha=fade*(this.kit.id==='upgrade_seven_swords'?1:.48);
      for(let j=0;j<16;j++){
        c.rotate(Math.PI/8);
        c.lineWidth=1.3;c.beginPath();c.arc(0,0,radius,.015,.37);c.stroke();
        c.save();c.translate(0,-radius);c.rotate(t*2.5);
        c.fillStyle=col;c.beginPath();c.moveTo(0,-26);c.lineTo(3,-8);c.lineTo(2,7);c.lineTo(-2,7);c.lineTo(-3,-8);c.fill();
        c.fillStyle='#fff5bc';c.fillRect(-5,6,10,2);c.fillRect(-1,7,2,6);c.restore();
      }
      c.restore();
    }


    initGate() {
      this.gate = document.getElementById('moon-gate');
      this.atGate = true;
      this.tutorialOverlay.classList.add('hidden');
      for(let i=0;i<38;i++){
        const ember=document.createElement('i');
        ember.style.cssText='left:'+Math.random()*96+'%;top:'+(36+Math.random()*75)+'%;animation-delay:-'+Math.random()*10+'s';
        document.getElementById('embers').append(ember);
      }
      document.getElementById('enter-run').onclick=()=>this.estate.trialKit();
      document.getElementById('enter-help').onclick=()=>{this.fromHelp=true;this.leaveGate(true)};
      document.getElementById('btn-beyond').onclick=()=>{
        this.gameOver=false;
        this.gameoverOverlay.classList.add('hidden');
        this.waveClearDelay=0;
        this.spawnWave(7);
        this.showBanner('无尽试炼 · 第七波');
      };
      document.getElementById('btn-five').onpointerdown=e=>{
        e.preventDefault();e.stopPropagation();
        if(this.wheel.spins<5||this.wheel.spinning||this.gameOver||this.tutorialOpen||this.weaponPickPause||this.codexOpen)return;
        this.queued=4;this.triggerWheelSpin();
      };
    }

    leaveGate(help) {
      this.atGate=false;
      this.gate.classList.add('hidden');
      if(help)this.openTutorial(0);
      else this.closeTutorial();
    }

    guide(key,msg,life=3) {
      if(this.guides.has(key))return;
      this.guides.add(key);
      this.hintEl.textContent=msg;
      this.hintEl.classList.remove('fade-out');
      this.hintDismissed=false;
      this.hintLife=life;
    }

    updateGuide(dt) {
      this.hintLife-=dt;
      if(this.hintLife<=0)this.dismissHint();
      if(!this.stats.draws&&!this.wheel.spinning&&this.elapsed>3)
        this.guide('wheel',this.isMobileJoystickActive()?'点命盘强化神通':'空格运转命盘，强化已装备神通',4);
      if(this.enemies.some(e=>e.state==='windup')&&this.wave===1)
        this.guide('dodge',this.isMobileJoystickActive()?'红光将满时，点罗烟步闪避':'红光将满时，按 E 闪避');
      if(this.elapsed>7&&this.talismanOrder.length)this.guide('seal','点击黄色符箓即可祭出');
    }

    openPathChoice(items) {
      this.weaponPickPause=true;
      this.pointerDown=false;this.resetJoystick();
      this.pathChoice=true;
      global.SFX.weaponReveal();
      this.weaponModal.querySelector('.wm-title').textContent=this.stats.draws===1?'初入禁地 · 择定剑诀':'五转归元 · 参悟剑诀';
      this.weaponModal.querySelector('.wm-sub').textContent='选一项强化本局御剑普攻，第 5、10、15… 转可再选';
      const styles={
        basic_split:['剑','万剑流','#7af6ca'],basic_fire:['焰','离火流','#ff9364'],
        basic_thunder:['雷','雷法流','#c5a3ff'],basic_haste:['风','疾风流','#7de9ff'],
        basic_leech:['灵','护体流','#f9d58d']
      };
      const pool=items.filter(i=>i.cat==='effect');
      const owned=pool.filter(i=>this.getStack(i.id)).sort((a,b)=>this.getStack(b.id)-this.getStack(a.id));
      const pick=owned.slice(0,1);
      for(const id of this.stats.draws===1?['basic_split','basic_thunder','basic_fire']:[]){
        pick.push(pool.find(i=>i.id===id));
      }
      const rest=pool.filter(i=>!pick.includes(i));
      while(pick.length<3&&rest.length)pick.push(rest.splice(Math.floor(Math.random()*rest.length),1)[0]);
      this.pendingWeaponChoices=pick;
      this.weaponChoicesEl.innerHTML='';
      this.weaponChoicesEl.style.gridTemplateColumns='repeat('+pick.length+',1fr)';
      pick.forEach((it,i)=>{
        const [glyph,name,col]=styles[it.id],lv=this.getStack(it.id)+1;
        const card=document.createElement('button');
        card.className='weapon-card';
        card.style.cssText='border-color:'+col+'99;--a:'+col;
        card.innerHTML='<span class="wc-hotkey">'+(i+1)+'</span><span class="wc-badge" style="color:'+col+'">'+name+'</span><span class="sigil">'+glyph+'</span><div class="wc-name">'+it.name+' · '+lv+'阶</div><div class="wc-desc">'+it.desc(lv)+'</div>';
        card.onclick=()=>this.selectTempWeapon(i);
        this.weaponChoicesEl.append(card);
      });
      this.weaponModal.classList.remove('hidden');
    }

    resonances() {
      const has=id=>this.getStack(id)>0;
      return [
        has('basic_split')&&has('basic_thunder')&&'雷霆剑阵 · 每两击引雷',
        has('basic_fire')&&has('dodge_cap')&&'步步生莲 · 残符伤害提升 50%',
        has('basic_leech')&&has('vitality')&&'不灭剑罡 · 每次吸灵额外回盾 3'
      ].filter(Boolean);
    }

    finishRun(won) {
      this.gameOver=true;this.queued=0;
      this.pointerDown=false;this.resetJoystick();
      global.SFX.setBossMode(false);
      const s=this.stats;
      const lead=WHEEL_POOL.filter(it=>it.cat==='effect'&&this.getStack(it.id))
        .sort((a,b)=>this.getStack(b.id)-this.getStack(a.id))[0];
      const values=[['斩魔',this.kills],['总伤害',s.damage],['最高暴击',s.crit],['完美闪避',s.dodges],['命盘运转',s.draws],['灵石',this.stones]];
      this.gameoverTitle.textContent=won?'血色禁地 · 试剑成功':'道消身陨 · 魂断禁地';
      this.gameoverStat.innerHTML='第 '+this.wave+' 波　·　'+this.formatTime(this.elapsed)+(lead?'　·　'+lead.name+' '+this.getStack(lead.id)+'阶':'')+
        '<div class="run-grid">'+values.map(([k,v])=>'<div>'+k+'<strong>'+v+'</strong></div>').join('')+'</div>'+
        WHEEL_POOL.filter(i=>this.getStack(i.id)).map(i=>i.short+'×'+this.getStack(i.id)).join('　');
      if(this.kit)this.gameoverStat.innerHTML+=this.kit.name+'　'+this.rank.map((v,i)=>'QWER'[i]+'+'+v).join('　');
      document.getElementById('btn-beyond').classList.toggle('hidden',!won);
      this.gameoverOverlay.classList.remove('hidden');
    }

    drawDuel(ctx) {
      for(const h of this.impacts){
        const t=(this.elapsed-h.time)/.17;
        if(t>1)continue;
        ctx.save();ctx.translate(h.x,h.y);ctx.rotate(h.angle);
        ctx.globalAlpha=1-t;ctx.fillStyle=h.crit?'#ffca56':'#65ffe2';
        const n=(h.crit?35:20)*(1+t);
        ctx.beginPath();ctx.moveTo(-n,0);ctx.lineTo(0,-3);ctx.lineTo(n,0);ctx.lineTo(0,3);ctx.fill();
        ctx.fillStyle='#fff7d6';ctx.fillRect(-n*.8,-.7,n*1.6,1.4);
        ctx.fillRect(-.6,-n*.29,1.2,n*.58);ctx.restore();
      }
      const b=this.enemies.find(e=>e.isBoss&&e.alive);
      if(!b)return;
      ctx.save();
      ctx.translate(b.x,b.y-30);
      if(b.opening>0){
        ctx.fillStyle='#ffdf88';ctx.textAlign='center';ctx.font='bold 12px sans-serif';
        ctx.fillText('破绽  '+b.opening.toFixed(1)+'s',0,-48);
        ctx.fillRect(-22,-43,44*b.opening/2,2);
      }
      ctx.restore();
    }


    openTutorial(stepIndex) {
      this.tutorialOpen = true;
      this.tutorialStep = clamp(stepIndex || 0, 0, TUTORIAL_STEPS.length - 1);
      this.pointerDown = false;
      this.resetJoystick();
      this.renderTutorialStep();
      if (this.tutorialOverlay) this.tutorialOverlay.classList.remove('hidden');
    }

    closeTutorial() {
      if(this.fromHelp){this.fromHelp=false;this.atGate=true;this.gate.classList.remove('hidden');this.tutorialOverlay.classList.add('hidden');return}
      this.tutorialOpen = false;
      if (this.tutorialOverlay) this.tutorialOverlay.classList.add('hidden');
      global.SFX.init();
    }

    renderTutorialStep() {
      const idx = this.tutorialStep;
      const step = {...TUTORIAL_STEPS[idx]};
      document.getElementById('btn-tut-skip').textContent=this.fromHelp?'返回标题':'返回战斗';
      if(idx===0)step.lines=[step.lines[0],'出发前选武器和符箓。Q、W 攻击，E 闪避，R 施展大招并时停 0.3 秒。点「机缘」查看本局招式。'];
      if(idx===2){step.title='掌天命盘 · 神通进阶';step.visual='<div class="tv-row">Q　W　E　R</div>';step.lines=['击杀三敌、完美闪避或每过 18 秒获得命盘次数。按空格或点命盘运转。','仅强化所选武器的四项神通或补充所选符箓。首转和每第五转可选，最多叠五层。']}
      if(idx===3){step.title='昼探古潭 · 夜掌万仙阁';step.lines=['洞府每天可出行两次，靠近发光材料自动采集。击败守卫后可到北坛唤魔。灵气耗尽会损失气血，及时点撤离。','工坊制作商品，入夜开店接单，灵石可用于修炼。独立六波试剑不消耗时辰，也不带入永久强化。']}
      if (!step || !this.tutTitleEl) return;

      this.tutStepBadgeEl.textContent = `第 ${idx + 1} / ${TUTORIAL_STEPS.length} 步`;
      this.tutVisualEl.innerHTML = step.visual;
      this.tutTitleEl.textContent = step.title;
      this.tutListEl.innerHTML = step.lines
        .map(line => `<div class="tut-item"><span class="tut-bullet"></span><div>${line}</div></div>`)
        .join('');

      const dots = this.tutDotsEl.children;
      for (let i = 0; i < dots.length; i++) {
        dots[i].classList.toggle('active', i === idx);
        dots[i].classList.toggle('done', i < idx);
      }

      this.tutPrevBtn.classList.toggle('hidden', idx === 0);
      this.tutNextBtn.textContent = idx === TUTORIAL_STEPS.length - 1 ? (this.fromHelp?'返回标题':'返回战斗') : '下一步';
    }

    resetRun() {
      this.time = 0;
      this.elapsed = 0;
      this.wave = 1;
      this.stats={damage:0,crit:0,dodges:0,draws:0};
      this.impacts=[];this.guides=new Set();this.queued=0;this.pathChoice=false;
      this.guide('move',this.isMobileJoystickActive()?'左下摇杆移动，靠近自动御剑':'点击地面移动，靠近敌人自动御剑',3);
      this.pointerDown=false;
      this.waveClearDelay = 0;
      this.kills = 0;
      this.killChargeCount = 0;
      this.stones = 0;
      this.gameOver = false;
      this.weaponPickPause = false;
      this.codexOpen = false;
      this.pendingWeaponChoices = [];
      this.hitstop = 0;
      this.timeStopVisual = 0;
      this.shakeMag = 0;
      this.screenFlash = 0;
      this.screenFlashColor = '#d6fff4';

      this.wheel = {
        spins: 1,
        timeAccum: 0,
        outerAngle: 0,
        innerAngle: 0,
        spinning: false,
        spinTimer: 0,
        spinTickAccum: 0,
        resonanceTimer: 0,
        resonanceColor: '#7cffbe',
        matchedNodes: []
      };

      this.buffStacks = {};
      this.talismanOrder = [];
      this.talismanCounts = {};

      // 当前临时化形武器
      this.tempWeapon = {
        def: null,
        timer: 0,
        maxTimer: 22
      };

      this.player = {
        x: this.map.center.x,
        y: this.map.center.y + 8,
        radius: 10,
        hp: 320,
        maxHp: 320,
        shield: 0,
        baseSpeed: 126,
        facing: 1,
        moveTarget: null,
        lockedTarget: null,
        basicCd: 0.2,
        basicCount: 0,
        swingTimer: 0,
        swingAngle: 0,
        castTimer: 0,
        invulnTimer: 0,
        perfectWindow: 0,
        perfectUsedThisDash: false,
        perfectSpinCd: 0,
        lastHitTime: -99,
        lastHitHpLoss: 0,
        lastHitShieldLoss: 0,
        lastHitRefunded: true,
        pendingDeathTimer: 0,
        hitFlash: 0,
        domainTimer: 0,
        domainShotTimer: 0,
        domainTickTimer: 0,
        orbitAngle: 0,
        walkPhase: 0,
        moving: false,
        swordX: this.map.center.x - 14,
        swordY: this.map.center.y - 16,
        swordAngle: -0.6
      };

      this.skills = SKILL_DEFS.map(def => ({
        def,
        cd: 0,
        dodgeTimers: def.isDodge ? [0, 0] : null
      }));

      this.enemies = [];
      this.projectiles = [];
      this.enemyProjectiles = [];
      this.effects = [];
      this.chainArcs = []; // 连锁电弧视觉线段
      this.siphonWisps = []; // 吸灵剑锋回流护盾光丝
      this.particles = [];
      this.popups = [];
      this.orbs = [];
      this.moveMarkers = [];
      this.afterimages = [];

      this.cam = { x: this.player.x, y: this.player.y - 26 };

      this.gameoverOverlay.classList.add('hidden');
      this.weaponModal.classList.add('hidden');
      this.codexModal.classList.add('hidden');
      this.weaponActiveBarEl.classList.add('hidden');
      if (this.bossHudEl) this.bossHudEl.classList.add('hidden');
      this.drawNamePillEl.classList.add('hidden');
      this.resetJoystick();
      this.syncCodexCount();
      this.renderTalismanBar();
      this.rebuildDodgePips();
      if(this.estate?.trip)this.estate.populate();else this.spawnWave(1);
      if(this.estate)this.equipTrip();
      global.SFX.setBossMode(false);
      this.showBanner(this.estate?.trip?Regions.list[this.estate.trip.zone].name+' · 靠近拾取':'第 1 波 · 血色禁地试剑');
    }

    getStack(id) { return this.buffStacks[id] || 0; }
    getDamageMul() { return 1 + (this.estate?.trip ? this.estate.data.level[0]*.12 : 0) + this.getStack('dmg_up') * 0.08; }
    getCritBonus() { return this.getStack('crit_mind') * 0.06; }
    getCritDmgMul() {
      const voidBonus = this.tempWeapon.def && this.tempWeapon.def.id === 'upgrade_void' ? 0.35 : 0;
      return 1.65 + this.getStack('crit_mind') * 0.1 + voidBonus;
    }
    getGlobalCdrMul() { return Math.max(0.68, 1 - this.getStack('cdr_all') * 0.08); }
    getSkillCd(baseCd) { return Math.max(0.7, baseCd * this.getGlobalCdrMul()); }
    getDodgeCd() {
      const dodgeMul = Math.max(0.64, 1 - this.getStack('cdr_dodge') * 0.12);
      return Math.max(1.8, SKILL_DEFS[2].cd * this.getGlobalCdrMul() * dodgeMul * (this.kit?1-this.rank[2]*.1:1));
    }
    getMoveSpeed() { return this.player.baseSpeed * (1 + this.getStack('dodge_cap') * 0.06); }
    getBasicInterval() {
      const weaponHaste = this.tempWeapon.def && this.tempWeapon.def.id === 'upgrade_seven_swords' ? 0.18 : 0;
      return Math.max(0.28, 0.56 / (1 + this.getStack('basic_haste') * 0.15 + weaponHaste));
    }
    getBasicRange() {
      return this.tempWeapon.def && this.tempWeapon.def.id === 'upgrade_seven_swords' ? 198 : 162;
    }

    grantSpin(reasonText) {
      if(this.wheel.spins>=9){this.addPopup(this.player.x,this.player.y-40,'命盘已满','#ffc672',true);return}
      this.wheel.spins++;
      this.addPopup(this.player.x, this.player.y - 38, `${reasonText} · 命盘+1`, '#ffe685', true);
      this.spawnBurst(this.player.x, this.player.y - 12, '#ffe27a', 10, 74);
    }

    triggerWheelSpin() {
      if (this.gameOver || this.weaponPickPause || this.codexOpen || this.tutorialOpen || this.wheel.spinning || this.wheel.spins <= 0) return;
      this.wheel.spins -= 1;
      this.wheel.spinning = true;
      this.wheel.spinTimer = 0.46;
      this.wheel.spinTickAccum = 0;
      this.wheel.resonanceTimer = 0;
      global.SFX.wheelTick();
    }

    resolveWheelResult() {
      if(this.kit)return this.rollKit();
      const candidates = [];
      for (let i = 0; i < WHEEL_POOL.length; i++) {
        const item = WHEEL_POOL[i];
        if (item.cat === 'talisman') {
          candidates.push({ item, w: item.weight });
        } else if (item.cat === 'weapon') {
          // 已有临时武器时稍微降低重复概率，未持有时容易体验到化形武器
          const w = this.tempWeapon.def ? 11 : item.weight;
          candidates.push({ item, w });
        } else if (this.getStack(item.id) < item.maxStacks) {
          candidates.push({ item, w: item.weight });
        }
      }

      let totalWeight = 0;
      for (let i = 0; i < candidates.length; i++) totalWeight += candidates[i].w;
      let r = Math.random() * totalWeight;
      let picked = candidates[candidates.length - 1].item;
      for (let i = 0; i < candidates.length; i++) {
        r -= candidates[i].w;
        if (r <= 0) { picked = candidates[i].item; break; }
      }

      this.stats.draws++;
      const available=candidates.map(c=>c.item);
      if((this.stats.draws===1||this.stats.draws%5===0)&&available.some(i=>i.cat==='effect')){
        this.openPathChoice(available);return;
      }
      this.applyFate(picked);
    }

    applyFate(picked) {
      const catColor = picked.cat === 'weapon' ? '#cf9eff'
        : (picked.cat === 'talisman' ? '#ff9c54' : (picked.cat === 'effect' ? '#ffd96e' : '#6effb8'));

      const matching = [];
      for (let i = 0; i < WHEEL_NODES.length; i++) {
        if (WHEEL_NODES[i].cat === picked.cat) matching.push(i);
      }
      if (matching.length < 3) {
        const base = matching[0] || 0;
        matching.length = 0;
        matching.push(base, (base + 3) % 8, (base + 5) % 8);
      }
      this.wheel.matchedNodes = matching.slice(0, 3);
      this.wheel.resonanceColor = catColor;
      this.wheel.resonanceTimer = 1.05;
      this.wheel.innerAngle = this.wheel.outerAngle + (this.wheel.matchedNodes[0] / 8) * Math.PI * 2;

      this.map.pulseCenter(0.8);
      this.spawnBurst(this.player.x, this.player.y - 14, catColor, 18, 96);

      if (picked.cat === 'weapon') {
        // 抽出临时化形武器：立刻时停并弹出三选一！
        this.openWeaponSelection();
        return;
      }

      global.SFX.wheelResult();

      if (picked.cat === 'talisman') {
        if (!this.talismanCounts[picked.id]) {
          this.talismanCounts[picked.id] = 0;
          this.talismanOrder.push(picked.id);
        }
        this.talismanCounts[picked.id] += 1;
        const cnt = this.talismanCounts[picked.id];
        this.renderTalismanBar();
        this.syncCodexCount();
        this.showDrawName('talisman', '符箓', picked.name, `×${cnt}`);
        this.addPopup(this.player.x, this.player.y - 36, `${picked.short} ×${cnt}`, '#ffb975', true);
      } else {
        const nextLv = this.getStack(picked.id) + 1;
        const before=this.resonances().length;
        this.buffStacks[picked.id] = nextLv;
        if(this.resonances().length>before)this.showBanner(this.resonances().find(x=>!this.guides.has(x))||'剑诀共鸣');
        this.resonances().forEach(x=>this.guides.add(x));

        if (picked.id === 'vitality') {
          this.player.maxHp += 30;
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + 30);
          this.player.shield = Math.min(220, this.player.shield + 25);
        } else if (picked.id === 'dodge_cap') {
          this.skills[2].dodgeTimers.push(0);
          this.rebuildDodgePips();
        }

        this.syncCodexCount();
        const shortCat = picked.cat === 'effect' ? '效果' : '增益';
        this.showDrawName(picked.cat, shortCat, picked.name, `×${nextLv}`);
        this.addPopup(this.player.x, this.player.y - 36, `${picked.name} ×${nextLv}`, catColor, true);
      }
    }

    // ===== 临时化形武器：全局时停三选一 =====
    openWeaponSelection() {
      this.pathChoice=false;
      this.weaponChoicesEl.style.gridTemplateColumns='';
      this.weaponModal.querySelector('.wm-title').textContent='掌天灵液 · 法宝化形';
      this.weaponModal.querySelector('.wm-sub').textContent='择一化形，持续 22 秒 · 点击或按 1 / 2 / 3';
      this.weaponPickPause = true;
      this.pointerDown = false;
      this.resetJoystick();
      global.SFX.weaponReveal();

      const pool = TEMP_WEAPONS.slice();
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
      }
      this.pendingWeaponChoices = pool.slice(0, 3);

      this.weaponChoicesEl.innerHTML = '';
      this.pendingWeaponChoices.forEach((wp, idx) => {
        const card = document.createElement('button');
        card.className = 'weapon-card';
        card.style.borderColor = wp.color;
        card.innerHTML = `
          <span class="wc-hotkey">${idx + 1}</span>
          <span class="wc-badge" style="background:${wp.tagBg};color:${wp.tagColor};border:1px solid ${wp.color}">${wp.tag}</span>
          <canvas class="wc-icon" width="48" height="48"></canvas>
          <div class="wc-name">${wp.name}</div>
          <div class="wc-desc">${wp.desc}</div>
        `;
        const iconCv = card.querySelector('.wc-icon');
        drawWeaponPreviewIcon(iconCv, wp.id);
        card.addEventListener('pointerdown', e => {
          e.stopPropagation();
          e.preventDefault();
          this.selectTempWeapon(idx);
        });
        this.weaponChoicesEl.appendChild(card);
      });

      this.weaponModal.classList.remove('hidden');
    }

    selectTempWeapon(idx) {
      if(this.kit){
        if(!this.weaponPickPause||this.kitChoices?.[idx]===undefined)return;
        const i=this.kitChoices[idx];this.kitChoices=null;this.weaponPickPause=false;this.weaponModal.classList.add('hidden');this.takeKit(i);return;
      }
      if (!this.weaponPickPause || idx < 0 || idx >= this.pendingWeaponChoices.length) return;
      const wp = this.pendingWeaponChoices[idx];
      if(this.pathChoice){
        this.pathChoice=false;this.weaponPickPause=false;
        this.pendingWeaponChoices=[];this.weaponModal.classList.add('hidden');
        this.applyFate(wp);return;
      }
      this.tempWeapon.def = wp;
      this.tempWeapon.timer = wp.duration;
      this.tempWeapon.maxTimer = wp.duration;

      this.weaponPickPause = false;
      this.pendingWeaponChoices = [];
      this.weaponModal.classList.add('hidden');

      global.SFX.weaponEquip();
      this.screenFlash = 0.28;
      this.screenFlashColor = wp.color;
      this.addShake(4.2);
      this.spawnBurst(this.player.x, this.player.y - 14, wp.color, 26, 120);
      this.addPopup(this.player.x, this.player.y - 40, `化形：${wp.name}！`, wp.color, true);
      this.showDrawName('weapon', wp.tag, wp.name, `${wp.duration}s`);
      this.syncWeaponActiveBar();
    }

    syncWeaponActiveBar() {
      const tw = this.tempWeapon;
      if (!tw.def || tw.timer <= 0) {
        this.weaponActiveBarEl.classList.add('hidden');
        return;
      }
      this.weaponActiveBarEl.classList.remove('hidden');
      this.weaponActiveBarEl.style.borderColor = tw.def.color;
      this.wabTagEl.textContent = tw.def.tag;
      this.wabTagEl.style.background = tw.def.tagBg;
      this.wabTagEl.style.color = tw.def.tagColor;
      this.wabNameEl.textContent = tw.def.name;
      this.wabTimeEl.textContent = tw.timer.toFixed(1) + 's';
      this.wabFillEl.style.width = clamp((tw.timer / tw.maxTimer) * 100, 0, 100).toFixed(1) + '%';
      this.wabFillEl.style.background = tw.def.color;
    }

    // 极简抽中名称显示（正底部/命盘旁只展示简短类别+名称+层数，不堆砌文字）
    showDrawName(cat, catLabel, name, stackLabel) {
      this.drawNamePillEl.classList.remove('hidden');
      this.drawNamePillEl.className = `draw-name-pill cat-${cat}`;
      // 重触发入场轻弹动画
      void this.drawNamePillEl.offsetWidth;
      this.dnpCatEl.textContent = catLabel;
      this.dnpNameEl.textContent = name;
      this.dnpStackEl.textContent = stackLabel || '';
      this.popoutTimer = 4.5;
    }

    syncCodexCount() {
      let total = this.kit?this.rank.reduce((a,b)=>a+b,0):0;
      Object.keys(this.buffStacks).forEach(k => { total += this.buffStacks[k] || 0; });
      Object.keys(this.talismanCounts).forEach(k => { total += this.talismanCounts[k] || 0; });
      if (this.codexCountEl) this.codexCountEl.textContent = String(total);
    }

    openCodexModal() {
      if (this.gameOver || this.weaponPickPause || this.tutorialOpen) return;
      this.codexOpen = true;
      this.pointerDown = false;
      this.resetJoystick();
      this.renderCodexBody();
      this.codexModal.classList.remove('hidden');
    }

    closeCodexModal() {
      this.codexOpen = false;
      this.codexModal.classList.add('hidden');
    }

    renderCodexBody() {
      if(this.kit){
        this.codexBodyEl.innerHTML='<h3>'+this.kit.name+' · 已运转 '+this.stats.draws+' 次</h3>'+this.kit.skills.map(([v,desc],i)=>'<p><b style="color:#ffdb91">'+'QWER'[i]+'　'+v+' +'+this.rank[i]+'</b>　'+desc+' · '+(i===2?'冷却 −'+this.rank[i]*10:'伤害 +'+this.rank[i]*25)+'%</p>').join('')+'<p>'+this.seal.name+' ×'+(this.talismanCounts[this.seal.id]||0)+'　'+this.seal.desc()+'</p>';
        return;
      }
      const sections = [
        { cat: 'buff', label: '增益类', items: [] },
        { cat: 'effect', label: '效果类', items: [] },
        { cat: 'talisman', label: '符箓类（持有中）', items: [] }
      ];

      Object.keys(this.buffStacks).forEach(id => {
        const lv = this.buffStacks[id];
        if (!lv) return;
        const def = WHEEL_POOL.find(x => x.id === id);
        if (!def) return;
        const sec = sections.find(s => s.cat === def.cat);
        if (sec) sec.items.push({ name: def.name, stack: `叠加 ×${lv}`, desc: def.desc(lv), cat: def.cat });
      });

      this.talismanOrder.forEach(id => {
        const cnt = this.talismanCounts[id];
        if (!cnt) return;
        const def = WHEEL_POOL.find(x => x.id === id);
        if (!def) return;
        sections[2].items.push({ name: def.name, stack: `持有 ×${cnt}`, desc: def.desc(cnt), cat: 'talisman' });
      });

      this.codexBodyEl.innerHTML = '<div style="color:#ffe1a0;padding:6px 0">已运转 '+this.stats.draws+' 次 · 首转与每五转择诀<br>'+this.resonances().join('<br>')+'</div>';
      let hasAny = false;

      if (this.tempWeapon.def && this.tempWeapon.timer > 0) {
        hasAny = true;
        const tw = this.tempWeapon.def;
        const secEl = document.createElement('div');
        secEl.innerHTML = `
          <div class="codex-section-title"><span class="fate-cat-tag" style="background:${tw.tagBg};color:${tw.tagColor};border:1px solid ${tw.color}">当前化形武器</span></div>
          <div class="codex-grid">
            <div class="codex-item" style="border-color:${tw.color}">
              <div class="ci-top"><span class="ci-name">${tw.name}</span><span class="ci-stack">剩余 ${this.tempWeapon.timer.toFixed(1)}s</span></div>
              <div class="ci-desc">${tw.desc}</div>
            </div>
          </div>`;
        this.codexBodyEl.appendChild(secEl);
      }

      sections.forEach(sec => {
        if (sec.items.length === 0) return;
        hasAny = true;
        const secEl = document.createElement('div');
        const cardsHtml = sec.items.map(it => `
          <div class="codex-item cat-${it.cat}">
            <div class="ci-top"><span class="ci-name">${it.name}</span><span class="ci-stack">${it.stack}</span></div>
            <div class="ci-desc">${it.desc}</div>
          </div>`).join('');
        secEl.innerHTML = `
          <div class="codex-section-title"><span class="fate-cat-tag cat-${sec.cat}">${sec.label}</span></div>
          <div class="codex-grid">${cardsHtml}</div>`;
        this.codexBodyEl.appendChild(secEl);
      });

      if (!hasAny) {
        this.codexBodyEl.innerHTML = '<div class="codex-empty">尚未运转掌天命盘，点击右侧命盘或按空格求取禁地机缘。</div>';
      }
    }

    renderTalismanBar() {
      this.talismanBarEl.innerHTML = '';
      const activeIds = this.talismanOrder.filter(id => (this.talismanCounts[id] || 0) > 0);
      this.talismanOrder = activeIds;
      this.talismanWrapEl.classList.toggle('hidden', activeIds.length === 0);

      activeIds.forEach((id, idx) => {
        const tal = WHEEL_POOL.find(x => x.id === id);
        const cnt = this.talismanCounts[id];
        if (!tal || !cnt) return;
        const btn = document.createElement('button');
        btn.className = 'talisman-card';
        btn.title = `点击祭出 ${tal.name}（持有 ×${cnt}）：${tal.desc(cnt)}`;
        btn.innerHTML = `<span class="tc-key">${idx + 1}</span><span class="tc-count">×${cnt}</span><span class="tc-seal-glyph">${tal.glyph || '符'}</span><span class="tc-name">${tal.short}</span>`;
        btn.addEventListener('pointerdown', e => {
          e.stopPropagation();
          e.preventDefault();
          this.useTalismanByIndex(idx);
        });
        this.talismanBarEl.appendChild(btn);
      });
    }

    useTalismanByIndex(idx) {
      if (this.gameOver || this.weaponPickPause || this.codexOpen || this.tutorialOpen || idx < 0 || idx >= this.talismanOrder.length) return;
      const id = this.talismanOrder[idx];
      if (!id || !this.talismanCounts[id]) return;

      global.SFX.init();
      this.talismanCounts[id] -= 1;
      this.renderTalismanBar();
      this.syncCodexCount();
      global.SFX.talismanUse();

      const p = this.player;
      p.castTimer = 0.28;
      const dmgMul = this.getDamageMul();

      if (id === 'talisman_thunder') {
        const targets = this.enemies
          .slice()
          .sort((a, b) => dist(p.x, p.y, a.x, a.y) - dist(p.x, p.y, b.x, b.y))
          .slice(0, 3);
        if (targets.length === 0) {
          this.effects.push({ kind: 'thunder_bolt', x: p.x + p.facing * 60, y: p.y, radius: 52, timer: 0.42, maxTimer: 0.42 });
        } else {
          targets.forEach(e => {
            this.effects.push({ kind: 'thunder_bolt', x: e.x, y: e.y, radius: 52, timer: 0.42, maxTimer: 0.42 });
            this.damageEnemy(e, Math.round(96 * dmgMul), 0.25, Math.atan2(e.y - p.y, e.x - p.x), 55, 0.9);
          });
        }
        global.SFX.thunderStrike();
        this.hitstop = Math.max(this.hitstop, 0.045);
        this.addShake(5.5);
        this.screenFlash = 0.24;
        this.screenFlashColor = '#d9d0ff';
        this.addPopup(p.x, p.y - 34, '五雷符落！', '#c7b0ff', true);
      } else if (id === 'talisman_turtle') {
        p.shield = Math.min(240, p.shield + 110);
        this.enemyProjectiles = [];
        this.effects.push({ kind: 'blast_ring', x: p.x, y: p.y, radius: 92, timer: 0.34, maxTimer: 0.34 });
        this.spawnBurst(p.x, p.y - 8, '#8ff5ff', 20, 108);
        this.enemies.forEach(e => {
          if (dist(p.x, p.y, e.x, e.y) < 105) {
            this.damageEnemy(e, Math.round(35 * dmgMul), 0.15, Math.atan2(e.y - p.y, e.x - p.x), 140, 0.55);
          }
        });
        this.addShake(3.6);
        this.addPopup(p.x, p.y - 34, '金刚罩 +110', '#9ef5ff', true);
      } else if (id === 'talisman_fire') {
        for (let i = 0; i < 10; i++) {
          const ang = (i / 10) * Math.PI * 2 + 0.15;
          this.projectiles.push({
            kind: 'fire_orb',
            x: p.x + Math.cos(ang) * 12,
            y: p.y - 8 + Math.sin(ang) * 12,
            vx: Math.cos(ang) * 290,
            vy: Math.sin(ang) * 290,
            angle: ang,
            radius: 11,
            damage: Math.round(68 * dmgMul),
            critChance: 0.22,
            pierce: true,
            hitSet: new Set(),
            life: 0.72, maxLife: 0.72,
            knockback: 68
          });
        }
        this.spawnBurst(p.x, p.y - 8, '#ff8e3c', 22, 110);
        this.addShake(4.0);
        this.addPopup(p.x, p.y - 34, '火鸟符出！', '#ffa259', true);
      } else if(id==='talisman_star'){
        for(const s of this.skills){s.cd=0;if(s.dodgeTimers)s.dodgeTimers.fill(0)}
        p.shield=Math.min(220,p.shield+60);this.spawnBurst(p.x,p.y,'#ffe08a',35,150);
        this.addPopup(p.x,p.y-36,'星回 · 神通重置','#fff4b9',true);
      } else if (id === 'talisman_heal') {
        const healed = Math.min(100, p.maxHp - p.hp);
        p.hp += healed;
        for (let i = 0; i < this.skills.length; i++) {
          const sk = this.skills[i];
          if (sk.def.isDodge) sk.dodgeTimers = sk.dodgeTimers.map(t => Math.max(0, t - 2.2));
          else sk.cd = Math.max(0, sk.cd - 2.2);
        }
        this.spawnBurst(p.x, p.y - 10, '#78ffba', 18, 86);
        this.addPopup(p.x, p.y - 34, `回春 +${healed} · 冷却-2.2s`, '#7effbc', true);
      }
    }

    rebuildDodgePips() {
      const container = this.skillEls[2].pips;
      if (!container) return;
      const count = this.skills[2].dodgeTimers.length;
      container.innerHTML = '';
      for (let i = 0; i < count; i++) {
        const dot = document.createElement('span');
        dot.className = 'dodge-pip ready';
        container.appendChild(dot);
      }
    }

    spawnSingleEnemy(typeKey, x, y, hpScale) {
      const cfg = ENEMY_TYPES[typeKey];
      const pos = clampToWalkable(x, y, cfg.radius);
      const maxHp = Math.round(cfg.hp * (hpScale || 1));
      const enemy = {
        id: Math.random().toString(36).slice(2),
        type: typeKey, cfg,
        isBoss: !!cfg.isBoss,
        phase2: false,
        bossSkillIdx: 0,
        bossActiveSkill: null,
        bossZones: null,
        x: pos.x, y: pos.y, vx: 0, vy: 0,
        hp: maxHp, maxHp,
        facing: pos.x > this.player.x ? -1 : 1,
        state: 'chase', stateTimer: 0,
        attackCd: cfg.isBoss ? 1.5 : (0.7 + Math.random() * 0.9),
        telegraphAngle: 0,
        stunTimer: 0, slowTimer: 0, burnTimer: 0, burnTick: 0,
        hitFlash: 0, bobPhase: Math.random() * Math.PI * 2,
        alive: true
      };
      this.enemies.push(enemy);
      this.spawnBurst(pos.x, pos.y, cfg.isBoss ? '#d27bff' : '#7af5d0', cfg.isBoss ? 24 : 8, cfg.isBoss ? 115 : 44);
      return enemy;
    }

    spawnWave(waveNum) {
      this.wave = waveNum;
      const spawnPoints = [
        { x: 295, y: 230 }, { x: 745, y: 230 }, { x: 168, y: 328 }, { x: 874, y: 328 },
        { x: 300, y: 432 }, { x: 740, y: 432 }, { x: 520, y: 174 }, { x: 520, y: 512 }
      ];

      // 第 2 波（以及后续每逢偶数波）即为 Boss 关：小怪极少，突出强力大范围技能 Boss！
      if (waveNum % 2 === 0) {
        const cycle = Math.floor(waveNum / 2);
        const bossScale = 1 + (cycle - 1) * 0.45;
        this.spawnSingleEnemy('boss_demon', 520, 215, bossScale);
        // 仅配 1 只护卫小怪，避免杂兵淹没焦点
        this.spawnSingleEnemy('shadow_blade', 310, 326, 1 + (cycle - 1) * 0.25);
        global.SFX.setBossMode(true);
        global.SFX.bossRoar();
        this.addShake(6.5);
        this.screenFlash = 0.28;
        this.screenFlashColor = '#e3a6ff';
        this.grantSpin('魔主现身');
        this.hitstop=.26;
        this.map.pulseCenter(1);
        this.showBanner(waveNum===6?'终战 · 血凝煞尊':'血煞降临 · 黑煞教主');
        this.guide('boss','躲过三招，趁破绽反击',4);
        return;
      }

      global.SFX.setBossMode(false);

      // 普通清杂波次：小怪精简（仅 3~4 只）快速过渡到 Boss 战
      const list = waveNum === 1
        ? ['shadow_blade', 'torch_wraith', 'stone_sentinel']
        : ['shadow_blade', 'torch_wraith', 'stone_sentinel', 'shadow_blade'];

      if(waveNum>=5)list.push('torch_wraith','stone_sentinel','shadow_blade');
      const hpScale = 1 + Math.floor(waveNum / 2) * 0.25;
      const sortedPts = spawnPoints.slice()
        .sort((a, b) => dist(b.x, b.y, this.player.x, this.player.y) - dist(a.x, a.y, this.player.x, this.player.y));

      list.forEach((typeKey, idx) => {
        const base = sortedPts[idx % sortedPts.length];
        this.spawnSingleEnemy(typeKey, base.x + (Math.random() - 0.5) * 32, base.y + (Math.random() - 0.5) * 26, hpScale);
      });
    }

    showBanner(text) {
      this.bannerEl.textContent = text;
      this.bannerEl.classList.add('show');
      this.bannerTimer = 2.0;
    }

    dismissHint() {
      if (!this.hintDismissed) {
        this.hintDismissed = true;
        this.hintEl.classList.add('fade-out');
      }
    }

    // 手机版摇杆显示时关闭画布点击移动，防误触
    isMobileJoystickActive() {
      if (!this.joystickZoneEl) return false;
      return global.getComputedStyle(this.joystickZoneEl).display !== 'none';
    }

    resetJoystick() {
      this.joy.active = false;
      this.joy.pointerId = null;
      this.joy.dx = 0;
      this.joy.dy = 0;
      if (this.joystickZoneEl) this.joystickZoneEl.classList.remove('active');
      if (this.joystickKnobEl) this.joystickKnobEl.style.transform = 'translate(0px, 0px)';
    }

    updateJoystickFromClient(clientX, clientY) {
      let rawDx, rawDy;
      if (this.forceLandscape) {
        // 顺时针旋转90°后的局部摇杆偏移映射
        rawDx = clientY - this.joy.originY;
        rawDy = -(clientX - this.joy.originX);
      } else {
        rawDx = clientX - this.joy.originX;
        rawDy = clientY - this.joy.originY;
      }
      const len = Math.hypot(rawDx, rawDy);
      const maxR = this.joy.maxRadius;
      const clamped = Math.min(len, maxR);
      const nx = len > 3 ? (rawDx / len) * (clamped / maxR) : 0;
      const ny = len > 3 ? (rawDy / len) * (clamped / maxR) : 0;
      this.joy.dx = nx;
      this.joy.dy = ny;
      if (len > 6) {
        this.joy.lastDirX = rawDx / len;
        this.joy.lastDirY = rawDy / len;
      }
      const kx = Math.round(nx * maxR);
      const ky = Math.round(ny * maxR);
      if (this.joystickKnobEl) {
        this.joystickKnobEl.style.transform = `translate(${kx}px, ${ky}px)`;
      }
    }

    bindEvents() {
      window.addEventListener('resize', () => this.handleResize());
      window.addEventListener('orientationchange', () => setTimeout(() => this.handleResize(), 120));

      // ===== 手机端防双击放大 / 双指缩放终极防护（兼容多点触控摇杆+技能） =====
      ['gesturestart', 'gesturechange', 'gestureend'].forEach(ev => {
        document.addEventListener(ev, e => e.preventDefault(), { passive: false });
      });
      document.addEventListener('dblclick', e => e.preventDefault(), { passive: false });
      document.addEventListener('touchmove', e => {
        if (e.target && e.target.closest && e.target.closest('.codex-body, .dock-scroll')) return;
        if (e.touches && e.touches.length > 1) {
          e.preventDefault();
        }
      }, { passive: false });
      let lastTouchEndAt = 0;
      document.addEventListener('touchend', e => {
        if (e.target && e.target.closest && e.target.closest('.codex-body, .dock-scroll')) return;
        const now = performance.now();
        // 阻止 iOS Safari / 微信内置浏览器快速连续点击触发页面放大
        if (now - lastTouchEndAt <= 340) {
          const target = e.target;
          if (!target || !target.closest('#estate button, #trip-panel button, #enter-life, #btn-mute, #btn-restart, #btn-help, #btn-retry, #btn-force-landscape, #btn-fate-codex, #btn-close-codex, #btn-tut-prev, #btn-tut-next, #btn-tut-skip, #btn-beyond, #enter-run, #enter-help, .weapon-card')) {
            e.preventDefault();
          }
        }
        lastTouchEndAt = now;
      }, { passive: false });

      // ===== 手机左下虚拟摇杆（独立 pointerId，可与右手技能/命盘同时多点操作） =====
      if (this.joystickZoneEl) {
        this.joystickZoneEl.addEventListener('pointerdown', e => {
          e.stopPropagation();
          e.preventDefault();
          if (this.gameOver || this.weaponPickPause || this.codexOpen || this.tutorialOpen) return;
          global.SFX.init();
          this.dismissHint();
          this.joy.active = true;
          this.joy.pointerId = e.pointerId;
          const rect = this.joystickBaseEl.getBoundingClientRect();
          this.joy.originX = rect.left + rect.width / 2;
          this.joy.originY = rect.top + rect.height / 2;
          this.joystickZoneEl.classList.add('active');
          this.player.moveTarget = null;
          try { this.joystickZoneEl.setPointerCapture(e.pointerId); } catch (_) {}
          this.updateJoystickFromClient(e.clientX, e.clientY);
        });

        this.joystickZoneEl.addEventListener('pointermove', e => {
          if (!this.joy.active || e.pointerId !== this.joy.pointerId) return;
          e.stopPropagation();
          e.preventDefault();
          this.updateJoystickFromClient(e.clientX, e.clientY);
        });

        const endJoy = e => {
          if (!this.joy.active || e.pointerId !== this.joy.pointerId) return;
          this.resetJoystick();
        };
        this.joystickZoneEl.addEventListener('pointerup', endJoy);
        this.joystickZoneEl.addEventListener('pointercancel', endJoy);
      }

      this.canvas.addEventListener('contextmenu', e => e.preventDefault());

      this.canvas.addEventListener('pointerdown', e => {
        if (this.gameOver || this.weaponPickPause || this.codexOpen || this.tutorialOpen) return;
        global.SFX.init();
        this.dismissHint();
        const w = this.clientToWorld(e.clientX, e.clientY);
        this.pointerWorld = w;
        this.hasMousePos = true;
        // 手机版已有虚拟摇杆：取消点击地面移动，避免操作技能时误触乱跑（仅保留点中敌人锁定目标）
        if (this.isMobileJoystickActive()) {
          this.tryLockEnemyTap(w.x, w.y);
          return;
        }
        this.pointerDown = true;
        try { this.canvas.setPointerCapture(e.pointerId); } catch (_) {}
        this.handleGroundOrEnemyTap(w.x, w.y, true);
      });

      this.canvas.addEventListener('pointermove', e => {
        const w = this.clientToWorld(e.clientX, e.clientY);
        this.pointerWorld = w;
        this.hasMousePos = true;
        if (this.pointerDown && !this.gameOver && !this.weaponPickPause && !this.codexOpen && !this.tutorialOpen && !this.isMobileJoystickActive()) {
          this.handleGroundOrEnemyTap(w.x, w.y, false);
        }
      });

      const endPointer = () => { this.pointerDown = false; };
      this.canvas.addEventListener('pointerup', endPointer);
      this.canvas.addEventListener('pointercancel', endPointer);

      this.skillEls.forEach((el, idx) => {
        el.slot.addEventListener('pointerdown', e => {
          e.stopPropagation(); e.preventDefault();
          if (this.gameOver || this.weaponPickPause || this.codexOpen || this.tutorialOpen) return;
          global.SFX.init(); this.dismissHint();
          this.castSkill(idx, false);
        });
      });

      this.wheelBtnEl.addEventListener('pointerdown', e => {
        e.stopPropagation(); e.preventDefault();
        if (this.gameOver || this.weaponPickPause || this.codexOpen || this.tutorialOpen) return;
        global.SFX.init(); this.dismissHint();
        this.triggerWheelSpin();
      });

      // 4 步进游戏前教学按钮控制
      this.tutPrevBtn.addEventListener('pointerdown', e => {
        e.stopPropagation(); e.preventDefault();
        if (this.tutorialStep > 0) {
          this.tutorialStep -= 1;
          this.renderTutorialStep();
        }
      });
      this.tutNextBtn.addEventListener('pointerdown', e => {
        e.stopPropagation(); e.preventDefault();
        global.SFX.init();
        if (this.tutorialStep < TUTORIAL_STEPS.length - 1) {
          this.tutorialStep += 1;
          this.renderTutorialStep();
        } else {
          this.closeTutorial();
        }
      });
      document.getElementById('btn-tut-skip').addEventListener('pointerdown', e => {
        e.stopPropagation(); e.preventDefault();
        this.closeTutorial();
      });
      document.getElementById('btn-help').addEventListener('click', () => {
        global.SFX.init();
        if (!this.weaponPickPause && !this.gameOver) {
          this.closeCodexModal();
          this.openTutorial(0);
        }
      });

      // 二级菜单【卦录】开关
      const codexBtn = document.getElementById('btn-fate-codex');
      codexBtn.addEventListener('pointerdown', e => {
        e.stopPropagation(); e.preventDefault();
        global.SFX.init();
        if (this.codexOpen) this.closeCodexModal();
        else this.openCodexModal();
      });
      document.getElementById('btn-close-codex').addEventListener('pointerdown', e => {
        e.stopPropagation(); e.preventDefault();
        this.closeCodexModal();
      });
      this.codexModal.addEventListener('pointerdown', e => {
        if (e.target === this.codexModal) this.closeCodexModal();
      });

      window.addEventListener('keydown', e => {
        if(this.estate?.visible){if(e.code==='Escape'){e.preventDefault();this.estate.back()}return}
        if(this.atGate){
          if(e.code==='Enter'||e.code==='Space'){
            e.preventDefault();
            if(['enter-run','enter-help'].includes(e.target.id))e.target.click();
            else this.estate.home();
          }
          return;
        }
        if(e.repeat && (this.weaponPickPause || this.gameOver))return;
        if (this.tutorialOpen) {
          if (e.code === 'ArrowRight' || e.code === 'Enter' || e.code === 'Space') {
            e.preventDefault();
            global.SFX.init();
            if (this.tutorialStep < TUTORIAL_STEPS.length - 1) {
              this.tutorialStep += 1;
              this.renderTutorialStep();
            } else {
              this.closeTutorial();
            }
          } else if (e.code === 'ArrowLeft' && this.tutorialStep > 0) {
            e.preventDefault();
            this.tutorialStep -= 1;
            this.renderTutorialStep();
          } else if (e.code === 'Escape') {
            e.preventDefault();
            this.closeTutorial();
          }
          return;
        }
        if (this.codexOpen) {
          if (e.code === 'Escape' || e.code === 'Tab') { e.preventDefault(); this.closeCodexModal(); }
          return;
        }
        if (this.weaponPickPause) {
          if (e.key === '1') this.selectTempWeapon(0);
          else if (e.key === '2') this.selectTempWeapon(1);
          else if (e.key === '3') this.selectTempWeapon(2);
          return;
        }
        if (this.gameOver) {
          if (e.code === 'Enter'&&!this.estate.trip){e.preventDefault();this.estate.trialKit()}
          return;
        }
        if (e.code === 'Tab') {
          e.preventDefault();
          this.openCodexModal();
          return;
        }
        const k = e.key.toLowerCase();
        if (e.code === 'Space') {
          e.preventDefault();
          global.SFX.init(); this.dismissHint();
          this.triggerWheelSpin();
        } else if (k === 'q') {
          global.SFX.init(); this.dismissHint(); this.castSkill(0, true);
        } else if (k === 'w') {
          global.SFX.init(); this.dismissHint(); this.castSkill(1, true);
        } else if (k === 'e') {
          global.SFX.init(); this.dismissHint(); this.castSkill(2, true);
        } else if (k === 'r') {
          global.SFX.init(); this.dismissHint(); this.castSkill(3, true);
        } else if (k === '1') this.useTalismanByIndex(0);
        else if (k === '2') this.useTalismanByIndex(1);
        else if (k === '3') this.useTalismanByIndex(2);
        else if (k === '4') this.useTalismanByIndex(3);
      });

      const muteBtn = document.getElementById('btn-mute');
      muteBtn.addEventListener('click', () => {
        global.SFX.setEnabled(!global.SFX.enabled);
        muteBtn.classList.toggle('muted', !global.SFX.enabled);
      });

      document.getElementById('btn-restart').addEventListener('click', () => { global.SFX.init(); if(!this.estate.trip)this.estate.trialKit(); });
      document.getElementById('btn-retry').addEventListener('click', () => this.estate.trialKit());

      document.getElementById('btn-force-landscape').addEventListener('click', () => {
        global.SFX.init();
        const docEl = document.documentElement;
        if (docEl.requestFullscreen) docEl.requestFullscreen().catch(() => {});
        if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
        this.forceLandscape = true;
        this.shell.classList.add('force-landscape');
        this.rotateGuard.classList.add('hidden');
        this.handleResize();
      });
    }

    handleResize() {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const isPortrait = vh > vw;

      if (!isPortrait) {
        this.forceLandscape = false;
        this.shell.classList.remove('force-landscape');
        this.rotateGuard.classList.add('hidden');
      } else if (!this.forceLandscape) {
        this.rotateGuard.classList.remove('hidden');
      }

      const stageW = this.forceLandscape ? vh : vw;
      const stageH = this.forceLandscape ? vw : vh;
      const aspect = Math.max(1.25, Math.min(2.35, stageW / Math.max(1, stageH)));

      this.viewH = 428;
      this.viewW = Math.round(this.viewH * aspect);
      this.canvas.width = this.viewW;
      this.canvas.height = this.viewH;
      this.ctx.imageSmoothingEnabled = false;
    }

    clientToWorld(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      let u, v;
      if (this.forceLandscape) {
        u = (clientY - rect.top) / Math.max(1, rect.height);
        v = 1 - (clientX - rect.left) / Math.max(1, rect.width);
      } else {
        u = (clientX - rect.left) / Math.max(1, rect.width);
        v = (clientY - rect.top) / Math.max(1, rect.height);
      }
      u = clamp(u, 0, 1);
      v = clamp(v, 0, 1);
      return {
        x: this.cam.x - this.viewW / 2 + u * this.viewW,
        y: this.cam.y - this.viewH / 2 + v * this.viewH
      };
    }

    tryLockEnemyTap(wx, wy) {
      let hitEnemy = null;
      let bestD = 28;
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (!e.alive) continue;
        const d = dist(wx, wy, e.x, e.y - 10);
        if (d < bestD) { bestD = d; hitEnemy = e; }
      }
      if (hitEnemy) {
        this.player.lockedTarget = hitEnemy;
        this.moveMarkers.push({ x: hitEnemy.x, y: hitEnemy.y, r: 5, maxR: 20, life: 0.3, maxLife: 0.3, color: '#ff6e78' });
      }
    }

    handleGroundOrEnemyTap(wx, wy, isFreshTap) {
      if (isFreshTap) {
        let hitEnemy = null;
        let bestD = 26;
        for (let i = 0; i < this.enemies.length; i++) {
          const e = this.enemies[i];
          if (!e.alive) continue;
          const d = dist(wx, wy, e.x, e.y - 10);
          if (d < bestD) { bestD = d; hitEnemy = e; }
        }
        if (hitEnemy) {
          this.player.lockedTarget = hitEnemy;
          this.moveMarkers.push({ x: hitEnemy.x, y: hitEnemy.y, r: 5, maxR: 20, life: 0.3, maxLife: 0.3, color: '#ff6e78' });
          const range = this.getBasicRange() - 18;
          if (dist(this.player.x, this.player.y, hitEnemy.x, hitEnemy.y) > range) {
            const ang = Math.atan2(hitEnemy.y - this.player.y, hitEnemy.x - this.player.x);
            this.player.moveTarget = clampToWalkable(hitEnemy.x - Math.cos(ang) * (range - 20), hitEnemy.y - Math.sin(ang) * (range - 20), this.player.radius);
          } else {
            this.player.moveTarget = null;
          }
          global.SFX.moveTap();
          return;
        }
      }

      const clamped = clampToWalkable(wx, wy, this.player.radius);
      this.player.moveTarget = clamped;
      const now = performance.now();
      if (isFreshTap || now - this.lastMoveTapTime > 180) {
        this.lastMoveTapTime = now;
        this.moveMarkers.push({ x: clamped.x, y: clamped.y, r: 3, maxR: 15, life: 0.32, maxLife: 0.32, color: '#79f7c6' });
        if (isFreshTap) global.SFX.moveTap();
      }
    }

    findBestTarget(maxRange) {
      const p = this.player;
      if (p.lockedTarget && p.lockedTarget.alive) {
        if (!maxRange || dist(p.x, p.y, p.lockedTarget.x, p.lockedTarget.y) <= maxRange) return p.lockedTarget;
      }
      let best = null;
      let bestD = maxRange || Infinity;
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (!e.alive) continue;
        const d = dist(p.x, p.y, e.x, e.y);
        if (d < bestD) { bestD = d; best = e; }
      }
      return best;
    }

    getSkillAim(useCursor, preferMoveDir) {
      const p = this.player;
      if (preferMoveDir) {
        // 手机摇杆正在推动时，优先沿摇杆方向闪避！
        if (this.joy.active && Math.hypot(this.joy.dx, this.joy.dy) > 0.14) {
          const a = Math.atan2(this.joy.dy, this.joy.dx);
          return { x: p.x + Math.cos(a) * 110, y: p.y + Math.sin(a) * 110, angle: a };
        }
        if (useCursor && this.hasMousePos) {
          const d = dist(p.x, p.y, this.pointerWorld.x, this.pointerWorld.y);
          if (d > 10) return { x: this.pointerWorld.x, y: this.pointerWorld.y, angle: Math.atan2(this.pointerWorld.y - p.y, this.pointerWorld.x - p.x) };
        }
        if (p.moveTarget && dist(p.x, p.y, p.moveTarget.x, p.moveTarget.y) > 8) {
          return { x: p.moveTarget.x, y: p.moveTarget.y, angle: Math.atan2(p.moveTarget.y - p.y, p.moveTarget.x - p.x) };
        }
        return { x: p.x + p.facing * 100, y: p.y, angle: p.facing > 0 ? 0 : Math.PI };
      }

      if (useCursor && this.hasMousePos) {
        return { x: this.pointerWorld.x, y: this.pointerWorld.y, angle: Math.atan2(this.pointerWorld.y - p.y, this.pointerWorld.x - p.x) };
      }
      const target = this.findBestTarget(340);
      if (target) return { x: target.x, y: target.y, angle: Math.atan2(target.y - p.y, target.x - p.x) };
      const fallbackAngle = p.moveTarget
        ? Math.atan2(p.moveTarget.y - p.y, p.moveTarget.x - p.x)
        : (p.facing > 0 ? 0 : Math.PI);
      return { x: p.x + Math.cos(fallbackAngle) * 110, y: p.y + Math.sin(fallbackAngle) * 110, angle: fallbackAngle };
    }

    isPointInImminentDanger(x, y) {
      for (let i = 0; i < this.enemyProjectiles.length; i++) {
        const ep = this.enemyProjectiles[i];
        const dNow = dist(x, y - 8, ep.x, ep.y);
        const fx = ep.x + ep.vx * PERFECT_WINDOW;
        const fy = ep.y + ep.vy * PERFECT_WINDOW;
        const dMid = dist(x, y - 8, (ep.x + fx) * 0.5, (ep.y + fy) * 0.5);
        const dFut = dist(x, y - 8, fx, fy);
        const minHit = ep.radius + this.player.radius + 14;
        if (dNow <= minHit || dMid <= minHit || dFut <= minHit) return true;
      }
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (!e.alive) continue;
        if (e.state === 'dash' && dist(x, y, e.x, e.y) <= 56) return true;
        if (e.state === 'windup' && e.stateTimer <= PERFECT_WINDOW + 0.08) {
          if (e.type === 'stone_sentinel' && dist(x, y, e.x, e.y) <= e.cfg.slamRadius + 8) return true;
          if (e.type === 'shadow_blade' && dist(x, y, e.x, e.y) <= 78) return true;
          if (e.isBoss) {
            if(e.cast&&e.cast.zones.some(o=>Duels.inside(o,x,y)))return true;
            if (e.bossActiveSkill === 'boss_ring' && dist(x, y, e.x, e.y) <= (e.ringRadius||138) + 8) return true;
            if (e.bossActiveSkill === 'boss_meteors' && e.bossZones) {
              for (let k = 0; k < e.bossZones.length; k++) {
                if (dist(x, y, e.bossZones[k].x, e.bossZones[k].y) <= e.bossZones[k].r + 8) return true;
              }
            }
            if (e.bossActiveSkill === 'boss_cross' && this.pointInBossCross(x, y, e.x, e.y, e.telegraphAngle, 380, 20)) return true;
          }
        }
      }
      return false;
    }

    pointInBossCross(px, py, bx, by, baseAngle, len, halfW) {
      const dx = px - bx, dy = py - by;
      for (let k = 0; k < 4; k++) {
        const a = baseAngle + k * (Math.PI / 2);
        const ca = Math.cos(a), sa = Math.sin(a);
        const along = dx * ca + dy * sa;
        const perp = Math.abs(-dx * sa + dy * ca);
        if (along >= -10 && along <= len && perp <= halfW) return true;
      }
      return false;
    }

    triggerPerfectDodge(isPostHitRefund) {
      const p = this.player;
      if (p.perfectUsedThisDash) return;
      this.stats.dodges++;
      p.riposte=true;
      const reward=p.perfectSpinCd<=0;
      p.perfectUsedThisDash = true;
      if(reward)p.perfectSpinCd = 1.6;

      this.hitstop = TIME_STOP_SEC;
      this.timeStopVisual = TIME_STOP_SEC;
      this.screenFlash = 0.32;
      this.screenFlashColor = '#d2fff5';
      global.SFX.perfectDodge();
      this.effects.push({ kind: 'perfect_ring', x: p.x, y: p.y, radius: 66, timer: 0.42, maxTimer: 0.42 });
      if(!reward)this.addPopup(p.x,p.y-38,'连闪 · 蓄剑','#fff5bc',true);
      else this.grantSpin(isPostHitRefund ? '化影完美闪避' : '完美闪避');
    }

    castSkill(idx, fromKeyboard) {
      const sk = this.skills[idx];
      if (!sk) return;

      const p = this.player;
      const dmgMul = this.getDamageMul()*(this.kit&&idx!==2?1+this.rank[idx]*.25:1);
      const ice=this.kit?.id==='elem_ice',flame=this.kit?.id==='elem_fire';
      if((ice||flame)&&idx<2){
        if(sk.cd>0)return;
        const aim=this.getSkillAim(fromKeyboard,false);
        sk.cd=this.getSkillCd(sk.def.cd);p.castTimer=.3;p.facing=Math.cos(aim.angle)>=0?1:-1;
        if(idx===0){
          global.SFX.swordWave();this.volley(p.x,p.y,aim.angle,ice?2:5,ice?.115:.24,ice,(ice?56:37)*dmgMul);
        }else{
          global.SFX.thunderStrike();
          const d=Math.min(260,dist(p.x,p.y,aim.x,aim.y));
          this.elementalBurst(ice?p.x+Math.cos(aim.angle)*d:p.x,ice?p.y+Math.sin(aim.angle)*d:p.y,ice?96:128,(ice?101:125)*dmgMul,ice);
        }
        return;
      }

      if (idx === 0) {
        if (sk.cd > 0) return;
        const aim = this.getSkillAim(fromKeyboard, false);
        p.facing = Math.cos(aim.angle) >= 0 ? 1 : -1;
        p.swingTimer = 0.24;
        p.castTimer = 0.26;
        p.swingAngle = aim.angle;
        sk.cd = this.getSkillCd(sk.def.cd);
        global.SFX.swordWave();
        this.map.pulseCenter(0.45);

        [-0.22, 0, 0.22].forEach(offset => {
          const ang = aim.angle + offset;
          this.projectiles.push({
            kind: 'sword_wave',
            x: p.x + Math.cos(ang) * 14,
            y: p.y - 8 + Math.sin(ang) * 14,
            vx: Math.cos(ang) * 395, vy: Math.sin(ang) * 395,
            angle: ang, radius: 14,
            damage: Math.round(44 * dmgMul), critChance: 0.22,
            pierce: true, hitSet: new Set(),
            life: 0.6, maxLife: 0.6, knockback: 68
          });
        });
        this.spawnBurst(p.x + Math.cos(aim.angle) * 14, p.y - 8, '#7effc4', 9, 72);
        this.addShake(2.0);
      } else if (idx === 1) {
        if (sk.cd > 0) return;
        const aim = this.getSkillAim(fromKeyboard, false);
        const clamped = clampToWalkable(aim.x, aim.y, 6);
        const d = dist(p.x, p.y, clamped.x, clamped.y);
        const tx = d > 250 ? p.x + Math.cos(aim.angle) * 250 : clamped.x;
        const ty = d > 250 ? p.y + Math.sin(aim.angle) * 250 : clamped.y;

        p.facing = tx >= p.x ? 1 : -1;
        p.castTimer = 0.34;
        sk.cd = this.getSkillCd(sk.def.cd);
        global.SFX.thunderCharge();
        this.map.pulseCenter(0.5);

        this.effects.push({
          kind: 'thunder_charge', x: tx, y: ty, radius: 62,
          timer: 0.42, maxTimer: 0.42, damage: Math.round(112 * dmgMul)
        });
      } else if (idx === 2) {
        const readySlot = sk.dodgeTimers.findIndex(t => t <= 0);
        if (readySlot === -1) return;

        const aim = this.getSkillAim(fromKeyboard, true);
        const oldX = p.x, oldY = p.y;
        const hitDelta = this.time - p.lastHitTime;
        const postHitPerfect = !p.lastHitRefunded && hitDelta >= 0 && hitDelta <= PERFECT_WINDOW;
        const preHitPerfect = this.isPointInImminentDanger(oldX, oldY);

        const dashDist = 114;
        let destX = oldX, destY = oldY;
        for (let s = 1; s <= 12; s++) {
          const nx = oldX + Math.cos(aim.angle) * (dashDist * (s / 12));
          const ny = oldY + Math.sin(aim.angle) * (dashDist * (s / 12));
          if (isWalkable(nx, ny, p.radius)) { destX = nx; destY = ny; }
          else { const c = clampToWalkable(nx, ny, p.radius); destX = c.x; destY = c.y; break; }
        }

        for (let i = 0; i < 5; i++) {
          const t = i / 5;
          this.afterimages.push({
            x: oldX + (destX - oldX) * t, y: oldY + (destY - oldY) * t,
            facing: Math.cos(aim.angle) >= 0 ? 1 : -1,
            life: 0.26 + i * 0.03, maxLife: 0.34
          });
        }

        p.x = destX; p.y = destY;
        p.facing = Math.cos(aim.angle) >= 0 ? 1 : -1;
        p.invulnTimer = 0.36;
        p.perfectWindow = PERFECT_WINDOW;
        p.perfectUsedThisDash = false;
        if (p.moveTarget && dist(p.x, p.y, p.moveTarget.x, p.moveTarget.y) < 34) p.moveTarget = null;

        sk.dodgeTimers[readySlot] = this.getDodgeCd();
        global.SFX.dashBlink();
        this.spawnBurst(oldX, oldY, '#7ef5ff', 9, 64);
        this.spawnBurst(destX, destY, '#99ffe0', 10, 70);

        if (postHitPerfect) {
          p.hp = Math.min(p.maxHp, p.hp + p.lastHitHpLoss);
          p.shield = Math.min(220,p.shield+p.lastHitShieldLoss);
          p.lastHitRefunded = true;
          p.pendingDeathTimer = 0;
          this.triggerPerfectDodge(true);
        } else if (preHitPerfect) {
          this.triggerPerfectDodge(false);
        }

        if(ice||flame){
          if(ice)p.shield=Math.min(220,p.shield+30);
          this.elementalBurst(ice?oldX:destX,ice?oldY:destY,ice?76:68,(ice?35:72)*dmgMul,ice);return;
        }
        const mineDmg = Math.round((52 + this.getStack('cdr_dodge') * 14) * dmgMul * (this.getStack('basic_fire')&&this.getStack('dodge_cap')?1.5:1));
        this.effects.push({
          kind: 'talisman_mine', x: oldX, y: oldY, radius: 52,
          timer: 0.36, maxTimer: 0.36, damage: mineDmg
        });
      } else if (idx === 3) {
        if (sk.cd > 0) return;
        sk.cd = this.getSkillCd(sk.def.cd);
        p.castTimer = 0.42;
        this.invokeUltimate();
        if(ice||flame){p.shield=Math.min(220,p.shield+(ice?100:50));return}
        p.domainTimer = 4.6;
        p.domainShotTimer = 0.08;
        p.domainTickTimer = 0.1;
        p.shield = Math.min(220, p.shield + 90);
        this.map.pulseCenter(0.75);
        this.addShake(4.0);
        this.screenFlash = 0.2;
        this.screenFlashColor = '#c8ffe8';
        this.spawnBurst(p.x, p.y - 8, '#ffe37a', 20, 110);
        this.addPopup(p.x, p.y - 34, '剑域护体 +90', '#9cf2ff', false);
      }
    }

    // ===== 普攻（随命盘「效果类」层数与「临时化形武器」不断进化视觉与打击特效！） =====
    fireBasicAttack(target) {
      const p = this.player;
      const ang = Math.atan2(target.y - p.y, target.x - p.x);
      p.facing = Math.cos(ang) >= 0 ? 1 : -1;
      p.swingTimer = 0.19;
      p.castTimer = 0.22;
      p.swingAngle = ang;
      p.basicCount += 1;
      global.SFX.basicSlash();

      const splitLv = this.getStack('basic_split');
      const hasteLv = this.getStack('basic_haste');
      const thunderLv = this.getStack('basic_thunder');
      const fireLv = this.getStack('basic_fire');
      const leechLv = this.getStack('basic_leech');
      const dmgMul = this.getDamageMul()*(p.riposte?1.8:1);
      if(p.riposte)this.addPopup(p.x,p.y-38,'回锋','#ffec97',true);
      p.riposte=false;
      const tw = this.tempWeapon.def ? this.tempWeapon.def.id : null;

      const isThunderProc = thunderLv > 0 && (p.basicCount % (thunderLv >= 3 || splitLv ? 2 : 3) === 0);
      if(splitLv===5&&p.basicCount%3===0){
        for(let i=-2;i<=2;i++){
          const a=ang+i*.48;
          this.projectiles.push({kind:'homing_sword',target,x:p.x,y:p.y-17,angle:a,vx:Math.cos(a)*340,vy:Math.sin(a)*340,radius:8,damage:Math.round(13*dmgMul),critChance:.2,pierce:false,hitSet:new Set(),life:.9,maxLife:.9,knockback:8});
        }
      }

      // 普攻进化施法特效（分影Lv2御风环 / 疾风残影）
      if (splitLv >= 2) {
        this.effects.push({ kind: 'cast_wind_ring', x: p.x, y: p.y, radius: 26, timer: 0.22, maxTimer: 0.22 });
      }
      if (hasteLv > 0) {
        this.spawnBurst(p.swordX, p.swordY, '#8ef7ff', 2 + hasteLv, 44);
      }

      // ===== 临时化形武器专属普攻形态 =====
      if (tw === 'upgrade_seven_swords') {
        const count = 3 + splitLv;
        for (let i = 0; i < count; i++) {
          const spread = (i - (count - 1) / 2) * 0.22;
          const a = ang + spread;
          this.projectiles.push({
            kind: 'homing_sword',
            x: p.swordX + Math.cos(a) * 8, y: p.swordY + Math.sin(a) * 8,
            vx: Math.cos(a) * 370, vy: Math.sin(a) * 370,
            angle: a, target,
            radius: 9, damage: Math.round(14 * dmgMul), critChance: 0.22,
            pierce: false, hitSet: new Set(),
            life: 0.72, maxLife: 0.72, knockback: 22,
            isBasic: true, thunderProc: isThunderProc && i === 0, fireLv, leechLv, hasteLv, weaponKind: tw
          });
        }
        return;
      }

      if (tw === 'elem_thunder') {
        const offsets = splitLv === 0 ? [0] : (splitLv === 1 ? [-0.1, 0.1] : [-0.18, 0, 0.18]);
        offsets.forEach((off, idx) => {
          const a = ang + off;
          this.projectiles.push({
            kind: 'thunder_spear',
            x: p.swordX + Math.cos(a) * 10, y: p.swordY + Math.sin(a) * 10,
            vx: Math.cos(a) * 440, vy: Math.sin(a) * 440,
            angle: a, radius: 10,
            damage: Math.round(27 * dmgMul * (splitLv === 0 ? 1 : 0.68)),
            critChance: 0.22, pierce: true, hitSet: new Set(),
            life: 0.46, maxLife: 0.46, knockback: 32,
            isBasic: true, thunderProc: true, fireLv, leechLv, hasteLv, weaponKind: tw, chainCount: 3
          });
        });
        return;
      }

      if (tw === 'elem_fire') {
        const offsets = splitLv === 0 ? [0] : (splitLv === 1 ? [-0.15, 0.15] : [-0.24, 0, 0.24]);
        offsets.forEach((off, idx) => {
          const a = ang + off;
          this.projectiles.push({
            kind: 'flame_wave',
            x: p.swordX + Math.cos(a) * 10, y: p.swordY + Math.sin(a) * 10,
            vx: Math.cos(a) * 350, vy: Math.sin(a) * 350,
            angle: a, radius: 14,
            damage: Math.round(25 * dmgMul * (splitLv === 0 ? 1 : 0.68)),
            critChance: 0.2, pierce: true, hitSet: new Set(),
            life: 0.56, maxLife: 0.56, knockback: 45,
            isBasic: true, thunderProc: isThunderProc && idx === 0, fireLv: Math.max(2, fireLv + 1), leechLv, hasteLv, weaponKind: tw
          });
        });
        return;
      }

      if (tw === 'elem_ice') {
        const offsets = splitLv === 0 ? [-0.08, 0.08] : [-0.16, 0, 0.16];
        offsets.forEach((off, idx) => {
          const a = ang + off;
          this.projectiles.push({
            kind: 'ice_lance',
            x: p.swordX + Math.cos(a) * 10, y: p.swordY + Math.sin(a) * 10,
            vx: Math.cos(a) * 395, vy: Math.sin(a) * 395,
            angle: a, radius: 9,
            damage: Math.round(16 * dmgMul),
            critChance: 0.18, pierce: false, hitSet: new Set(),
            life: 0.54, maxLife: 0.54, knockback: 26,
            isBasic: true, thunderProc: isThunderProc && idx === 0, fireLv, leechLv, hasteLv, weaponKind: tw
          });
        });
        return;
      }

      if (tw === 'upgrade_void') {
        const offsets = splitLv === 0 ? [0] : (splitLv === 1 ? [-0.14, 0.14] : [-0.22, 0, 0.22]);
        offsets.forEach((off, idx) => {
          const a = ang + off;
          this.projectiles.push({
            kind: 'void_arc',
            x: p.swordX + Math.cos(a) * 12, y: p.swordY + Math.sin(a) * 12,
            vx: Math.cos(a) * 380, vy: Math.sin(a) * 380,
            angle: a, radius: 15,
            damage: Math.round(26 * dmgMul * (splitLv === 0 ? 1 : 0.68)),
            critChance: 0.26, pierce: true, hitSet: new Set(),
            life: 0.54, maxLife: 0.54, knockback: 42,
            isBasic: true, thunderProc: isThunderProc && idx === 0, fireLv, leechLv, hasteLv, weaponKind: tw
          });
        });
        return;
      }

      // ===== 常态本命青竹剑普攻（随分影/疾风/引雷/炎莲/吸灵层层进化外观与特效） =====
      const baseDmg = 21 * dmgMul;
      const offsets = splitLv === 0 ? [0] : (splitLv === 1 ? [-0.11, 0.11] : [-0.21, 0, 0.21]);
      const perScale = splitLv === 0 ? 1 : (splitLv === 1 ? 0.65 : 0.5);

      offsets.forEach((off, idx) => {
        const a = ang + off;
        this.projectiles.push({
          kind: 'basic_bolt',
          x: p.swordX + Math.cos(a) * 10,
          y: p.swordY + Math.sin(a) * 10,
          vx: Math.cos(a) * (375 + hasteLv * 28),
          vy: Math.sin(a) * (375 + hasteLv * 28),
          angle: a,
          radius: 9 + splitLv * 1.5,
          damage: Math.max(1, Math.round(baseDmg * perScale)),
          critChance: 0.16,
          pierce: splitLv>=3,
          hitSet: new Set(),
          life: 0.48, maxLife: 0.48,
          knockback: 30,
          isBasic: true,
          splitLv, hasteLv, thunderProc: isThunderProc && idx === 0, fireLv, leechLv
        });
      });
    }

    triggerChainLightning(originEnemy, count, dmg, angle) {
      const visited = new Set([originEnemy.id]);
      let curr = originEnemy;
      for (let step = 0; step < count; step++) {
        let next = null;
        let bestD = 128;
        for (let i = 0; i < this.enemies.length; i++) {
          const cand = this.enemies[i];
          if (!cand.alive || visited.has(cand.id)) continue;
          const d = dist(curr.x, curr.y, cand.x, cand.y);
          if (d < bestD) { bestD = d; next = cand; }
        }
        if (!next) break;
        visited.add(next.id);
        this.chainArcs.push({ x1: curr.x, y1: curr.y - 12, x2: next.x, y2: next.y - 12, life: 0.22, maxLife: 0.22 });
        this.damageEnemy(next, dmg, 0.18, angle, 18, 0.3);
        curr = next;
      }
    }

    damageEnemy(enemy, rawDamage, critChance, knockAngle, knockForce, stunSec) {
      if (!enemy.alive) return;
      const finalCritChance = Math.min(0.75, (critChance || 0.15) + this.getCritBonus());
      const isCrit = Math.random() < finalCritChance;
      const jitter = 0.92 + Math.random() * 0.16;
      const dmg = Math.max(1, Math.round(rawDamage * (enemy.opening>0?1.35:1) * jitter * (isCrit ? this.getCritDmgMul() : 1)));

      this.stats.damage+=Math.min(enemy.hp,dmg);
      if(isCrit)this.stats.crit=Math.max(this.stats.crit,dmg);
      this.impacts.push({time:this.elapsed,x:enemy.x,y:enemy.y-13,angle:(knockAngle||0)-.65,crit:isCrit});
      enemy.hp -= dmg;
      enemy.hitFlash = 0.11;
      if (stunSec && !enemy.isBoss && stunSec > enemy.stunTimer) {
        enemy.stunTimer = stunSec;
        if (enemy.state === 'windup') { enemy.state = 'chase'; enemy.attackCd = 0.85; }
      }
      if (knockForce && knockAngle !== undefined) {
        const kbMul = enemy.isBoss ? 0.14 : 1;
        enemy.vx += Math.cos(knockAngle) * knockForce * kbMul;
        enemy.vy += Math.sin(knockAngle) * knockForce * kbMul;
      }

      // Boss 50% 血量触发二阶暴怒！
      if (enemy.isBoss && !enemy.phase2 && enemy.hp > 0 && enemy.hp <= enemy.maxHp * 0.5) {
        enemy.phase2 = true;
        global.SFX.bossRoar();
        this.addShake(7.0);
        this.screenFlash = 0.3;
        this.screenFlashColor = '#ff72a6';
        this.effects.push({ kind: 'boss_nova_ring', x: enemy.x, y: enemy.y, radius: 135, timer: 0.45, maxTimer: 0.45 });
        this.showBanner(enemy.cfg.name+' · 二阶暴怒');
        this.hitstop=Math.max(this.hitstop,.18);
        this.addPopup(enemy.x, enemy.y - 54, ['二阶魔煞！','炉火焚身！','霜华尽落！'][enemy.region||0], '#ff7aa8', true);
        // 仅在场上完全没有小怪时补 1 只提灯鬼点缀
        if (enemy.region===undefined&&this.enemies.filter(x => x.alive && !x.isBoss).length === 0) {
          this.spawnSingleEnemy('torch_wraith', enemy.x > 520 ? 310 : 730, 326, 1.15);
        }
      }

      global.SFX.hitEnemy(isCrit);
      this.addPopup(
        enemy.x + (Math.random() - 0.5) * 12,
        enemy.y - enemy.cfg.spriteH * 0.72,
        isCrit ? dmg + '!' : String(dmg),
        isCrit ? '#ffd95e' : '#f4fffb',
        isCrit
      );
      this.spawnBurst(enemy.x, enemy.y - 10, isCrit ? '#ffe169' : '#7dffc9', isCrit ? 8 : 4, isCrit ? 70 : 48);

      if (enemy.hp <= 0) {
        enemy.alive = false;
        this.kills += 1;
        if(this.estate?.trip)this.estate.drop(enemy);
        this.killChargeCount += 1;
        global.SFX.enemyDie();
        this.addShake(enemy.isBoss ? 8.5 : 2.4);
        this.spawnBurst(enemy.x, enemy.y - 10, '#6effc2', enemy.isBoss ? 30 : 12, enemy.isBoss ? 135 : 82);
        this.spawnBurst(enemy.x, enemy.y - 10, enemy.isBoss ? '#d27bff' : '#ff6d6d', enemy.isBoss ? 24 : 6, enemy.isBoss ? 110 : 62);

        if (enemy.isBoss) {
          this.hitstop = this.estate.trip?.clear ? .06 : .22;
          this.screenFlash = 0.36;
          this.screenFlashColor = '#ffe9a6';
          global.SFX.setBossMode(false);
          global.SFX.swordDomainCast();
          this.grantSpin('斩灭黑煞');
          this.showBanner(this.estate.trip?'封印已破 · 灵宝现世':'斩灭黑煞教主 · 禁地破阵！');
        } else if (this.killChargeCount >= KILLS_PER_SPIN) {
          this.killChargeCount = 0;
          this.grantSpin('掌天聚灵');
        }

        this.orbs.push({
          x: enemy.x, y: enemy.y - 6,
          vx: (Math.random() - 0.5) * 55, vy: -30 - Math.random() * 20,
          stones: Math.round(enemy.cfg.stones*(1+(this.estate.trip?.zone||0)*.55)), heal: enemy.isBoss ? 80 : 12, life: 14
        });
        if (this.player.lockedTarget === enemy) this.player.lockedTarget = null;
      }
    }

    damagePlayer(amount) {
      const p = this.player;
      if (this.gameOver||this.estate?.trip?.rewardPending) return;
      if (p.invulnTimer > 0) {
        if (p.perfectWindow > 0) this.triggerPerfectDodge(false);
        return;
      }

      let remain = amount;
      let absorbed = 0;
      if (p.shield > 0) {
        absorbed = Math.min(p.shield, remain);
        p.shield -= absorbed;
        remain -= absorbed;
      }

      p.lastHitTime = this.time;
      p.lastHitHpLoss = Math.min(p.hp,remain);
      p.lastHitShieldLoss = absorbed;
      p.lastHitRefunded = false;

      if (remain > 0) {
        p.hp = Math.max(0, p.hp - remain);
        p.hitFlash = 0.16;
        global.SFX.playerHurt();
        this.addShake(4.6);
        this.addPopup(p.x, p.y - 30, '-' + remain, '#ff6370', true);
      } else if (absorbed > 0) {
        this.addPopup(p.x, p.y - 30, '护盾 -' + absorbed, '#9bf2ff', false);
      }

      if (p.hp <= 0) {
        const hasDodgeReady = this.skills[2].dodgeTimers.some(t => t <= 0);
        if (hasDodgeReady) p.pendingDeathTimer = PERFECT_WINDOW;
        else this.triggerGameOver();
      }
    }

    triggerGameOver() {
      if(this.estate?.trip){this.estate.fall();return}
      this.finishRun(false);
    }

    addShake(mag) { this.shakeMag = Math.max(this.shakeMag, mag); }

    addPopup(x, y, text, color, big) {
      this.popups.push({
        x, y, vy: big ? -40 : -28, text, color,
        big: !!big, life: big ? 0.9 : 0.66, maxLife: big ? 0.9 : 0.66
      });
    }

    spawnBurst(x, y, color, count, speed) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = speed * (0.35 + Math.random() * 0.75);
        this.particles.push({
          x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
          size: Math.random() > 0.45 ? 3 : 2, color,
          life: 0.24 + Math.random() * 0.26, maxLife: 0.5
        });
      }
    }

    update(dt) {
      // 教学说明、抽出临时武器选择或查看二级掌天录期间：保持背景水流微动，战斗完整暂停！
      if (this.tutorialOpen) {
        this.map.update(dt * 0.5);
        this.renderWheelCanvas();
        this.renderWheelFlameCanvas(dt);
        return;
      }
      if (this.weaponPickPause || this.codexOpen) {
        this.renderWheelCanvas();
        this.renderWheelFlameCanvas(dt);
        return;
      }

      this.time += dt;
      if (this.bannerTimer > 0) {
        this.bannerTimer -= dt;
        if (this.bannerTimer <= 0) this.bannerEl.classList.remove('show');
      }
      if (this.popoutTimer > 0) {
        this.popoutTimer -= dt;
        if (this.popoutTimer <= 0) this.drawNamePillEl.classList.add('hidden');
      }

      if (this.hitstop > 0) {
        this.hitstop = Math.max(0, this.hitstop - dt);
        this.timeStopVisual = Math.max(0, this.timeStopVisual - dt);
        this.shakeMag = Math.max(0, this.shakeMag - dt * 14);
        this.screenFlash = Math.max(0, this.screenFlash - dt * 1.4);
        this.updateWheelVisualOnly(dt);
        this.syncHUD();
        return;
      }

      this.map.update(dt);
      this.shakeMag = Math.max(0, this.shakeMag - dt * 18);
      this.screenFlash = Math.max(0, this.screenFlash - dt * 1.6);

      if (!this.gameOver) {
        this.elapsed += dt;
        this.updateGuide(dt);
        this.impacts=this.impacts.filter(h=>this.elapsed-h.time<.17);
        if (this.player.pendingDeathTimer > 0) {
          this.player.pendingDeathTimer -= dt;
          if (this.player.pendingDeathTimer <= 0 && this.player.hp <= 0) {this.triggerGameOver();return}
        }
        if (!this.kit && this.tempWeapon.def) {
          this.tempWeapon.timer -= dt;
          if (this.tempWeapon.timer <= 0) {
            this.addPopup(this.player.x, this.player.y - 36, '化形飞剑归鞘', '#a8ded2', false);
            this.tempWeapon.def = null;
            this.tempWeapon.timer = 0;
          }
          this.syncWeaponActiveBar();
        }

        if(this.queued>0&&!this.wheel.spinning){this.queued--;this.triggerWheelSpin()}
        this.updateWheel(dt);
        if(this.weaponPickPause)return;
        if(this.gameOver)return;
        this.updatePlayer(dt);
        this.updateSkills(dt);
        this.updateEnemies(dt);
        this.updateProjectiles(dt);
        this.updateEffects(dt);
        this.updateOrbs(dt);
        if(this.estate?.trip)this.estate.tick(dt);else this.checkWaveProgress(dt);
      }

      this.updateParticlesAndUI(dt);
      this.updateCamera(dt);
    }

    updateWheelVisualOnly(dt) {
      const w = this.wheel;
      if (w.resonanceTimer > 0) w.resonanceTimer = Math.max(0, w.resonanceTimer - dt);
      if (w.spins > 0 && !w.spinning) {
        w.outerAngle += dt * 0.9;
        w.innerAngle -= dt * 1.3;
      }
    }

    updateWheel(dt) {
      const w = this.wheel;
      w.timeAccum += dt;
      if (w.timeAccum >= TIME_PER_SPIN) {
        w.timeAccum -= TIME_PER_SPIN;
        this.grantSpin('天时运转');
      }
      if (w.resonanceTimer > 0) w.resonanceTimer = Math.max(0, w.resonanceTimer - dt);

      if (w.spinning) {
        w.spinTimer -= dt;
        const speed = 19 * clamp(w.spinTimer / 0.46, 0.25, 1.25);
        w.outerAngle += speed * dt;
        w.innerAngle -= speed * 1.45 * dt;
        w.spinTickAccum += dt;
        if (w.spinTickAccum >= 0.075) {
          w.spinTickAccum = 0;
          global.SFX.wheelTick();
        }
        if (w.spinTimer <= 0) {
          w.spinning = false;
          this.resolveWheelResult();
        }
      } else if (w.spins > 0) {
        w.outerAngle += dt * 0.85;
        w.innerAngle -= dt * 1.25;
      }
    }

    updatePlayer(dt) {
      const p = this.player;
      p.invulnTimer = Math.max(0, p.invulnTimer - dt);
      p.perfectWindow = Math.max(0, p.perfectWindow - dt);
      p.perfectSpinCd = Math.max(0, p.perfectSpinCd - dt);
      p.hitFlash = Math.max(0, p.hitFlash - dt);
      p.swingTimer = Math.max(0, p.swingTimer - dt);
      p.castTimer = Math.max(0, p.castTimer - dt);
      p.basicCd = Math.max(0, p.basicCd - dt);

      p.moving = false;
      const moveSpeed = this.getMoveSpeed()*(this.estate.trip?.frozen ? .55 : 1);
      const joyMag = this.joy.active ? Math.hypot(this.joy.dx, this.joy.dy) : 0;

      if (joyMag > 0.12) {
        // 手机虚拟摇杆 360° 丝滑操控
        p.moveTarget = null;
        const speedMul = Math.min(1, joyMag * 1.15);
        const vx = (this.joy.dx / joyMag) * moveSpeed * speedMul * dt;
        const vy = (this.joy.dy / joyMag) * moveSpeed * speedMul * dt;
        const nx = p.x + vx;
        const ny = p.y + vy;
        if (isWalkable(nx, ny, p.radius)) { p.x = nx; p.y = ny; }
        else if (isWalkable(nx, p.y, p.radius)) { p.x = nx; }
        else if (isWalkable(p.x, ny, p.radius)) { p.y = ny; }
        else { const c = clampToWalkable(nx, ny, p.radius); p.x = c.x; p.y = c.y; }
        p.moving = true;
        p.walkPhase += dt * 12;
        if (Math.abs(this.joy.dx) > 0.15 && p.swingTimer <= 0) p.facing = this.joy.dx >= 0 ? 1 : -1;
      } else if (p.moveTarget) {
        const dx = p.moveTarget.x - p.x;
        const dy = p.moveTarget.y - p.y;
        const d = Math.hypot(dx, dy);
        if (d <= 4) {
          p.moveTarget = null;
        } else {
          const step = Math.min(d, moveSpeed * dt);
          const nx = p.x + (dx / d) * step;
          const ny = p.y + (dy / d) * step;
          if (isWalkable(nx, ny, p.radius)) { p.x = nx; p.y = ny; }
          else if (isWalkable(nx, p.y, p.radius)) { p.x = nx; }
          else if (isWalkable(p.x, ny, p.radius)) { p.y = ny; }
          else { const c = clampToWalkable(nx, ny, p.radius); p.x = c.x; p.y = c.y; p.moveTarget = null; }
          p.moving = true;
          p.walkPhase += dt * 12;
          if (Math.abs(dx) > 2 && p.swingTimer <= 0) p.facing = dx >= 0 ? 1 : -1;
        }
      }

      const hoverY = Math.sin(this.time * 3.8) * 3.2;
      let targetSwordX = p.x - p.facing * 14;
      let targetSwordY = p.y - 22 + hoverY;
      let targetSwordAng = p.facing > 0 ? -0.58 : Math.PI + 0.58;
      if (p.swingTimer > 0) {
        targetSwordX = p.x + Math.cos(p.swingAngle) * 16;
        targetSwordY = p.y - 16 + Math.sin(p.swingAngle) * 12;
        targetSwordAng = p.swingAngle;
      }
      const swordLerp = 1 - Math.exp(-15 * dt);
      p.swordX += (targetSwordX - p.swordX) * swordLerp;
      p.swordY += (targetSwordY - p.swordY) * swordLerp;
      p.swordAngle = targetSwordAng;

      // 临时元素剑悬浮粒子
      if (this.tempWeapon.def && Math.random() < 0.35) {
        this.particles.push({
          x: p.swordX + (Math.random() - 0.5) * 10,
          y: p.swordY + (Math.random() - 0.5) * 10,
          vx: (Math.random() - 0.5) * 16, vy: -14 - Math.random() * 14,
          size: 2, color: this.tempWeapon.def.color, life: 0.25, maxLife: 0.25
        });
      }

      if (p.basicCd <= 0) {
        const target = this.findBestTarget(this.getBasicRange());
        if (target) {
          this.fireBasicAttack(target);
          p.basicCd = this.getBasicInterval();
        }
      }

      this.pulseUltimate(dt);
      if (p.domainTimer > 0) {
        const dmgMul = this.getDamageMul()*(this.kit?1+this.rank[3]*.25:1);
        p.domainTimer = Math.max(0, p.domainTimer - dt);
        p.orbitAngle += dt * 5.8;
        p.domainTickTimer -= dt;
        p.domainShotTimer -= dt;

        if (p.domainTickTimer <= 0) {
          p.domainTickTimer = 0.28;
          for (let i = 0; i < this.enemies.length; i++) {
            const e = this.enemies[i];
            if (e.alive && dist(p.x, p.y, e.x, e.y) <= 72) {
              this.damageEnemy(e, Math.round(17 * dmgMul), 0.22, Math.atan2(e.y - p.y, e.x - p.x), 24, 0);
            }
          }
        }

        if (p.domainShotTimer <= 0) {
          const target = this.findBestTarget(310);
          if (target) {
            p.domainShotTimer = 0.25;
            const spawnAng = p.orbitAngle + Math.random() * 1.4;
            const sx = p.x + Math.cos(spawnAng) * 30;
            const sy = p.y - 8 + Math.sin(spawnAng) * 20;
            const ang = Math.atan2(target.y - sy, target.x - sx);
            this.projectiles.push({
              kind: 'homing_sword', x: sx, y: sy,
              vx: Math.cos(ang) * 340, vy: Math.sin(ang) * 340,
              angle: ang, target, radius: 9,
              damage: Math.round(32 * dmgMul), critChance: 0.25,
              pierce: false, hitSet: new Set(), life: 0.92, maxLife: 0.92, knockback: 28
            });
            global.SFX.basicSlash();
          } else p.domainShotTimer = 0.15;
        }
      } else if (p.shield > 0) {
        p.shield = Math.max(0, p.shield - dt * 2.2);
      }
    }

    updateSkills(dt) {
      for (let i = 0; i < this.skills.length; i++) {
        const sk = this.skills[i];
        if (sk.def.isDodge) {
          for (let c = 0; c < sk.dodgeTimers.length; c++) {
            if (sk.dodgeTimers[c] > 0) sk.dodgeTimers[c] = Math.max(0, sk.dodgeTimers[c] - dt);
          }
        } else if (sk.cd > 0) {
          sk.cd = Math.max(0, sk.cd - dt);
        }
      }
    }

    updateEnemies(dt) {
      const p = this.player;
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (!e.alive) continue;

        e.hitFlash = Math.max(0, e.hitFlash - dt);
        e.bobPhase += dt * 4.5;
        e.attackCd = Math.max(0, e.attackCd - dt);
        e.slowTimer = Math.max(0, e.slowTimer - dt);

        // 灼烧持续伤
        if (e.burnTimer > 0) {
          e.burnTimer -= dt;
          e.burnTick -= dt;
          if (Math.random() < 0.35) {
            this.particles.push({ x: e.x + (Math.random() - 0.5) * 10, y: e.y - 12, vx: 0, vy: -22, size: 2, color: '#ff8a3b', life: 0.22, maxLife: 0.22 });
          }
          if (e.burnTick <= 0) {
            e.burnTick = 0.45;
            this.damageEnemy(e, Math.round(9 * this.getDamageMul()), 0.05, 0, 0, 0);
            if (!e.alive) continue;
          }
        }

        if (Math.abs(e.vx) > 1 || Math.abs(e.vy) > 1) {
          const nx = e.x + e.vx * dt;
          const ny = e.y + e.vy * dt;
          if (isWalkable(nx, ny, e.cfg.radius * 0.8)) { e.x = nx; e.y = ny; }
          e.vx *= Math.pow(0.06, dt);
          e.vy *= Math.pow(0.06, dt);
        }

        if(e.opening>0){e.opening-=dt;continue}
        if (e.stunTimer > 0) { e.stunTimer -= dt; continue; }

        const dx = p.x - e.x, dy = p.y - e.y;
        const d = Math.hypot(dx, dy) || 0.001;
        const slowMul = e.slowTimer > 0 ? 0.55 : 1;

        if (e.state === 'chase') {
          e.facing = dx >= 0 ? 1 : -1;
          let moveDir = 1;
          if (e.type === 'torch_wraith' && d < e.cfg.preferredDist - 24) moveDir = -0.65;
          else if (e.type === 'torch_wraith' && d < e.cfg.preferredDist + 16) moveDir = 0;

          if (moveDir !== 0 && d > e.cfg.radius + p.radius + 4) {
            const sp = e.cfg.speed * slowMul * moveDir;
            const nx = e.x + (dx / d) * sp * dt;
            const ny = e.y + (dy / d) * sp * dt;
            if (isWalkable(nx, ny, e.cfg.radius * 0.8)) { e.x = nx; e.y = ny; }
            else if (isWalkable(nx, e.y, e.cfg.radius * 0.8)) { e.x = nx; }
            else if (isWalkable(e.x, ny, e.cfg.radius * 0.8)) { e.y = ny; }
          }

          if (d <= e.cfg.attackRange && e.attackCd <= 0) {
            e.state = 'windup';
            if(e.region!==undefined){Duels.begin(this,e)}else if (e.isBoss) {
              // Boss 轮流施放三大超大范围技能：幽冥巨环 / 十方血刃光束 / 九幽星陨阵
              const skills = ['boss_ring', 'boss_cross', 'boss_meteors'];
              const finalStorm=this.wave>=6&&e.hp<=e.maxHp*.2&&!e.stormUsed;
              const chosen = finalStorm?'boss_meteors':skills[e.bossSkillIdx % skills.length];
              if(finalStorm)e.stormUsed=true;
              e.bossSkillIdx += 1;
              e.bossActiveSkill = chosen;
              const speedMul = this.wave>=6&&e.hp<=e.maxHp*.2?.78:e.phase2?.86:1;
              e.ringRadius=e.phase2?156:138;
              if (chosen === 'boss_ring') {
                e.stateTimer = 1.12 * speedMul;
                e.windupMax = e.stateTimer;
                this.addPopup(e.x, e.y - 54, '幽冥血煞环！', '#e19cff', true);
              } else if (chosen === 'boss_cross') {
                e.stateTimer = 1.05 * speedMul;
                e.windupMax = e.stateTimer;
                e.telegraphAngle = (e.bossSkillIdx % 2 === 0) ? Math.PI / 4 : 0;
                this.addPopup(e.x, e.y - 54, '十方黑煞刃！', '#ff7a98', true);
              } else {
                e.stateTimer = 0.98 * speedMul;
                e.windupMax = e.stateTimer;
                const zones = [{ x: p.x, y: p.y, r: 58 }];
                const extra = e.phase2 ? 6 : 4;
                for (let k = 0; k < extra; k++) {
                  const a = (k / extra) * Math.PI * 2 + Math.random() * 0.5;
                  const distR = 80 + Math.random() * 145;
                  const c = clampToWalkable(e.x + Math.cos(a) * distR, e.y + Math.sin(a) * distR, 14);
                  zones.push({ x: c.x, y: c.y, r: 56 });
                }
                if(finalStorm){
                  e.stateTimer=e.windupMax=1.55;
                  this.showBanner('终式 · 九星坠地');
                  zones.length=1;
                  for(let k=0;k<8;k++){
                    const a=k*Math.PI/4;
                    zones.push({x:p.x+Math.cos(a)*145,y:p.y+Math.sin(a)*145,r:51});
                  }
                }
                e.bossZones = zones;
                this.addPopup(e.x, e.y - 54, '九幽魔陨！', '#ff9b66', true);
              }
            } else {
              e.stateTimer = e.cfg.windup;
              e.telegraphAngle = Math.atan2(dy, dx);
            }
          }
        } else if (e.state === 'windup') {
          e.stateTimer -= dt;
          if (e.stateTimer <= 0) this.executeEnemyAttack(e);
        } else if (e.state === 'dash') {
          e.stateTimer -= dt;
          const nx = e.x + Math.cos(e.telegraphAngle) * 260 * dt;
          const ny = e.y + Math.sin(e.telegraphAngle) * 260 * dt;
          if (isWalkable(nx, ny, e.cfg.radius * 0.7)) { e.x = nx; e.y = ny; }
          if (!e.dashHit && dist(e.x, e.y, p.x, p.y) <= e.cfg.radius + p.radius + 9) {
            e.dashHit = true;
            this.damagePlayer(e.cfg.damage);
          }
          if (e.stateTimer <= 0) { e.state = 'chase'; e.attackCd = e.cfg.attackCd; }
        }

        for (let j = i + 1; j < this.enemies.length; j++) {
          const o = this.enemies[j];
          if (!o.alive) continue;
          const ox = o.x - e.x, oy = o.y - e.y;
          const od = Math.hypot(ox, oy) || 0.01;
          const minD = e.cfg.radius + o.cfg.radius;
          if (od < minD) {
            const push = (minD - od) * 0.35;
            const px = (ox / od) * push, py = (oy / od) * push;
            if (isWalkable(e.x - px, e.y - py, e.cfg.radius * 0.7)) { e.x -= px; e.y -= py; }
            if (isWalkable(o.x + px, o.y + py, o.cfg.radius * 0.7)) { o.x += px; o.y += py; }
          }
        }
      }
      this.enemies = this.enemies.filter(e => e.alive);
    }

    executeEnemyAttack(e) {
      if(e.cast)return Duels.resolve(this,e);
      const p = this.player;
      if (e.type === 'shadow_blade') {
        e.state = 'dash'; e.stateTimer = 0.24; e.dashHit = false;
        this.spawnBurst(e.x, e.y - 8, '#6bf5e4', 7, 60);
      } else if (e.type === 'torch_wraith') {
        const baseAng = e.telegraphAngle;
        [-0.24, 0, 0.24].forEach(off => {
          const a = baseAng + off;
          this.enemyProjectiles.push({
            x: e.x + Math.cos(a) * 12, y: e.y - 12 + Math.sin(a) * 12,
            vx: Math.cos(a) * 165, vy: Math.sin(a) * 165,
            radius: 6, damage: e.cfg.damage, life: 2.2
          });
        });
        this.spawnBurst(e.x, e.y - 14, '#ff8d3b', 8, 52);
        e.state = 'chase'; e.attackCd = e.cfg.attackCd;
      } else if (e.type === 'stone_sentinel') {
        this.effects.push({ kind: 'enemy_slam_ring', x: e.x, y: e.y, radius: e.cfg.slamRadius, timer: 0.32, maxTimer: 0.32 });
        this.addShake(4.0);
        this.spawnBurst(e.x, e.y, '#ff7369', 12, 86);
        if (dist(e.x, e.y, p.x, p.y) <= e.cfg.slamRadius) this.damagePlayer(e.cfg.damage);
        e.state = 'chase'; e.attackCd = e.cfg.attackCd;
      } else if (e.isBoss) {
        const sk = e.bossActiveSkill;
        const dmgScale = (e.phase2 ? 1.15 : 1.0)*(1+(e.region||0)*.15);
        global.SFX.bossBlast();

        if (sk === 'boss_ring') {
          const rad = e.ringRadius||138;
          this.effects.push({ kind: 'boss_nova_ring', x: e.x, y: e.y, radius: rad, timer: 0.48, maxTimer: 0.48 });
          this.addShake(7.8);
          this.screenFlash = 0.24;
          this.screenFlashColor = '#d48cff';
          this.spawnBurst(e.x, e.y, '#c77dff', 26, 150);
          this.spawnBurst(e.x, e.y, '#ff5978', 18, 125);
          if (dist(e.x, e.y, p.x, p.y) <= rad) {
            this.damagePlayer(Math.round(56 * dmgScale));
          }
        } else if (sk === 'boss_cross') {
          this.effects.push({
            kind: 'boss_cross_beam', x: e.x, y: e.y,
            angle: e.telegraphAngle, len: 380, halfW: 18,
            timer: 0.44, maxTimer: 0.44
          });
          this.addShake(7.0);
          this.screenFlash = 0.22;
          this.screenFlashColor = '#ff8aa6';
          if (this.pointInBossCross(p.x, p.y, e.x, e.y, e.telegraphAngle, 380, 19)) {
            this.damagePlayer(Math.round(48 * dmgScale));
          }
        } else if (sk === 'boss_meteors' && e.bossZones) {
          let hitPlayer = false;
          e.bossZones.forEach(z => {
            this.effects.push({ kind: 'boss_meteor_impact', x: z.x, y: z.y, radius: z.r, timer: 0.45, maxTimer: 0.45 });
            this.spawnBurst(z.x, z.y, '#ff7847', 14, 105);
            this.spawnBurst(z.x, z.y, '#c27dff', 10, 88);
            if (!hitPlayer && dist(z.x, z.y, p.x, p.y) <= z.r) {
              hitPlayer = true;
              this.damagePlayer(Math.round(44 * dmgScale));
            }
          });
          this.addShake(7.2);
          e.bossZones = null;
        }
        e.state = 'chase';
        e.bossActiveSkill = null;
        const final=this.wave>=6&&e.hp<=e.maxHp*.2;
        if(e.bossSkillIdx%3===0){
          e.opening=2;e.attackCd=2.3;
          this.showBanner('破绽 · 伤害提升 35%');
        }else e.attackCd=final?.35:this.wave>=4&&e.phase2?.6:e.phase2?1.32:1.85;
      }
    }

    updateProjectiles(dt) {
      const p = this.player;
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i];
        pr.life -= dt;
        if (pr.life <= 0) { this.projectiles.splice(i, 1); continue; }

        if (pr.kind === 'homing_sword' && pr.target && pr.target.alive) {
          const desired = Math.atan2(pr.target.y - 8 - pr.y, pr.target.x - pr.x);
          let diff = desired - pr.angle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          pr.angle += clamp(diff, -8 * dt, 8 * dt);
          pr.vx = Math.cos(pr.angle) * 375;
          pr.vy = Math.sin(pr.angle) * 375;
        }

        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;

        // 丰富的弹道粒子拖尾（根据普攻强化/临时元素武器变化）
        if (Math.random() < 0.6) {
          let trailCol = '#7dffc9';
          if (pr.kind === 'fire_orb' || pr.kind === 'flame_wave' || pr.fireLv > 0) trailCol = '#ff9842';
          else if (pr.kind === 'thunder_spear' || pr.thunderProc) trailCol = '#c3a3ff';
          else if (pr.kind === 'ice_lance' || pr.kind === 'ice_shard') trailCol = '#8cf4ff';
          else if (pr.kind === 'void_arc') trailCol = '#ff6aa0';
          else if (pr.kind === 'homing_sword' || pr.splitLv >= 1) trailCol = '#ffe88a';

          this.particles.push({
            x: pr.x, y: pr.y,
            vx: -pr.vx * 0.08 + (Math.random() - 0.5) * 18,
            vy: -pr.vy * 0.08 + (Math.random() - 0.5) * 18,
            size: pr.fireLv > 0 || pr.kind === 'flame_wave' ? 3 : 2,
            color: trailCol, life: 0.17, maxLife: 0.17
          });
        }

        for (let j = 0; j < this.enemies.length; j++) {
          const e = this.enemies[j];
          if (!e.alive || pr.hitSet.has(e.id)) continue;
          if (dist(pr.x, pr.y, e.x, e.y - 8) <= pr.radius + e.cfg.radius) {
            pr.hitSet.add(e.id);
            if(pr.element==='frost')e.slowTimer=2.6;
            if(pr.element==='flame')e.burnTimer=2.4;
            const stunFromThunderWeapon = pr.weaponKind === 'elem_thunder' && Math.random() < 0.25 ? 0.45 : 0;
            this.damageEnemy(e, pr.damage, pr.critChance, pr.angle, pr.knockback, stunFromThunderWeapon);

            if (pr.isBasic) {
              if(pr.splitLv>=4&&!pr.forked){
                pr.forked=true;
                for(const offset of [-.58,.58]){
                  const a=pr.angle+offset;
                  this.projectiles.push({kind:'basic_bolt',x:e.x,y:e.y-10,angle:a,vx:320*Math.cos(a),vy:320*Math.sin(a),damage:Math.ceil(pr.damage*.55),radius:7,life:.32,maxLife:.32,hitSet:new Set([e.id]),pierce:false,knockback:5});
                }
              }
              // 1. 吸灵剑锋：从敌人身上抽出青色灵丝回流至主角护盾！
              const leechLv = pr.leechLv || this.getStack('basic_leech');
              if (leechLv > 0) {
                const shieldAmt = 2 + leechLv * 2 + (this.getStack('vitality')?3:0);
                this.siphonWisps.push({ x: e.x, y: e.y - 10, shield: shieldAmt, life: 0.55 });
              }

              // 2. 雷纹附刃 / 九霄紫雷剑：落小雷 + 连锁电弧！
              if (pr.thunderProc) {
                const tLv = Math.max(1, this.getStack('basic_thunder'));
                const tDmg = Math.round((18 + tLv * 8) * this.getDamageMul());
                this.effects.push({ kind: 'mini_thunder', x: e.x, y: e.y, radius: 38, timer: 0.26, maxTimer: 0.26 });
                if(e.alive)this.damageEnemy(e,tDmg,.14,pr.angle,0,0);
                this.triggerChainLightning(e, pr.chainCount || 2, Math.round(tDmg * 0.78), pr.angle);
              }

              // 3. 焚火剑意 / 南明离火剑：炎莲爆裂 + 灼烧！
              if (pr.fireLv > 0) {
                const fDmg = Math.round((14 + pr.fireLv * 8) * this.getDamageMul());
                this.effects.push({ kind: 'fire_lotus', x: e.x, y: e.y, radius: 44, timer: 0.26, maxTimer: 0.26 });
                this.spawnBurst(e.x, e.y - 8, '#ff8e3c', 10, 76);
                this.enemies.forEach(ne => {
                  if (ne.alive && dist(e.x, e.y, ne.x, ne.y) <= 46) {
                    ne.burnTimer = 2.4;
                    if (ne.id !== e.id) this.damageEnemy(ne, fDmg, 0.14, pr.angle, 24, 0);
                  }
                });
              }

              // 4. 玄冰霜华剑：碎裂 4 枚冰棱 + 迟缓 + 护盾
              if (pr.weaponKind === 'elem_ice') {
                e.slowTimer = 2.2;
                p.shield = Math.min(220, p.shield + 5);
                for (let k = 0; k < 4; k++) {
                  const sa = pr.angle + (k - 1.5) * 0.65 + 0.3;
                  this.projectiles.push({
                    kind: 'ice_shard', x: e.x, y: e.y - 8,
                    vx: Math.cos(sa) * 260, vy: Math.sin(sa) * 260,
                    angle: sa, radius: 6, damage: Math.round(12 * this.getDamageMul()),
                    critChance: 0.15, pierce: false, hitSet: new Set([e.id]),
                    life: 0.28, maxLife: 0.28, knockback: 14
                  });
                }
              }

              // 5. 噬魂幽冥剑：命中回血 +4
              if (pr.weaponKind === 'upgrade_void' && p.hp < p.maxHp) {
                p.hp = Math.min(p.maxHp, p.hp + 4);
              }
            }

            if (!pr.pierce) { this.projectiles.splice(i, 1); break; }
          }
        }
      }

      for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
        const ep = this.enemyProjectiles[i];
        ep.life -= dt;
        ep.x += ep.vx * dt; ep.y += ep.vy * dt;
        if (Math.random() < 0.45) {
          this.particles.push({ x: ep.x, y: ep.y, vx: (Math.random() - 0.5) * 16, vy: -10, size: 2, color: '#ff953d', life: 0.18, maxLife: 0.18 });
        }
        if (dist(ep.x, ep.y, p.x, p.y - 8) <= ep.radius + p.radius) {
          if (p.invulnTimer > 0) {
            if (p.perfectWindow > 0) this.triggerPerfectDodge(false);
          } else {
            this.damagePlayer(ep.damage);
            this.spawnBurst(ep.x, ep.y, '#ff8b38', 7, 50);
            this.enemyProjectiles.splice(i, 1);
          }
          continue;
        }
        if (ep.life <= 0) this.enemyProjectiles.splice(i, 1);
      }
    }

    updateEffects(dt) {
      for (let i = this.effects.length - 1; i >= 0; i--) {
        const ef = this.effects[i];
        ef.timer -= dt;
        if (ef.timer <= 0) {
          if (ef.kind === 'talisman_mine') {
            global.SFX.talismanBlast();
            this.addShake(3.0);
            this.spawnBurst(ef.x, ef.y, '#ffdf78', 16, 100);
            this.effects.push({ kind: 'blast_ring', x: ef.x, y: ef.y, radius: ef.radius, timer: 0.28, maxTimer: 0.28 });
            this.enemies.forEach(e => {
              if (e.alive && dist(ef.x, ef.y, e.x, e.y) <= ef.radius + e.cfg.radius) {
                e.slowTimer = 1.5;
                this.damageEnemy(e, ef.damage, 0.22, Math.atan2(e.y - ef.y, e.x - ef.x), 80, 0);
              }
            });
          } else if (ef.kind === 'thunder_charge') {
            global.SFX.thunderStrike();
            this.hitstop = Math.max(this.hitstop, 0.048);
            this.addShake(6.2);
            this.screenFlash = 0.26;
            this.screenFlashColor = '#d2e9ff';
            this.spawnBurst(ef.x, ef.y, '#99f3ff', 22, 126);
            this.spawnBurst(ef.x, ef.y, '#c79eff', 12, 92);
            this.effects.push({ kind: 'thunder_bolt', x: ef.x, y: ef.y, radius: ef.radius, timer: 0.44, maxTimer: 0.44 });
            this.enemies.forEach(e => {
              if (e.alive && dist(ef.x, ef.y, e.x, e.y) <= ef.radius + e.cfg.radius) {
                this.damageEnemy(e, ef.damage, 0.28, Math.atan2(e.y - ef.y, e.x - ef.x), 68, 1.1);
              }
            });
          }
          this.effects.splice(i, 1);
        }
      }

      // 连锁电弧衰减
      for (let i = this.chainArcs.length - 1; i >= 0; i--) {
        this.chainArcs[i].life -= dt;
        if (this.chainArcs[i].life <= 0) this.chainArcs.splice(i, 1);
      }

      // 吸灵回流光丝飞向主角
      const p = this.player;
      for (let i = this.siphonWisps.length - 1; i >= 0; i--) {
        const w = this.siphonWisps[i];
        w.life -= dt;
        const d = dist(w.x, w.y, p.x, p.y - 12) || 1;
        const sp = 360 * dt;
        w.x += ((p.x - w.x) / d) * sp;
        w.y += ((p.y - 12 - w.y) / d) * sp;
        if (d < 12 || w.life <= 0) {
          p.shield = Math.min(200, p.shield + w.shield);
          this.siphonWisps.splice(i, 1);
        }
      }
    }

    updateOrbs(dt) {
      const p = this.player;
      for (let i = this.orbs.length - 1; i >= 0; i--) {
        const o = this.orbs[i];
        o.life -= dt;
        const d = dist(o.x, o.y, p.x, p.y - 8);
        if (d < 92) {
          const pull = 280 * dt;
          o.x += ((p.x - o.x) / Math.max(1, d)) * pull;
          o.y += ((p.y - 8 - o.y) / Math.max(1, d)) * pull;
        } else {
          o.x += o.vx * dt; o.y += o.vy * dt;
          o.vx *= 0.9; o.vy *= 0.9;
        }
        if (d < 15) {
          this.stones += o.stones;
          if (p.hp < p.maxHp) {
            const healed = Math.min(o.heal, p.maxHp - p.hp);
            p.hp += healed;
            this.addPopup(p.x, p.y - 28, '+' + healed, '#79ffba', false);
          }
          this.orbs.splice(i, 1);
        } else if (o.life <= 0) this.orbs.splice(i, 1);
      }
    }

    checkWaveProgress(dt) {
      if(this.gameOver||this.player.hp<=0||this.weaponPickPause)return;
      if (this.enemies.length === 0) {
        if (this.waveClearDelay <= 0) {
          this.waveClearDelay = 1.65;
          this.showBanner(`第 ${this.wave} 波清剿完毕`);
        } else {
          this.waveClearDelay -= dt;
          if (this.waveClearDelay <= 0) {
            if(this.wave===6){if(this.wheel.spinning||this.queued){this.waveClearDelay=.1;return}this.finishRun(true);return}
            this.spawnWave(this.wave + 1);
            if(this.wave%2===0)return;
            this.showBanner(`第 ${this.wave} 波 · 阴煞来袭`);
          }
        }
      }
    }

    updateParticlesAndUI(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.life -= dt;
        pt.x += pt.vx * dt; pt.y += pt.vy * dt;
        pt.vx *= 0.94; pt.vy *= 0.94;
        if (pt.life <= 0) this.particles.splice(i, 1);
      }
      for (let i = this.popups.length - 1; i >= 0; i--) {
        const pop = this.popups[i];
        pop.life -= dt;
        pop.y += pop.vy * dt;
        pop.vy *= 0.93;
        if (pop.life <= 0) this.popups.splice(i, 1);
      }
      for (let i = this.moveMarkers.length - 1; i >= 0; i--) {
        const m = this.moveMarkers[i];
        m.life -= dt;
        m.r = m.maxR * (1 - m.life / m.maxLife);
        if (m.life <= 0) this.moveMarkers.splice(i, 1);
      }
      for (let i = this.afterimages.length - 1; i >= 0; i--) {
        this.afterimages[i].life -= dt;
        if (this.afterimages[i].life <= 0) this.afterimages.splice(i, 1);
      }
      this.syncHUD();
    }

    updateCamera(dt) {
      const p = this.player;
      const halfW = this.viewW / 2;
      const halfH = this.viewH / 2;
      const targetX = clamp(p.x, halfW, Math.max(halfW, WORLD_W - halfW));
      const targetY = clamp(p.y - 26, halfH, Math.max(halfH, WORLD_H - halfH));
      const lerp = 1 - Math.exp(-7.5 * dt);
      this.cam.x += (targetX - this.cam.x) * lerp;
      this.cam.y += (targetY - this.cam.y) * lerp;
    }

    formatTime(sec) {
      const s = Math.floor(sec);
      return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
    }

    syncHUD() {
      const p = this.player;
      const boss = this.enemies.find(e => e.alive && e.isBoss);
      if (this.bossHudEl) {
        if (boss) {
          this.bossHudEl.classList.remove('hidden');document.getElementById('boss-sub').textContent=this.estate.trip?Regions.list[this.estate.trip.zone].name:'越国魔道';
          this.bossNameEl.textContent=boss.opening>0?'破绽 · 易伤 35%':this.wave>=6&&boss.hp<=boss.maxHp*.2?'血凝煞尊 · 狂暴':boss.cfg.name;
          const bpct = clamp((boss.hp / boss.maxHp) * 100, 0, 100);
          this.bossHpFillEl.style.width = bpct.toFixed(1) + '%';
          this.bossHpFillEl.classList.toggle('phase2', !!boss.phase2);
          this.bossHpTextEl.textContent = `${Math.max(0, Math.ceil(boss.hp))} / ${boss.maxHp}`;
          this.bossPhaseBadgeEl.classList.toggle('hidden', !boss.phase2);
        } else {
          this.bossHudEl.classList.add('hidden');
        }
      }

      this.hudWave.textContent = this.wave<=6?'试炼 '+this.wave+' / 6':'无尽 · '+this.wave+' 波';
      this.hudTimer.textContent = this.formatTime(this.elapsed);
      this.hudObjective.textContent = this.enemies.length > 0 ? `余孽尚存 ${this.enemies.length}` : '灵雾聚拢中...';
      this.hudKillCharge.textContent = `蓄卦 ${this.killChargeCount}/${KILLS_PER_SPIN}`;

      const hpPct = clamp((p.hp / p.maxHp) * 100, 0, 100);
      const shieldPct = clamp((p.shield / p.maxHp) * 100, 0, 100);
      this.hpFill.style.width = hpPct.toFixed(1) + '%';
      this.hpFill.classList.toggle('low', hpPct < 30);
      this.shieldFill.style.width = shieldPct.toFixed(1) + '%';
      this.hpText.textContent = p.shield >= 1
        ? `${Math.ceil(p.hp)} (+${Math.ceil(p.shield)}) / ${p.maxHp}`
        : `${Math.ceil(p.hp)} / ${p.maxHp}`;

      this.hudStones.textContent = String(this.stones);
      if(this.estate?.trip)this.estate.hud();
      this.hudKills.textContent = `斩魔 ${this.kills}`;

      for (let i = 0; i < this.skills.length; i++) {
        const sk = this.skills[i];
        const el = this.skillEls[i];
        if (sk.def.isDodge) {
          const timers = sk.dodgeTimers;
          let readyCount = 0;
          let soonest = Infinity;
          for (let c = 0; c < timers.length; c++) {
            if (timers[c] <= 0) readyCount++;
            else if (timers[c] < soonest) soonest = timers[c];
          }
          if (el.charges) el.charges.textContent = String(readyCount);
          const locked = readyCount === 0;
          const deg = locked ? (soonest / this.getDodgeCd()) * 360 : 0;
          el.slot.classList.toggle('on-cd', locked);
          el.mask.style.setProperty('--cd-deg', deg.toFixed(0) + 'deg');
          el.num.textContent = locked ? soonest.toFixed(1) : '';
          if (el.pips) {
            const dots = el.pips.children;
            for (let c = 0; c < dots.length; c++) dots[c].classList.toggle('ready', timers[c] <= 0);
          }
        } else {
          const onCd = sk.cd > 0;
          const baseCd = this.getSkillCd(sk.def.cd);
          const deg = onCd ? clamp(sk.cd / baseCd, 0, 1) * 360 : 0;
          el.slot.classList.toggle('on-cd', onCd);
          el.mask.style.setProperty('--cd-deg', deg.toFixed(0) + 'deg');
          el.num.textContent = onCd ? sk.cd.toFixed(1) : '';
        }
        el.slot.classList.toggle('active-glow', i === 3 && p.domainTimer > 0);
      }

      const w = this.wheel;
      this.wheelSpinsEl.textContent = String(w.spins);
      // 递进亮起等级：0暗 -> 1亮 -> 2~3强辉 -> 4炙金 -> >=5 烈焰燃烧！
      const lvClass = w.spins >= 5 ? 'ready-fire'
        : (w.spins >= 4 ? 'ready-lv3' : (w.spins >= 2 ? 'ready-lv2' : (w.spins >= 1 ? 'ready-lv1' : 'ready-lv0')));
      this.wheelBtnEl.classList.remove('ready-lv0', 'ready-lv1', 'ready-lv2', 'ready-lv3', 'ready-fire');
      this.wheelBtnEl.classList.add(lvClass);
      document.getElementById('btn-five').hidden=w.spins<5||w.spinning||!!this.queued;
      this.wheelBtnEl.classList.toggle('spinning', w.spinning);
      this.wheelBtnEl.classList.toggle('resonating', w.resonanceTimer > 0);
      const timeDeg = (w.timeAccum / TIME_PER_SPIN) * 360;
      this.wheelTimerRingEl.style.setProperty('--time-deg', timeDeg.toFixed(0) + 'deg');
      this.renderWheelCanvas();
      this.renderWheelFlameCanvas(0.016);
    }

    // 命盘背后递进灵辉与 5 次以上未抽燃起的像素烈焰！
    renderWheelFlameCanvas(dt) {
      const ctx = this.wheelFlameCtx;
      if (!ctx) return;
      const cw = 150, ch = 150;
      const cx = 75, cy = 84;
      const spins = this.wheel.spins;
      ctx.clearRect(0, 0, cw, ch);
      if (spins <= 0 && !this.wheel.spinning && this.wheel.resonanceTimer <= 0) return;

      const t = this.time;
      // 1~4 次：随次数递增的扩散金翠光环与旋转灵星
      const intensity = Math.min(5, Math.max(spins, this.wheel.resonanceTimer > 0 ? 3 : 1));
      const baseR = 44 + intensity * 4 + Math.sin(t * (3.5 + intensity)) * 3;
      const glow = ctx.createRadialGradient(cx, cy, 24, cx, cy, baseR + 18);
      if (spins >= 5) {
        glow.addColorStop(0, 'rgba(255, 198, 66, 0.72)');
        glow.addColorStop(0.55, 'rgba(255, 86, 26, 0.48)');
        glow.addColorStop(1, 'rgba(255, 36, 12, 0)');
      } else if (spins >= 3) {
        glow.addColorStop(0, 'rgba(255, 224, 108, 0.65)');
        glow.addColorStop(0.55, 'rgba(114, 255, 198, 0.34)');
        glow.addColorStop(1, 'rgba(114, 255, 198, 0)');
      } else {
        glow.addColorStop(0, 'rgba(124, 255, 204, 0.52)');
        glow.addColorStop(0.6, 'rgba(255, 226, 128, 0.2)');
        glow.addColorStop(1, 'rgba(124, 255, 204, 0)');
      }
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, cw, ch);

      // 旋转扩散灵点（随次数增多而变密、变亮）
      const sparkCount = Math.min(18, 4 + spins * 3);
      for (let i = 0; i < sparkCount; i++) {
        const a = t * (1.8 + intensity * 0.45) + (i / sparkCount) * Math.PI * 2;
        const rr = 41 + intensity * 2.4 + Math.sin(t * 5 + i * 1.7) * 3;
        const sx = Math.round(cx + Math.cos(a) * rr);
        const sy = Math.round(cy + Math.sin(a) * rr);
        ctx.fillStyle = spins >= 5 ? (i % 2 === 0 ? '#ffd859' : '#ff6a26') : (i % 2 === 0 ? '#96ffd2' : '#ffe682');
        const sz = spins >= 3 ? 4 : 3;
        ctx.fillRect(sx - 1, sy - 1, sz, sz);
      }

      // >=5 次未抽：熊熊升腾的像素火焰舌与飞溅火星！
      if (spins >= 5) {
        const fireScale = Math.min(1.35, 1 + (spins - 5) * 0.12);
        for (let i = 0; i < this.wheelFlames.length; i++) {
          const f = this.wheelFlames[i];
          f.life -= dt * f.speed * 1.35;
          f.yOff += f.vy * dt * fireScale;
          if (f.life <= 0) {
            f.life = 0.7 + Math.random() * 0.45;
            // 火焰从命盘圆周与底部边缘向上窜起
            f.angle = -Math.PI * 0.1 + Math.random() * (Math.PI * 1.2);
            f.r = 32 + Math.random() * 14;
            f.yOff = 0;
            f.vy = 36 + Math.random() * 44;
            f.size = 4 + Math.floor(Math.random() * 5);
          }
          const fx = Math.round(cx + Math.cos(f.angle) * f.r + Math.sin(t * 14 + i) * 3);
          const fy = Math.round(cy - Math.abs(Math.sin(f.angle)) * 18 - f.yOff);
          const lifePct = clamp(f.life, 0, 1);
          const sz = Math.max(2, Math.round(f.size * lifePct * fireScale));

          if (lifePct > 0.72) ctx.fillStyle = '#fff3b0';
          else if (lifePct > 0.45) ctx.fillStyle = '#ffae2b';
          else if (lifePct > 0.22) ctx.fillStyle = '#ff541f';
          else ctx.fillStyle = '#b81d1d';

          ctx.globalAlpha = clamp(lifePct * 1.25, 0, 0.95);
          ctx.fillRect(fx - Math.floor(sz / 2), fy - Math.floor(sz / 2), sz, sz);
        }
        ctx.globalAlpha = 1;
      }
    }

    renderWheelCanvas() {
      const ctx = this.wheelCtx;
      const cx = 48, cy = 48;
      const w = this.wheel;
      const lit = w.spins > 0 || w.spinning || w.resonanceTimer > 0;

      ctx.clearRect(0, 0, 96, 96);

      ctx.strokeStyle = lit ? 'rgba(134, 245, 206, 0.45)' : 'rgba(96, 134, 138, 0.28)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cx, cy, 40, 0, Math.PI * 2); ctx.stroke();

      ctx.strokeStyle = lit ? 'rgba(255, 224, 128, 0.35)' : 'rgba(96, 134, 138, 0.2)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(cx, cy, 25, 0, Math.PI * 2); ctx.stroke();

      const pts = [];
      for (let i = 0; i < 8; i++) {
        const a = w.outerAngle + (i / 8) * Math.PI * 2 - Math.PI / 2;
        pts.push({ x: cx + Math.cos(a) * 36, y: cy + Math.sin(a) * 36, node: WHEEL_NODES[i] });
      }

      if (w.spinning) {
        const flashA = Math.floor(this.time * 28) % 8;
        const flashB = (flashA + 3) % 8;
        const flashC = (flashA + 5) % 8;
        ctx.strokeStyle = 'rgba(148, 255, 218, 0.78)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(pts[flashA].x, pts[flashA].y);
        ctx.lineTo(pts[flashB].x, pts[flashB].y);
        ctx.lineTo(pts[flashC].x, pts[flashC].y);
        ctx.closePath(); ctx.stroke();
      } else if (w.resonanceTimer > 0 && w.matchedNodes.length >= 3) {
        const alpha = clamp(w.resonanceTimer / 0.55, 0, 1);
        const m0 = pts[w.matchedNodes[0]], m1 = pts[w.matchedNodes[1]], m2 = pts[w.matchedNodes[2]];
        ctx.fillStyle = w.resonanceColor;
        ctx.globalAlpha = 0.22 * alpha;
        ctx.beginPath(); ctx.moveTo(m0.x, m0.y); ctx.lineTo(m1.x, m1.y); ctx.lineTo(m2.x, m2.y); ctx.closePath(); ctx.fill();

        ctx.globalAlpha = 0.95 * alpha;
        ctx.strokeStyle = w.resonanceColor; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(m0.x, m0.y); ctx.lineTo(m1.x, m1.y); ctx.lineTo(m2.x, m2.y); ctx.closePath(); ctx.stroke();

        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(m0.x, m0.y); ctx.lineTo(m1.x, m1.y); ctx.lineTo(m2.x, m2.y); ctx.closePath(); ctx.stroke();
        ctx.globalAlpha = 1;
      } else if (w.spins > 0) {
        const pulse = 0.2 + Math.sin(this.time * 4.5) * 0.14;
        ctx.strokeStyle = `rgba(255, 228, 128, ${pulse})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); ctx.lineTo(pts[3].x, pts[3].y); ctx.lineTo(pts[6].x, pts[6].y); ctx.closePath(); ctx.stroke();
      }

      for (let i = 0; i < pts.length; i++) {
        const pt = pts[i];
        const isMatched = w.resonanceTimer > 0 && w.matchedNodes.includes(i);
        if (isMatched) {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(pt.x, pt.y, 9, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = lit ? pt.node.color : '#58787c';
        ctx.beginPath(); ctx.arc(pt.x, pt.y, isMatched ? 6.5 : 4.2, 0, Math.PI * 2); ctx.fill();
        if (lit) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(Math.round(pt.x - 1), Math.round(pt.y - 1), 2, 2);
        }
      }

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(w.innerAngle);
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI * 2 - Math.PI / 2;
        ctx.strokeStyle = w.resonanceTimer > 0 ? '#fff4b8' : (lit ? '#ffe285' : '#5f7f84');
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 14, Math.sin(a) * 14);
        ctx.lineTo(Math.cos(a) * 26, Math.sin(a) * 26);
        ctx.stroke();
      }

      ctx.fillStyle = lit ? '#e9fff7' : '#8aa8aa';
      ctx.beginPath(); ctx.arc(0, 0, 14, -Math.PI / 2, Math.PI / 2); ctx.fill();
      ctx.fillStyle = '#0d2229';
      ctx.beginPath(); ctx.arc(0, 0, 14, Math.PI / 2, Math.PI * 1.5); ctx.fill();
      ctx.fillStyle = lit ? '#e9fff7' : '#8aa8aa';
      ctx.beginPath(); ctx.arc(0, -7, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0d2229';
      ctx.beginPath(); ctx.arc(0, 7, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0d2229'; ctx.fillRect(-1.5, -8.5, 3, 3);
      ctx.fillStyle = lit ? '#ffe285' : '#8aa8aa'; ctx.fillRect(-1.5, 5.5, 3, 3);
      ctx.restore();
    }

    render() {
      const ctx = this.ctx;
      ctx.imageSmoothingEnabled = false;

      const shakeX = this.shakeMag > 0.2 ? (Math.random() - 0.5) * this.shakeMag * 2 : 0;
      const shakeY = this.shakeMag > 0.2 ? (Math.random() - 0.5) * this.shakeMag * 2 : 0;
      const camLeft = Math.round(this.cam.x - this.viewW / 2 + shakeX);
      const camTop = Math.round(this.cam.y - this.viewH / 2 + shakeY);

      ctx.clearRect(0, 0, this.viewW, this.viewH);
      ctx.save();
      ctx.translate(-camLeft, -camTop);

      this.map.drawBase(ctx, this.time);
      if(this.wave%2===0){
        const g=ctx.createRadialGradient(this.cam.x,this.cam.y,92,this.cam.x,this.cam.y,this.viewW*.55);
        g.addColorStop(0,'#45051c00');g.addColorStop(1,this.wave>=6?'#9d132d88':'#66103955');
        ctx.fillStyle=g;ctx.fillRect(0,0,WORLD_W,WORLD_H);
      }
      if(this.estate?.trip){this.estate.draw(ctx);Duels.paint(this,ctx)}
      this.drawGroundLayer(ctx);
      this.drawAfterimages(ctx);

      const drawables = this.map.getRenderProps();
      drawables.push({ y: this.player.y, draw: () => this.drawPlayer(ctx) });
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        drawables.push({ y: e.y, draw: () => this.drawEnemy(ctx, e) });
      }
      drawables.sort((a, b) => a.y - b.y);
      for (let i = 0; i < drawables.length; i++) drawables[i].draw(ctx, this.time, global.SPRITES);

      this.drawProjectilesAndFX(ctx);
      this.map.drawAtmosphere(ctx, this.time);
      this.drawDuel(ctx);this.renderUltimate(ctx);
      this.drawPopups(ctx);

      if (this.timeStopVisual > 0) {
        const p = this.player;
        const tPct = this.timeStopVisual / TIME_STOP_SEC;
        ctx.strokeStyle = `rgba(146, 255, 224, ${0.9 * tPct})`;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(p.x, p.y - 12, 26 + (1 - tPct) * 65, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = `rgba(255, 228, 128, ${0.85 * tPct})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(p.x, p.y - 12, 20 + (1 - tPct) * 40, 0, Math.PI * 2); ctx.stroke();
      }

      ctx.restore();

      if (this.timeStopVisual > 0) {
        const a = clamp(this.timeStopVisual / TIME_STOP_SEC, 0, 1);
        const vg = ctx.createRadialGradient(this.viewW / 2, this.viewH / 2, this.viewH * 0.22, this.viewW / 2, this.viewH / 2, this.viewW * 0.65);
        vg.addColorStop(0, 'rgba(130, 255, 224, 0.04)');
        vg.addColorStop(1, `rgba(6, 24, 34, ${0.52 * a})`);
        ctx.fillStyle = vg;
        ctx.fillRect(0, 0, this.viewW, this.viewH);
      }

      if (this.screenFlash > 0.01) {
        ctx.fillStyle = this.screenFlashColor;
        ctx.globalAlpha = this.screenFlash * 0.32;
        ctx.fillRect(0, 0, this.viewW, this.viewH);
        ctx.globalAlpha = 1;
      }

      this.renderMinimap();
      if(this.estate?.trip)this.estate.mini();
    }

    drawGroundLayer(ctx) {
      const p = this.player;

      if (p.moveTarget) {
        ctx.strokeStyle = 'rgba(122, 247, 200, 0.55)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.ellipse(p.moveTarget.x, p.moveTarget.y, 6, 3.5, 0, 0, Math.PI * 2); ctx.stroke();
      }
      for (let i = 0; i < this.moveMarkers.length; i++) {
        const m = this.moveMarkers[i];
        ctx.strokeStyle = m.color;
        ctx.globalAlpha = clamp(m.life / m.maxLife, 0, 1) * 0.85;
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.ellipse(m.x, m.y, m.r, m.r * 0.58, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = 1;
      }

      if (p.lockedTarget && p.lockedTarget.alive) {
        const t = p.lockedTarget;
        ctx.strokeStyle = 'rgba(255, 98, 110, 0.85)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.ellipse(t.x, t.y + 2, t.cfg.radius + 4, (t.cfg.radius + 4) * 0.55, 0, 0, Math.PI * 2); ctx.stroke();
      }

      if (p.domainTimer > 0) {
        const pulse = 0.85 + Math.sin(this.time * 10) * 0.15;
        ctx.save(); ctx.translate(p.x, p.y + 2);
        ctx.fillStyle = 'rgba(84, 242, 186, 0.09)';
        ctx.beginPath(); ctx.ellipse(0, 0, 72, 48, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = `rgba(146, 255, 208, ${0.72 * pulse})`; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(0, 0, 72, 48, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = `rgba(255, 224, 118, ${0.65 * pulse})`; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.ellipse(0, 0, 56, 37, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }

      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (e.state !== 'windup') continue;
        const pct = 1 - clamp(e.stateTimer / e.cfg.windup, 0, 1);

        if (e.type === 'stone_sentinel') {
          const r = e.cfg.slamRadius;
          ctx.fillStyle = 'rgba(235, 58, 66, 0.15)';
          ctx.beginPath(); ctx.ellipse(e.x, e.y, r, r, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(255, 74, 82, 0.28)';
          ctx.beginPath(); ctx.ellipse(e.x, e.y, r * pct, r * pct, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#ff5a62'; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.ellipse(e.x, e.y, r, r, 0, 0, Math.PI * 2); ctx.stroke();
        } else if (e.type === 'shadow_blade') {
          ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.telegraphAngle);
          ctx.fillStyle = 'rgba(255, 72, 82, 0.18)'; ctx.fillRect(0, -9, 70, 18);
          ctx.fillStyle = 'rgba(255, 86, 94, 0.42)'; ctx.fillRect(0, -9, 70 * pct, 18);
          ctx.strokeStyle = '#ff6a74'; ctx.lineWidth = 1; ctx.strokeRect(0, -9, 70, 18);
          ctx.restore();
        } else if (e.type === 'torch_wraith') {
          ctx.strokeStyle = `rgba(255, 132, 58, ${0.4 + pct * 0.6})`; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(e.x, e.y - 12, 9 + (1 - pct) * 12, 0, Math.PI * 2); ctx.stroke();
        } else if (e.isBoss) {
          const bPct = 1 - clamp(e.stateTimer / (e.windupMax || 1), 0, 1);
          if (e.bossActiveSkill === 'boss_ring') {
            const rad = e.ringRadius||138;
            ctx.fillStyle = 'rgba(184, 34, 96, 0.14)';
            ctx.beginPath(); ctx.ellipse(e.x, e.y, rad, rad, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = 'rgba(218, 48, 128, 0.24)';
            ctx.beginPath(); ctx.ellipse(e.x, e.y, rad * bPct, rad * bPct, 0, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#ff5488'; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.ellipse(e.x, e.y, rad, rad, 0, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = 'rgba(186, 122, 255, 0.75)'; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.ellipse(e.x, e.y, rad * 0.66, rad * 0.66, 0, 0, Math.PI * 2); ctx.stroke();
          } else if (e.bossActiveSkill === 'boss_cross') {
            for (let k = 0; k < 4; k++) {
              const a = e.telegraphAngle + k * (Math.PI / 2);
              ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(a);
              ctx.fillStyle = 'rgba(255, 48, 96, 0.16)'; ctx.fillRect(0, -19, 380, 38);
              ctx.fillStyle = 'rgba(255, 76, 126, 0.36)'; ctx.fillRect(0, -19 * bPct, 380, 38 * bPct);
              ctx.strokeStyle = '#ff688e'; ctx.lineWidth = 1.5; ctx.strokeRect(0, -19, 380, 38);
              ctx.restore();
            }
          } else if (e.bossActiveSkill === 'boss_meteors' && e.bossZones) {
            e.bossZones.forEach(z => {
              ctx.fillStyle = 'rgba(235, 58, 86, 0.16)';
              ctx.beginPath(); ctx.ellipse(z.x, z.y, z.r, z.r, 0, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = 'rgba(255, 102, 74, 0.28)';
              ctx.beginPath(); ctx.ellipse(z.x, z.y, z.r * bPct, z.r * bPct, 0, 0, Math.PI * 2); ctx.fill();
              ctx.strokeStyle = '#ff6a64'; ctx.lineWidth = 2;
              ctx.beginPath(); ctx.ellipse(z.x, z.y, z.r, z.r, 0, 0, Math.PI * 2); ctx.stroke();
            });
          }
        }
      }

      for (let i = 0; i < this.effects.length; i++) {
        const ef = this.effects[i];
        const pct = 1 - clamp(ef.timer / ef.maxTimer, 0, 1);

        if (ef.kind === 'talisman_mine') {
          ctx.fillStyle = 'rgba(255, 214, 102, 0.14)';
          ctx.beginPath(); ctx.ellipse(ef.x, ef.y, ef.radius, ef.radius * 0.65, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#ffd966'; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.ellipse(ef.x, ef.y, ef.radius * pct, ef.radius * 0.65 * pct, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = '#ffcf5c'; ctx.fillRect(ef.x - 3, ef.y - 8 - Math.sin(this.time * 16) * 2, 6, 9);
          ctx.fillStyle = '#d93838'; ctx.fillRect(ef.x - 1, ef.y - 6 - Math.sin(this.time * 16) * 2, 2, 5);
        } else if (ef.kind === 'thunder_charge') {
          ctx.fillStyle = 'rgba(128, 176, 255, 0.16)';
          ctx.beginPath(); ctx.ellipse(ef.x, ef.y, ef.radius, ef.radius * 0.68, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#9cf0ff'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.ellipse(ef.x, ef.y, ef.radius, ef.radius * 0.68, 0, 0, Math.PI * 2); ctx.stroke();
          const innerR = ef.radius * (1 - pct * 0.85);
          ctx.strokeStyle = '#d8b4ff'; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.ellipse(ef.x, ef.y, innerR, innerR * 0.68, 0, 0, Math.PI * 2); ctx.stroke();
          for (let k = 0; k < 8; k++) {
            const a = this.time * 2.5 + (k / 8) * Math.PI * 2;
            ctx.fillStyle = '#e8ffff';
            ctx.fillRect(Math.round(ef.x + Math.cos(a) * (ef.radius - 6) - 2), Math.round(ef.y + Math.sin(a) * (ef.radius - 6) * 0.68 - 1), 4, 2);
          }
        } else if (ef.kind === 'fire_lotus') {
          const alpha = clamp(ef.timer / ef.maxTimer, 0, 1);
          const r = ef.radius * (0.35 + (1 - alpha) * 0.72);
          ctx.fillStyle = `rgba(255, 108, 38, ${0.22 * alpha})`;
          ctx.beginPath(); ctx.ellipse(ef.x, ef.y, r, r * 0.68, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = `rgba(255, 206, 94, ${alpha})`; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.ellipse(ef.x, ef.y, r, r * 0.68, 0, 0, Math.PI * 2); ctx.stroke();
        } else if (ef.kind === 'cast_wind_ring') {
          const alpha = clamp(ef.timer / ef.maxTimer, 0, 1);
          ctx.strokeStyle = `rgba(130, 255, 212, ${alpha * 0.75})`; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.ellipse(ef.x, ef.y, ef.radius * (1.2 - alpha * 0.4), ef.radius * 0.65 * (1.2 - alpha * 0.4), 0, 0, Math.PI * 2); ctx.stroke();
        } else if (ef.kind === 'blast_ring' || ef.kind === 'enemy_slam_ring' || ef.kind === 'perfect_ring') {
          const alpha = clamp(ef.timer / ef.maxTimer, 0, 1);
          const col = ef.kind === 'enemy_slam_ring'
            ? `rgba(255, 92, 92, ${alpha})`
            : (ef.kind === 'perfect_ring' ? `rgba(130, 255, 224, ${alpha})` : `rgba(255, 224, 118, ${alpha})`);
          ctx.strokeStyle = col; ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(ef.x, ef.y, ef.radius * (0.4 + (1 - alpha) * 0.7), ef.radius * 0.68 * (0.4 + (1 - alpha) * 0.7), 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }

    drawAfterimages(ctx) {
      const heroImg = global.SPRITES && global.SPRITES.hero;
      for (let i = 0; i < this.afterimages.length; i++) {
        const a = this.afterimages[i];
        ctx.save();
        ctx.globalAlpha = clamp(a.life / a.maxLife, 0, 1) * 0.45;
        ctx.translate(Math.round(a.x), Math.round(a.y));
        if (a.facing < 0) ctx.scale(-1, 1);
        if (heroImg && heroImg.complete && heroImg.naturalWidth > 0) {
          ctx.drawImage(heroImg, -Math.round(heroImg.naturalWidth / 2), -heroImg.naturalHeight + 4, heroImg.naturalWidth, heroImg.naturalHeight);
        }
        ctx.restore();
      }
    }

    // 绘制背后悬浮的本命飞剑（随临时化形武器呈现不同形态与元素光效！）
    drawFloatingSword(ctx) {
      const p = this.player;
      const tw = this.tempWeapon.def ? this.tempWeapon.def.id : null;

      const drawBladeAt = (bx, by, ang, glowCol, bodyCol, coreCol, guardCol, scale) => {
        const s = scale || 1;
        ctx.save();
        ctx.translate(Math.round(bx), Math.round(by));
        ctx.rotate(ang);
        ctx.scale(s, s);
        ctx.fillStyle = glowCol; ctx.fillRect(-10, -4, 24, 8);
        ctx.fillStyle = bodyCol; ctx.fillRect(-6, -2, 19, 4);
        ctx.fillStyle = coreCol; ctx.fillRect(-4, -1, 16, 2);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(11, -1, 4, 2);
        ctx.fillStyle = guardCol; ctx.fillRect(-7, -4, 2, 8);
        ctx.fillStyle = '#2d4542'; ctx.fillRect(-11, -1, 4, 2);
        ctx.fillStyle = guardCol; ctx.fillRect(-12, -1.5, 2, 3);
        ctx.restore();
      };

      if (tw === 'upgrade_seven_swords') {
        // 三柄悬浮飞剑并列身后！
        drawBladeAt(p.swordX - p.facing * 5, p.swordY - 8, p.swordAngle - 0.18, 'rgba(110,255,198,0.38)', '#5cf0ac', '#e6fff5', '#ffe078', 0.88);
        drawBladeAt(p.swordX, p.swordY, p.swordAngle, 'rgba(130,255,212,0.52)', '#74ffc2', '#ffffff', '#ffd966', 1.08);
        drawBladeAt(p.swordX - p.facing * 5, p.swordY + 8, p.swordAngle + 0.18, 'rgba(110,255,198,0.38)', '#5cf0ac', '#e6fff5', '#ffe078', 0.88);
      } else if (tw === 'elem_thunder') {
        drawBladeAt(p.swordX, p.swordY, p.swordAngle, 'rgba(176,128,255,0.55)', '#a67dff', '#eefaff', '#7ef3ff', 1.18);
        // 环绕细电弧
        ctx.strokeStyle = '#9cf5ff'; ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(p.swordX - 8, p.swordY - 4 + Math.sin(this.time * 32) * 3);
        ctx.lineTo(p.swordX, p.swordY + 5);
        ctx.lineTo(p.swordX + 9, p.swordY - 3);
        ctx.stroke();
      } else if (tw === 'elem_fire') {
        drawBladeAt(p.swordX, p.swordY, p.swordAngle, 'rgba(255,112,38,0.55)', '#ff6a28', '#fff2a6', '#ffd24c', 1.18);
      } else if (tw === 'elem_ice') {
        drawBladeAt(p.swordX, p.swordY, p.swordAngle, 'rgba(114,238,255,0.5)', '#5ce2ff', '#f2ffff', '#c2fbff', 1.15);
        // 两枚旋转冰晶
        for (let k = 0; k < 2; k++) {
          const a = this.time * 5 + k * Math.PI;
          ctx.fillStyle = '#d4fcff';
          ctx.fillRect(Math.round(p.swordX + Math.cos(a) * 12), Math.round(p.swordY + Math.sin(a) * 8), 3, 3);
        }
      } else if (tw === 'upgrade_void') {
        drawBladeAt(p.swordX, p.swordY, p.swordAngle, 'rgba(225,52,118,0.52)', '#e03b75', '#ffd6e8', '#78ffc4', 1.22);
      } else {
        // 常态青竹本命剑（若有普攻强化也微调光晕颜色）
        const hasFire = this.getStack('basic_fire') > 0;
        const hasThunder = this.getStack('basic_thunder') > 0;
        const glow = hasFire ? 'rgba(255,148,72,0.42)' : (hasThunder ? 'rgba(176,146,255,0.42)' : 'rgba(110,240,192,0.34)');
        drawBladeAt(p.swordX, p.swordY, p.swordAngle, glow, '#5ee8a8', '#d9fff0', '#ffd66b', 1.0);
      }
    }

    drawPlayer(ctx) {
      const p = this.player;
      const bob = p.moving ? Math.abs(Math.sin(p.walkPhase)) * -2.6 : Math.sin(this.time * 3.2) * 1.1;

      ctx.fillStyle = 'rgba(4, 12, 16, 0.5)';
      ctx.beginPath(); ctx.ellipse(p.x, p.y + 2, 10, 4.5, 0, 0, Math.PI * 2); ctx.fill();

      if (p.swingTimer <= 0) this.drawFloatingSword(ctx);

      if (p.shield > 1 || p.invulnTimer > 0) {
        ctx.strokeStyle = p.invulnTimer > 0 ? 'rgba(130, 255, 224, 0.92)' : 'rgba(155, 240, 255, 0.65)';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(p.x, p.y - 14, 17, 0, Math.PI * 2); ctx.stroke();
      }

      const heroImg = global.SPRITES && global.SPRITES.hero;
      ctx.save();
      const castLift = p.castTimer > 0 ? -2.2 : 0;
      ctx.translate(Math.round(p.x), Math.round(p.y + bob + castLift));
      if (p.facing < 0) ctx.scale(-1, 1);

      if (heroImg && heroImg.complete && heroImg.naturalWidth > 0) {
        const w = heroImg.naturalWidth, h = heroImg.naturalHeight;
        ctx.drawImage(heroImg, -Math.round(w / 2), -h + 4, w, h);
        if (p.hitFlash > 0) {
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.65;
          ctx.drawImage(heroImg, -Math.round(w / 2), -h + 4, w, h);
          ctx.globalAlpha = 1;
          ctx.globalCompositeOperation = 'source-over';
        }
      } else {
        ctx.fillStyle = '#e8f5e9'; ctx.fillRect(-6, -24, 12, 24);
      }
      ctx.restore();

      if (p.castTimer > 0) {
        const fx = p.x + p.facing * 10;
        const fy = p.y - 18 + bob;
        const a = clamp(p.castTimer / 0.25, 0, 1);
        const col = this.tempWeapon.def ? this.tempWeapon.def.color : '#92ffd6';
        ctx.strokeStyle = col;
        ctx.globalAlpha = a; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(fx, fy, 4 + (1 - a) * 6, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#fff8c9';
        ctx.fillRect(Math.round(fx - 1.5), Math.round(fy - 1.5), 3, 3);
        ctx.globalAlpha = 1;
      }

      if (p.swingTimer > 0) this.drawFloatingSword(ctx);

      if (p.domainTimer > 0) {
        for (let i = 0; i < 8; i++) {
          const a = p.orbitAngle + (i / 8) * Math.PI * 2;
          const sx = p.x + Math.cos(a) * 38;
          const sy = p.y - 11 + Math.sin(a) * 24;
          ctx.save(); ctx.translate(sx, sy); ctx.rotate(a + Math.PI / 2);
          ctx.fillStyle = '#6effc2'; ctx.fillRect(-1.5, -8, 3, 13);
          ctx.fillStyle = '#ffffff'; ctx.fillRect(-0.5, -7, 1, 9);
          ctx.fillStyle = '#ffd966'; ctx.fillRect(-3, 3, 6, 2);
          ctx.restore();
        }
      }

      const bw = 28;
      const bx = Math.round(p.x - bw / 2);
      const by = Math.round(p.y - 40);
      ctx.fillStyle = 'rgba(5, 14, 19, 0.8)'; ctx.fillRect(bx - 1, by - 1, bw + 2, 5);
      ctx.fillStyle = '#4be3b4'; ctx.fillRect(bx, by, Math.round(bw * clamp(p.hp / p.maxHp, 0, 1)), 3);
      if (p.shield > 1) {
        ctx.fillStyle = '#d4fbff'; ctx.fillRect(bx, by, Math.round(bw * clamp(p.shield / p.maxHp, 0, 1)), 2);
      }
    }

    drawEnemy(ctx, e) {
      const hover = e.isBoss
        ? Math.sin(e.bobPhase * 0.85) * 3.5 - 5
        : (e.type === 'torch_wraith' ? Math.sin(e.bobPhase) * 2.8 - 3 : Math.abs(Math.sin(e.bobPhase)) * -1.4);

      if(e.isBoss){
        ctx.save();ctx.translate(e.x,e.y-34);
        const col=e.opening>0?'#ffc967':Duels.palette[e.region||0];
        const g=ctx.createRadialGradient(0,0,5,0,0,60);
        g.addColorStop(0,col+'87');g.addColorStop(1,col+'00');ctx.fillStyle=g;ctx.fillRect(-60,-60,120,120);
        ctx.rotate(this.time*(e.phase2?.85:.35));
        for(let i=0;i<12;i++){
          ctx.rotate(Math.PI/6);
          ctx.strokeStyle=col+'c0';ctx.lineWidth=1;ctx.beginPath();ctx.arc(0,0,34,.035,.47);ctx.stroke();
          ctx.fillStyle=col;ctx.fillRect(-1,-38,2,6);
          if(e.phase2){ctx.fillStyle='#ffdfaa';ctx.fillRect(-1,-45,2,4)}
        }
        ctx.restore();
      }
      // Boss 脚下诡异紫红魔纹光环
      if (e.isBoss) {
        const pulse = 0.72 + Math.sin(this.time * 4.5) * 0.25;
        ctx.strokeStyle = e.phase2 ? `rgba(255, 86, 136, ${0.75 * pulse})` : `rgba(186, 118, 255, ${0.62 * pulse})`;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(e.x, e.y + 3, 28, 13, 0, 0, Math.PI * 2); ctx.stroke();
      }

      ctx.fillStyle = 'rgba(4, 12, 16, 0.48)';
      ctx.beginPath(); ctx.ellipse(e.x, e.y + 2, e.cfg.radius, 5, 0, 0, Math.PI * 2); ctx.fill();

      const img = global.SPRITES && global.SPRITES[e.cfg.sprite];
      ctx.save();
      ctx.translate(Math.round(e.x), Math.round(e.y + hover));
      if (e.facing > 0) ctx.scale(-1, 1);
      if(e.isBoss){
        const z=e.region??0;
        ctx.shadowColor=Duels.palette[z];ctx.shadowBlur=e.phase2?10:5;
        Duels.body(ctx,z,0,4,[79,84,83][z],z===2);
        if(e.hitFlash>0){ctx.globalCompositeOperation='lighter';Duels.body(ctx,z,0,4,[79,84,83][z],z===2,.69)}
        ctx.restore();return;
      }

      if (img && img.complete && img.naturalWidth > 0) {
        const w = img.naturalWidth, h = img.naturalHeight;
        if(e.affinity)ctx.filter=e.affinity===1?'sepia(.65) saturate(2.4) brightness(1.18)':'grayscale(.9) sepia(.8) hue-rotate(153deg) brightness(1.35)';
        ctx.shadowColor=e.affinity===2?'#8bd9ff':'#d28168';ctx.shadowBlur=e.isBoss?5:2;
        ctx.drawImage(img, -Math.round(w / 2), -h + 4, w, h);
        ctx.shadowBlur=0;
        if (e.hitFlash > 0) {
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.78;
          ctx.drawImage(img, -Math.round(w / 2), -h + 4, w, h);
          ctx.globalAlpha = 1;
          ctx.globalCompositeOperation = 'source-over';
        }
      } else {
        ctx.fillStyle = '#c94343'; ctx.fillRect(-8, -26, 16, 26);
      }
      ctx.restore();

      if (e.slowTimer > 0) {
        ctx.strokeStyle = 'rgba(130, 240, 255, 0.75)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.ellipse(e.x, e.y + 2, e.cfg.radius + 2, 5.5, 0, 0, Math.PI * 2); ctx.stroke();
      }
      if (e.stunTimer > 0) {
        ctx.strokeStyle = '#9cf5ff'; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(e.x - 8, e.y - 20 + Math.sin(this.time * 40) * 2);
        ctx.lineTo(e.x, e.y - 26);
        ctx.lineTo(e.x + 8, e.y - 19 + Math.cos(this.time * 40) * 2);
        ctx.stroke();
      }

      // Boss 使用顶部大血条，小怪保留头顶迷你血条
      if (!e.isBoss) {
        const bw = e.type === 'stone_sentinel' ? 34 : 24;
        const bx = Math.round(e.x - bw / 2);
        const by = Math.round(e.y - e.cfg.spriteH - 4);
        ctx.fillStyle = 'rgba(5, 12, 16, 0.85)'; ctx.fillRect(bx - 1, by - 1, bw + 2, 4);
        ctx.fillStyle = '#e84752'; ctx.fillRect(bx, by, Math.max(1, Math.round(bw * clamp(e.hp / e.maxHp, 0, 1))), 2);
      }
    }

    drawProjectilesAndFX(ctx) {
      for (let i = 0; i < this.projectiles.length; i++) {
        const pr = this.projectiles[i];
        ctx.save();
        ctx.translate(pr.x, pr.y);
        ctx.rotate(pr.angle);

        if(pr.isBasic||pr.kind==='homing_sword'){
          const tail=pr.fireLv?'#ff9548':pr.thunderProc?'#ab88ff':'#45efc8';
          ctx.fillStyle=tail+'60';ctx.beginPath();ctx.moveTo(-36,0);ctx.lineTo(0,-3);ctx.lineTo(0,3);ctx.fill();
          ctx.fillStyle=tail+'b0';ctx.fillRect(-23,0,22,1);
        }
        if (pr.kind === 'sword_wave') {
          ctx.strokeStyle = 'rgba(66, 232, 168, 0.55)'; ctx.lineWidth = 7;
          ctx.beginPath(); ctx.arc(-5, 0, 15, -0.95, 0.95); ctx.stroke();
          ctx.strokeStyle = '#7dffbe'; ctx.lineWidth = 3.5;
          ctx.beginPath(); ctx.arc(-3, 0, 14, -0.88, 0.88); ctx.stroke();
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(-2, 0, 13, -0.7, 0.7); ctx.stroke();
        } else if (pr.kind === 'thunder_spear') {
          ctx.fillStyle = 'rgba(176, 130, 255, 0.45)'; ctx.fillRect(-16, -4, 28, 8);
          ctx.fillStyle = '#b996ff'; ctx.fillRect(-12, -2, 24, 4);
          ctx.fillStyle = '#ffffff'; ctx.fillRect(-8, -1, 20, 2);
        } else if (pr.kind === 'flame_wave') {
          ctx.strokeStyle = 'rgba(255, 92, 32, 0.55)'; ctx.lineWidth = 8;
          ctx.beginPath(); ctx.arc(-5, 0, 16, -0.95, 0.95); ctx.stroke();
          ctx.strokeStyle = '#ff9d3b'; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.arc(-3, 0, 15, -0.85, 0.85); ctx.stroke();
          ctx.strokeStyle = '#fff5bd'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(-2, 0, 14, -0.65, 0.65); ctx.stroke();
        } else if (pr.kind === 'ice_lance') {
          ctx.fillStyle = 'rgba(104, 238, 255, 0.42)'; ctx.fillRect(-12, -3.5, 22, 7);
          ctx.fillStyle = '#6ceeff'; ctx.fillRect(-8, -2, 18, 4);
          ctx.fillStyle = '#ffffff'; ctx.fillRect(-4, -1, 14, 2);
        } else if (pr.kind === 'ice_shard') {
          ctx.fillStyle = '#9cf5ff'; ctx.fillRect(-4, -1.5, 9, 3);
          ctx.fillStyle = '#ffffff'; ctx.fillRect(-2, -0.5, 6, 1);
        } else if (pr.kind === 'void_arc') {
          ctx.strokeStyle = 'rgba(220, 42, 110, 0.58)'; ctx.lineWidth = 8;
          ctx.beginPath(); ctx.arc(-5, 0, 17, -1.0, 1.0); ctx.stroke();
          ctx.strokeStyle = '#ff6aa2'; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.arc(-3, 0, 16, -0.88, 0.88); ctx.stroke();
          ctx.strokeStyle = '#8affcf'; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(-2, 0, 15, -0.7, 0.7); ctx.stroke();
        } else if (pr.kind === 'fire_orb') {
          ctx.fillStyle = 'rgba(255, 118, 42, 0.42)'; ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ff6b26'; ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fff3ad'; ctx.fillRect(-2, -2, 4, 4);
        } else if (pr.kind === 'homing_sword') {
          ctx.fillStyle = 'rgba(255, 224, 118, 0.45)'; ctx.fillRect(-12, -2.5, 16, 5);
          ctx.fillStyle = '#7effc6'; ctx.fillRect(-7, -1.5, 16, 3);
          ctx.fillStyle = '#ffffff'; ctx.fillRect(-3, -0.5, 11, 1.5);
          ctx.fillStyle = '#ffd966'; ctx.fillRect(-8, -3, 2, 6);
        } else {
          // 常态普攻（随命盘效果视觉升级：炎莲红金 / 雷刃紫电 / 分影金边 / 疾风拉长）
          const outerCol = pr.fireLv > 0 ? '#ff7d38'
            : (pr.thunderProc ? '#b894ff' : (pr.splitLv >= 1 ? '#ffd966' : '#6bffc2'));
          const rad = 8 + (pr.splitLv || 0) * 1.5;
          if (pr.hasteLv > 0) {
            ctx.fillStyle = 'rgba(130, 245, 255, 0.35)';
            ctx.fillRect(-14 - pr.hasteLv * 3, -1.5, 14 + pr.hasteLv * 3, 3);
          }
          ctx.strokeStyle = outerCol;
          ctx.lineWidth = 3 + (pr.fireLv > 0 || pr.thunderProc ? 1.5 : 0);
          ctx.beginPath(); ctx.arc(-3, 0, rad, -0.88, 0.88); ctx.stroke();
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(-2, 0, rad - 1, -0.62, 0.62); ctx.stroke();
        }
        ctx.restore();
      }

      // 连锁雷弧线段
      for (let i = 0; i < this.chainArcs.length; i++) {
        const arc = this.chainArcs[i];
        const a = clamp(arc.life / arc.maxLife, 0, 1);
        const mx = (arc.x1 + arc.x2) * 0.5 + (Math.random() - 0.5) * 14;
        const my = (arc.y1 + arc.y2) * 0.5 + (Math.random() - 0.5) * 14;
        ctx.strokeStyle = `rgba(178, 138, 255, ${a})`; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(arc.x1, arc.y1); ctx.lineTo(mx, my); ctx.lineTo(arc.x2, arc.y2); ctx.stroke();
        ctx.strokeStyle = `rgba(240, 254, 255, ${a})`; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(arc.x1, arc.y1); ctx.lineTo(mx, my); ctx.lineTo(arc.x2, arc.y2); ctx.stroke();
      }

      // 吸灵护盾回流光丝
      for (let i = 0; i < this.siphonWisps.length; i++) {
        const w = this.siphonWisps[i];
        ctx.fillStyle = 'rgba(130, 248, 255, 0.45)';
        ctx.beginPath(); ctx.arc(w.x, w.y, 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#e8ffff';
        ctx.fillRect(Math.round(w.x - 1.5), Math.round(w.y - 1.5), 3, 3);
      }

      for (let i = 0; i < this.enemyProjectiles.length; i++) {
        const ep = this.enemyProjectiles[i];
        ctx.fillStyle = 'rgba(255, 112, 48, 0.35)'; ctx.beginPath(); ctx.arc(ep.x, ep.y, 10, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ff6d2e'; ctx.beginPath(); ctx.arc(ep.x, ep.y, 5.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff0a6'; ctx.fillRect(ep.x - 2, ep.y - 2, 4, 4);
      }

      for (let i = 0; i < this.effects.length; i++) {
        const ef = this.effects[i];
        if (ef.kind === 'boss_nova_ring') {
          const a = clamp(ef.timer / ef.maxTimer, 0, 1);
          const r = ef.radius * (0.25 + (1 - a) * 0.85);
          ctx.save();
          ctx.fillStyle = `rgba(176, 46, 134, ${0.28 * a})`;
          ctx.beginPath(); ctx.ellipse(ef.x, ef.y, r, r * 0.68, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = `rgba(255, 108, 158, ${a})`; ctx.lineWidth = 6;
          ctx.beginPath(); ctx.ellipse(ef.x, ef.y, r, r * 0.68, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.strokeStyle = `rgba(196, 248, 255, ${a})`; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.ellipse(ef.x, ef.y, r * 0.86, r * 0.86 * 0.68, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        } else if (ef.kind === 'boss_cross_beam') {
          const a = clamp(ef.timer / ef.maxTimer, 0, 1);
          for (let k = 0; k < 4; k++) {
            const ang = ef.angle + k * (Math.PI / 2);
            ctx.save(); ctx.translate(ef.x, ef.y); ctx.rotate(ang);
            ctx.fillStyle = `rgba(218, 42, 118, ${0.52 * a})`; ctx.fillRect(0, -18 * a, ef.len, 36 * a);
            ctx.fillStyle = `rgba(255, 146, 208, ${0.85 * a})`; ctx.fillRect(0, -9 * a, ef.len, 18 * a);
            ctx.fillStyle = `rgba(255, 250, 255, ${a})`; ctx.fillRect(0, -3.5 * a, ef.len, 7 * a);
            ctx.restore();
          }
        } else if (ef.kind === 'boss_meteor_impact') {
          const a = clamp(ef.timer / ef.maxTimer, 0, 1);
          ctx.save();
          // 从天坠落的巨大紫红陨星光柱
          const dropY = ef.y - 240 * Math.max(0, a - 0.55) * 2;
          ctx.fillStyle = `rgba(196, 56, 134, ${0.42 * a})`;
          ctx.fillRect(ef.x - 18, dropY - 120, 36, 120);
          ctx.fillStyle = `rgba(255, 152, 82, ${0.75 * a})`;
          ctx.beginPath(); ctx.arc(ef.x, dropY, 16 * a + 4, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = `rgba(255, 245, 210, ${a})`;
          ctx.beginPath(); ctx.arc(ef.x, dropY, 8 * a + 2, 0, Math.PI * 2); ctx.fill();
          // 地面爆炸大光环
          const rr = ef.radius * (0.4 + (1 - a) * 0.72);
          ctx.fillStyle = `rgba(255, 86, 62, ${0.22 * a})`;
          ctx.beginPath(); ctx.ellipse(ef.x, ef.y, rr, rr * 0.68, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = `rgba(255, 186, 108, ${a})`; ctx.lineWidth = 3.5;
          ctx.beginPath(); ctx.ellipse(ef.x, ef.y, rr, rr * 0.68, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        } else if (ef.kind === 'thunder_bolt' || ef.kind === 'mini_thunder') {
          const a = clamp(ef.timer / ef.maxTimer, 0, 1);
          const isMini = ef.kind === 'mini_thunder';
          const h = isMini ? 140 : 340;
          const bw = isMini ? 14 : 44;
          ctx.save();
          ctx.fillStyle = `rgba(148, 188, 255, ${a * 0.45})`; ctx.fillRect(ef.x - bw / 2, ef.y - h, bw, h + 4);
          ctx.fillStyle = `rgba(218, 252, 255, ${a * 0.85})`; ctx.fillRect(ef.x - bw * 0.22, ef.y - h, bw * 0.44, h + 4);
          ctx.fillStyle = `rgba(255, 255, 255, ${a})`; ctx.fillRect(ef.x - 2, ef.y - h, 4, h + 4);
          ctx.strokeStyle = `rgba(235, 252, 255, ${a})`; ctx.lineWidth = isMini ? 1.5 : 2;
          ctx.beginPath();
          let lx = ef.x, ly = ef.y - h + 16;
          ctx.moveTo(lx, ly);
          const segs = isMini ? 5 : 10;
          for (let step = 0; step < segs; step++) {
            ly += (h - 16) / segs;
            lx = ef.x + (step % 2 === 0 ? -1 : 1) * (isMini ? 6 : 12);
            ctx.lineTo(lx, ly);
          }
          ctx.lineTo(ef.x, ef.y); ctx.stroke();
          ctx.strokeStyle = `rgba(166, 240, 255, ${a})`; ctx.lineWidth = isMini ? 2 : 3;
          ctx.beginPath(); ctx.ellipse(ef.x, ef.y, ef.radius * (1.15 - a * 0.25), ef.radius * 0.68 * (1.15 - a * 0.25), 0, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        }
      }

      for (let i = 0; i < this.orbs.length; i++) {
        const o = this.orbs[i];
        ctx.fillStyle = 'rgba(110, 255, 198, 0.3)'; ctx.beginPath(); ctx.arc(o.x, o.y, 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#7dffbe'; ctx.fillRect(Math.round(o.x - 2), Math.round(o.y - 2), 4, 4);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(o.x - 1), Math.round(o.y - 1), 2, 2);
      }

      for (let i = 0; i < this.particles.length; i++) {
        const pt = this.particles[i];
        ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
        ctx.fillStyle = pt.color;
        ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
      }
      ctx.globalAlpha = 1;
    }

    drawPopups(ctx) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = 0; i < this.popups.length; i++) {
        const pop = this.popups[i];
        ctx.globalAlpha = clamp(pop.life / (pop.maxLife * 0.5), 0, 1);
        ctx.font = pop.big ? 'bold 12px "Microsoft YaHei", sans-serif' : 'bold 10px "Microsoft YaHei", sans-serif';
        ctx.strokeStyle = '#071318'; ctx.lineWidth = 3;
        ctx.strokeText(pop.text, Math.round(pop.x), Math.round(pop.y));
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, Math.round(pop.x), Math.round(pop.y));
      }
      ctx.globalAlpha = 1;
    }

    renderMinimap() {
      const mctx = this.miniCtx;
      const mw = this.miniCanvas.width, mh = this.miniCanvas.height;
      const sx = mw / WORLD_W, sy = mh / WORLD_H;

      mctx.clearRect(0, 0, mw, mh);
      mctx.fillStyle = 'rgba(10, 32, 40, 0.85)'; mctx.fillRect(0, 0, mw, mh);

      mctx.fillStyle = '#33555a';
      WALK_RECTS.forEach(r => {
        mctx.fillRect(Math.round(r.x1 * sx), Math.round(r.y1 * sy), Math.round((r.x2 - r.x1) * sx), Math.round((r.y2 - r.y1) * sy));
      });

      mctx.fillStyle = '#ff5762';
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (e.isBoss) {
          mctx.fillStyle = '#df7cff';
          mctx.fillRect(Math.round(e.x * sx) - 3, Math.round(e.y * sy) - 3, 6, 6);
          mctx.fillStyle = '#ff5762';
        } else {
          mctx.fillRect(Math.round(e.x * sx) - 1, Math.round(e.y * sy) - 1, 3, 3);
        }
      }

      mctx.fillStyle = '#7effc4';
      mctx.fillRect(Math.round(this.player.x * sx) - 2, Math.round(this.player.y * sy) - 2, 4, 4);
    }

    loop(now) {
      const dt = Math.min(0.05, (now - this.lastFrame) / 1000);
      this.lastFrame = now;
      if(!this.atGate&&!this.estate?.visible){const trip=this.estate.trip;let rate=1;if(trip?.slow>0){trip.slow-=dt;rate=.3}this.update(dt*rate);this.render();
        if(trip?.rewardPending&&trip.slow<=0&&!this.gameOver&&!this.weaponPickPause&&!this.tutorialOpen&&!this.codexOpen&&!this.estate.visible&&this.player.hp>0){
          trip.rewardPending=false;this.estate.tab='prize';this.estate.paint();
        }}
      requestAnimationFrame(ts => this.loop(ts));
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    global.GAME = new ActionXianxiaGame();
  });
})(window);
