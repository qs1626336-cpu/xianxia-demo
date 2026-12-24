# 凡人诡途 · 万仙阁三境多室探索版

- 线上游玩（手机横屏）：`https://qs1626336-cpu.github.io/xianxia-demo/`
- GitHub 仓库：`https://github.com/qs1626336-cpu/xianxia-demo`
- 存档键：`gt.market.v1`（完全兼容旧版经营、解锁、境界与技能卡进度）
- 部署方式：仓库根目录保留松散相对路径（`index.html`、`style.css`、`js/`、`assets/scenes/`、`moon.png`、`shops.png`、`lords.png`、`.nojekyll`）；本地同时支持 `build-market.cjs` 生成单文件 `deploy/index.html`。

## 本次已实装更新（接续 5e7d639）
1. **可探索 4 间连环秘室 + 递进妖魔（`js/regions.js`、`js/wonders.js`、`js/estate.js`）**
   - 三大秘境（古潭残阵 / 赤焰峡 / 霜天台）每境扩展为 **4 间相连秘室**（外阵 → 幽廊 → 禁室 → 魔坛），各室地形拓扑不同，清怪后北门解锁并回复 14s 灵气，可自由往返已探房间并保留未拾灵材；怪物血量/攻击/速度/掉落随房间深度阶梯增强，第 4 室北坛迎战镇境首领。
   - 顶部新增紧凑 4 室进度条 `#room-tracker`（Boss 战自动隐藏避免重叠），小地图同步标出南北传送门。
2. **休整期独立全屏像素场景 + 下方/右侧浮窗（`js/estate.js`、`js/hall.js`、`style.css`）**
   - 彻底取消居中标签页弹窗：万仙阁（全屏 `shops.png` 动态舞台）、丹房工坊（`assets/scenes/scene_brew.png`）、修炼静室（`assets/scenes/scene_cultivate.png`）、鬼市黑市（`assets/scenes/scene_market.png`）、禁地选境与整备各自铺满全屏，交互控件收纳为底部/右侧半透明浮窗（支持手机触屏顺畅内滚，外层零滚动）。
3. **像素美术预览与统一像素图标（`js/pixelIcons.js`、`assets/scenes/preview_*.png`）**
   - 地图选境卡片全面替换为 3 张真实像素风景预览图（`preview_pool.png` / `preview_canyon.png` / `preview_frost.png`），告别色块占位。
   - 全休整界面（4 灵材、4 商品、4 修炼、5 灵符、全部 7 兵器）统一使用像素风 Canvas 图标与剪影。
4. **暗色不可选清晰区分 + 黑市 4 把未解锁封印神兵（`js/estate.js`、`js/pixelIcons.js`、`style.css`）**
   - 所有灵石不足、原料不足、未解锁或已满阶项目统一沉暗灰化 + 锁印/明确状态角标 + `not-allowed`，与可点击的亮金高亮卡片形成强烈反差。
   - 鬼市黑市新增「镇阁奇宝 · 封印陈列」货架，陈列 **4 把暂未开放解锁的高阶神兵**（`辟邪神雷剑`、`虚天残鼎`、`血色煞魂剑`、`玄天斩灵剑`），带专属像素剪影、品阶、技能预览与封印条件吊足胃口。
