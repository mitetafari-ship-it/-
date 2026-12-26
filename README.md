# 夜市叠叠乐

抖音小游戏原型。无人机吊着小吃左右摆动，点一下放下，把小吃越叠越高；整塔重心偏出支撑面就会倒塌。

原生 Canvas + JavaScript，没有第三方依赖，也没有图片和音频素材：画面用代码绘制，音效实时合成。

## 运行

**浏览器**（需要 Node 20+）：

```bash
npm start   # 打开 http://localhost:5173
npm test
```

**抖音开发者工具**：导入 `minigame/` 目录即可，不需要构建。真机预览前，把 `minigame/project.config.json` 里的 `appid` 换成你自己的。录屏功能只能在真机上调试。

## 玩法规则

- 落点与下层中心相差 7 以内算“完美”，自动对正；连续完美会累加得分，每 3 连让塔身回正一半。
- 每次落下都会从上到下检查每个接触面：上方所有小吃的合重心超出接触面，就从那里倒塌。
- 层数越高，摆动越快；第 7 层起塔身开始摇晃。
- 每局可复活一次，恢复到倒塌前的状态。

难度参数都在 `minigame/src/config.js`，小吃的尺寸和重量在 `minigame/src/items.js`。

## 目录

| 路径 | 内容 |
|---|---|
| `minigame/game.js` | 入口和主循环 |
| `minigame/src/tower.js` | 叠放判定与重心计算 |
| `minigame/src/game.js` | 游戏状态、得分、倒塌、复活 |
| `minigame/src/platform.js` | 抖音 `tt` 接口与浏览器的适配 |
| `minigame/src/render.js`、`scene.js`、`food.js`、`ui.js` | 画面与按钮 |
| `web/` | 浏览器预览页 |

## 上线前

- [ ] 注册小游戏，替换 `appid`
- [ ] 准备软件著作权证书，名称需与小游戏名称一致；平台审核通过后会自动申报备案
- [ ] 接入[侧边栏复访](https://developer.open-douyin.com/docs/resource/zh-CN/mini-game/develop/guide/open-ability/Introduction-for-tech)（必接能力，未接入有拒审风险）
- [ ] 开通流量主并创建激励视频广告位，把 ID 填到 `config.js` 的 `rewardedAdUnitId`；留空时复活免费
- [ ] 在后台配置分享图和文案
- [ ] 真机验证录屏分享、音效、震动和帧率
