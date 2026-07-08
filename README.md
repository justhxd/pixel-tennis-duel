# [pixel-tennis-duel](https://github.com/justhxd/pixel-tennis-duel)

这是一个 432x768 竖屏像素网球小游戏，使用原生 `HTML5 Canvas`、ES Modules 和 Web Audio 实现。项目没有打包工具、没有 npm 依赖，也不依赖 Phaser、Pixi、Three.js 等游戏框架。

适合直接作为静态网页运行，也适合继续扩展角色、球场、UI、VFX 和漫画 cut-in 素材。

## 游戏截图

### 开始界面

启动游戏后会先进入角色与难度选择界面，可以选择不同角色和对手等级后开始比赛。

![游戏开始界面](docs/screenshots/start-screen.png)

### 游戏介绍

比赛开始前会显示操作说明，包含键盘和触屏对应的移动、冲刺、击球与必杀操作。

![游戏介绍界面](docs/screenshots/intro-screen.png)

### 游戏过程

正式对战时会显示竖屏网球场、顶部比分 HUD、触屏摇杆和技能按钮，玩家需要移动接球并把球打回对手半场。

![游戏过程界面](docs/screenshots/gameplay-screen.png)

## 功能概览

- 竖屏单机网球对战。
- 角色选择：默认男角色、青蓝女角色、紫发女角色、梅影女角色。
- 对手难度选择：简单、普通、困难。
- 支持键盘和触屏操作。
- 包含蓄力击球、冲刺、必杀球、暂停、重开、静音。
- 使用本地图片素材和 Web Audio 合成音效，不需要联网加载资源。

## 环境要求

必需：

- 一个现代浏览器，例如 Chrome、Edge、Firefox 或 Safari。
- 一个本地静态服务器。最简单的方式是安装 Python 3。

不需要：

- 不需要安装 Node.js。
- 不需要运行 `npm install`。
- 不需要数据库、后端服务或构建步骤。

> 说明：项目入口是 `index.html`，但不建议直接双击打开。因为项目使用 ES Modules 和本地图片资源，部分浏览器会因为 `file://` 本地文件策略导致模块或资源加载失败。

## 快速开始

### 获取代码

如果你熟悉 Git，可以运行：

```powershell
git clone <仓库地址>
cd <项目目录>
```

如果你不熟悉 Git，可以在 GitHub 页面点击 `Code` -> `Download ZIP`，解压后进入项目文件夹。

下面所有命令都需要在项目根目录运行，也就是能看到 `index.html` 的那个目录。

### Windows 一键启动

如果你在 Windows 上，并且已经安装 Python 3，可以直接双击：

```text
start-game.bat
```

脚本会自动：

1. 在 `8000-8010` 之间找一个可用端口。
2. 启动本地静态服务器。
3. 打开浏览器访问游戏。

如果提示找不到 Python，请先安装 Python 3，然后重新运行 `start-game.bat`。

### 手动启动

在项目根目录打开终端，运行：

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

如果你使用 Windows 的 Python Launcher，也可以运行：

```powershell
py -3 -m http.server 8000 --bind 127.0.0.1
```

然后在浏览器打开：

```text
http://127.0.0.1:8000/
```

### 没有 Python 时的备选方式

如果你已经安装 Node.js，也可以任选一个静态服务器工具运行，例如：

```powershell
npx serve .
```

或：

```powershell
npx http-server .
```

这只是备选方式，不是项目依赖。使用 `npx` 时会临时下载对应工具。

## 操作方式

键盘：

- `W` / `A` / `S` / `D` 或方向键：移动。
- 按住 `Space`：蓄力。
- 松开 `Space`：击球。
- 按住 `E` 或 `Ctrl`：冲刺。
- `Shift`：必杀球。
- `P` 或 `Esc`：暂停 / 继续。
- `R`：重开比赛。
- `M`：静音 / 取消静音。

触屏：

- 左下角摇杆：移动。
- 右下角击球按钮：按住蓄力，松开击球。
- 右下角冲刺按钮：按住冲刺。
- 右下角必杀按钮：释放必杀球。
- 顶部图标：静音、重开、暂停。

## 项目结构

```text
.
├─ index.html                 # 页面入口
├─ start-game.bat             # Windows 一键启动脚本
├─ start-game.ps1             # Windows 启动脚本实现
├─ scripts/
│  └─ git-checkpoint.ps1      # 本项目的 Git checkpoint 辅助脚本
├─ src/
│  ├─ main.js                 # 游戏入口、主循环、开始界面
│  ├─ styles.css              # 页面和开始界面样式
│  └─ game/
│     ├─ assets.js            # 素材路径、角色配置、图片加载
│     ├─ audio.js             # Web Audio 音效和音乐
│     ├─ constants.js         # 游戏参数、球场范围、AI 难度
│     ├─ input.js             # 键盘和触屏输入
│     ├─ model.js             # 游戏状态、计分、击球、AI
│     └─ render.js            # Canvas 绘制
└─ public/
   └─ assets/                 # 游戏图片素材
```

## 开发检查

这个项目没有自动化测试和打包流程。修改 JavaScript 后，至少运行语法检查：

```powershell
node --check src/main.js
node --check src/game/assets.js
node --check src/game/model.js
node --check src/game/render.js
```

`node --check` 只检查语法，不会启动游戏。最终仍建议通过本地服务器打开浏览器试玩一遍。

## 常见问题

### 页面空白或一直显示资源加载中

优先确认你是通过 `http://127.0.0.1:8000/` 访问，而不是直接双击 `index.html`。如果仍然失败，打开浏览器开发者工具，查看 Console 或 Network 里是否有图片路径加载失败。

### PowerShell 不能运行脚本

优先双击 `start-game.bat`，它会用 `-ExecutionPolicy Bypass` 启动 `start-game.ps1`。如果你手动运行 PowerShell 脚本，可以使用：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\start-game.ps1
```

### 端口 8000 被占用

手动启动时换一个端口即可，例如：

```powershell
python -m http.server 8010 --bind 127.0.0.1
```

然后访问：

```text
http://127.0.0.1:8010/
```

`start-game.bat` 会自动在 `8000-8010` 中选择可用端口。


## Architecture

- `index.html`
  - 页面入口。
  - 提供 `canvas#game`，尺寸为 `432x768`。
  - 通过 `<script type="module" src="./src/main.js">` 启动游戏。

- `src/main.js`
  - 创建 Canvas context。
  - 初始化 state、input、audio。
  - 加载素材。
  - 运行 `requestAnimationFrame` 主循环。
  - 使用 accumulator + `FIXED_TIMESTEP_SECONDS` 做固定时间步更新。

- `src/game/constants.js`
  - 游戏画布尺寸。
  - 球场边界。
  - 玩家、AI、击球、蓄力、计分、动画时间参数。

- `src/game/model.js`
  - 游戏状态机。
  - 玩家和对手移动。
  - 球飞行、弹地、落点、计分。
  - 普通击球、蓄力击球、必杀球。
  - AI 行为、暂停、重开、比赛流程。

- `src/game/input.js`
  - 键盘输入。
  - 触屏摇杆。
  - 触屏击球、必杀、暂停、重开、静音按钮。
  - 输入快照和一次性命令队列。

- `src/game/render.js`
  - 绘制球场、角色、球、轨迹、落点、HUD、按钮、反馈、结果面板和 cut-in。
  - 主要依赖 `assets.js` 提供的图集和切片映射。

- `src/game/assets.js`
  - 定义 `ASSET_PATHS`、`SPRITES`、`CHARACTER_ATLAS`。
  - 加载图片资源。
  - 根据角色动作、朝向和时间选择 atlas 帧。
  - 对 `vfx-sheet.png` 做 magenta chroma key 透明处理。

- `src/game/audio.js`
  - 使用 Web Audio API 合成击球、弹地、得分、蓄力、必杀和背景音乐。

## Asset Inventory

当前素材目录分为两类：

```text
public/assets/concepts/
public/assets/sprites/
```

`public/assets/concepts`：

- `court-sheet.png`
  - 球场、网、围栏、灯、记分牌、长椅、球车等场景图集。
- `ui-sheet.png`
  - HUD、摇杆、按钮等 UI 概念图集。
- `vfx-sheet.png`
  - 球、快速球、落点、击中特效等 VFX 图集。
  - 该图会经过 magenta chroma key 处理。

`public/assets/sprites`：

- `character-atlas-v4.png`
  - 默认男角色和红队男对手动作图集。
- `character-atlas-female-a-draft.png`
  - 青蓝女角色动作图集。
- `character-atlas-female-b-draft.png`
  - 紫发女角色动作图集。
- `character-atlas-chinese-female-draft-v2.png`
  - 梅影女角色动作图集。
- `*-source.png` / `*-checker.png`
  - 角色素材制作和检查用文件，不是游戏运行必需入口。
- `tennis-ball-v3.png`
  - 游戏内网球图片。
- `hit-spark.png`
  - 独立击中特效。
- `special-trail-v2.png`
  - 必杀球拖尾。
- `landing-ring.png`
  - 落点提示圈。
- `hit-button.png`
  - 触屏击球按钮。
- `sprint-button-winged-v1.png`
  - 触屏冲刺按钮。
- `special-button.png`
  - 触屏必杀按钮。
- `charge-meter-vertical.png`
  - 竖向蓄力槽。
- `manga-special-cutin-imagegen-v1.png`
  - 默认必杀球漫画 cut-in。
- `manga-game-result-imagegen-v1.png`
  - 默认单局结果漫画图。
- `manga-match-result-imagegen-v1.png`
  - 默认比赛结果漫画图。
- `candidates/cinematic-generated-v1/`
  - 不同角色使用的 special / game / match 漫画图候选资源，当前代码已有部分接入。

## Character Atlas Contract

角色图集是后续扩展角色时最重要的契约。优先保持这个规格不变，这样可以不改或少改代码。

当前角色 atlas：

```text
File: public/assets/sprites/character-atlas-v4.png
Canvas size: 1024x2560
Grid: 4 columns x 10 rows
Frame size: 256x256
Display size: 82x82
```

动作行定义：

```text
Row 0: player idle,    2 frames, fps 2
Row 1: player run,     4 frames, fps 10
Row 2: player hit,     4 frames, fps 12
Row 3: player special, 4 frames, fps 14
Row 4: player serve,   4 frames, fps 4

Row 5: rival idle,     2 frames, fps 2
Row 6: rival run,      4 frames, fps 10
Row 7: rival hit,      4 frames, fps 12
Row 8: rival special,  4 frames, fps 14
Row 9: rival serve,    4 frames, fps 4
```

代码位置：

- `src/game/assets.js`
  - `CHARACTER_ATLAS`
  - `getCharacterFrame(side, action, facing, clock)`

角色绘制规则：

- 每个单元格必须是 `256x256`。
- 角色脚底应在每帧大致相同位置，避免跑动或击球时上下跳动。
- 角色主体应居中，球拍可向外延伸，但不要被单元格裁切。
- 背景应透明；如果工具无法稳定输出透明背景，使用纯色背景后再抠图。
- 玩家和对手可以是不同角色，但必须共用相同动作行和帧数。

角色高度和大小范围：

- 默认男角色是当前视觉基准。
- 如果不设置 `visualScale`，建议源素材有效像素高度控制在：
  - `idle`: `150-175px`
  - `run`: `140-165px`
  - `hit`: `140-170px`
  - `special`: `135-175px`
  - `serve`: `155-180px`
- 游戏内目标视觉高度约为 `49-56px`，首页角色缩略图目标视觉高度约为 `32-37px`。
- 新角色如果源素材明显偏大或偏小，优先在 `CHARACTER_OPTIONS` 中配置 `visualScale` 和 `visualOffsetY`，不要让不同角色的游戏内视觉高度差距超过约 `10%`。
- 当前女性角色使用缩放配置对齐默认男角色：
  - `female-a`: `visualScale: 0.78`, `visualOffsetY: -6`, `thumbOffsetY: -4`
  - `female-b`: `visualScale: 0.74`, `visualOffsetY: -3`, `thumbOffsetY: -2`

角色 atlas 制作经验：

- 不能只看整张生成图是否好看，必须按 `256x256` 单元格逐帧检查。
- 生成器经常会画出看似 `4x10` 的图，但实际角色没有严格落在每个 `256x256` 网格内，直接切片会出现人物上下错位、腿脚被裁、相邻行串帧。
- 每个单元格必须留边：角色、球拍、头发、鞋子都不能碰到 `x=0`、`x=256`、`y=0`、`y=256`。
- 当前男角色脚底基准约为 `y=238`。新角色也应把脚底统一对齐到 `y=238` 左右，并在底部保留约 `18px` 空白。
- 同一动作行必须是连续动画，不是四个随机姿势。尤其检查：
  - `run`: 左脚前、过渡、右脚前、恢复，方向和身体角度要连续。
  - `hit`: ready、backswing、contact、follow-through，要像一次挥拍过程。
  - `serve`: ready、toss、racket up、follow-through，不能突然换身体比例。
- 同一角色的头大小、腿长、球拍大小、服装细节必须跨 40 帧保持一致。
- 不要在角色 atlas 里画独立 VFX、粒子、落点圈或大能量轨迹；这些应放到 VFX 图集。角色 atlas 里最多保留角色和球拍，发球帧里的球也要尽量小且贴近动作。
- 透明 PNG 和 source PNG 必须同步更新。`*-source.png` 用洋红背景保存，透明版用于游戏加载。
- 如果生成图不严格落格，优先从生成图中提取稳定的连续动作行，重新排进标准 `4列 x 10行` 网格，而不是只靠 CSS 或 `visualScale` 修补。
- 如果只调整首页缩略图，游戏内仍可能暴露腿脚裁切或动画跳帧；素材本身必须先过关。

梅影女角色本次踩坑记录：

- 第一版人物比例接近目标，但动作行不连续，像不同姿势拼贴。
- 后续版本虽然改善了比例，但多个帧脚底贴到单元格底边，首页和游戏内都出现腿脚显示不全。
- 只加 `thumbScale` 只能修首页，不能修游戏内显示。
- 正确处理方式是重建 `character-atlas-chinese-female-draft-v2-source.png` 和 `character-atlas-chinese-female-draft-v2.png`：
  - 从较稳定的连续动作行提取角色。
  - 重新排进标准 `1024x2560 / 4列 x 10行`。
  - 每帧脚底对齐 `y=238`。
  - 后 5 行复制前 5 行，保证 rival 行也连续、规范。
  - 保证所有帧不碰边。

推荐检查脚本：

```powershell
@'
from PIL import Image
from pathlib import Path

path = Path("public/assets/sprites/character-atlas-new.png")
im = Image.open(path).convert("RGBA")
print("size", im.size)

for row in range(10):
    touches = []
    heights = []
    for col in range(4):
        crop = im.crop((col * 256, row * 256, col * 256 + 256, row * 256 + 256))
        box = crop.getchannel("A").point(lambda a: 255 if a >= 24 else 0).getbbox()
        if not box:
            touches.append((col, "empty"))
            continue
        l, t, r, b = box
        heights.append(b - t)
        if l <= 0 or t <= 0 or r >= 256 or b >= 256:
            touches.append((col, box))
    print(row, "avg height", round(sum(heights) / len(heights), 1), "touches", touches)
'@ | python -
```

通过标准：

- `size` 必须是 `(1024, 2560)`。
- 每行必须有 4 个非空帧。
- `touches` 必须为空。
- `idle/run/hit/special/serve` 的有效高度应落在上面的推荐范围内。
- 把 atlas 加到首页后，必须同时截图检查首页缩略图和游戏内角色。

## Sprite Mapping

当前 `src/game/assets.js` 中的 `SPRITES` 定义了图集切片。新增或替换图集时，优先保持这些切片位置不变。

关键切片：

```text
court:
  image: court
  sx: 18
  sy: 18
  sw: 604
  sh: 958

uiTop:
  image: ui
  sx: 20
  sy: 24
  sw: 980
  sh: 170

uiDpad:
  image: ui
  sx: 732
  sy: 720
  sw: 240
  sh: 240

uiHit:
  image: ui
  sx: 458
  sy: 730
  sw: 160
  sh: 160

uiSpecial:
  image: ui
  sx: 302
  sy: 742
  sw: 112
  sh: 128

ballNormal:
  image: vfx
  sx: 48
  sy: 46
  sw: 62
  sh: 60

ballFast:
  image: vfx
  sx: 58
  sy: 1260
  sw: 178
  sh: 80

landingGood:
  image: vfx
  sx: 402
  sy: 748
  sw: 118
  sh: 74

landingPerfect:
  image: vfx
  sx: 232
  sy: 748
  sw: 120
  sh: 74

hitSpark:
  image: vfx
  sx: 364
  sy: 470
  sw: 156
  sh: 116
```

如果新增切片：

1. 先把图片放进 `public/assets/...`。
2. 在 `ASSET_PATHS` 中加路径。
3. 在 `loadGameAssets()` 中加载并返回。
4. 在 `SPRITES` 中加切片坐标。
5. 在 `render.js` 中使用 `drawSprite(ctx, assets, sprite, dx, dy, dw, dh)` 绘制。

## How To Add Or Replace Characters

推荐方式：替换 `character-atlas-v4.png`，保持尺寸和网格不变。

步骤：

1. 生成或绘制新角色 atlas。
2. 确保图片尺寸为 `1024x2560`。
3. 确保每帧为 `256x256`。
4. 确保动作行和帧数符合 `Character Atlas Contract`。
5. 覆盖或另存为新文件。
6. 如果覆盖原文件，不需要改代码。
7. 如果使用新文件名，修改 `src/game/assets.js` 中的 `ASSET_PATHS.characterAtlas`。
8. 启动本地服务器，检查 idle、run、hit、special、serve 是否正常。

如果要支持多个可选角色：

1. 为每个角色创建单独 atlas，例如：

```text
public/assets/sprites/character-atlas-school-blue.png
public/assets/sprites/character-atlas-rival-red.png
```

2. 在 `ASSET_PATHS` 中增加多个角色图集路径。
3. 修改 `loadGameAssets()` 返回多个 atlas。
4. 修改 `getCharacterFrame()` 或新增角色配置，让 player/rival 根据角色 id 选择不同 atlas。
5. 在状态中加入角色选择字段，例如 `state.player.characterId` 和 `state.rival.characterId`。

## How To Add Court/UI/VFX Assets

球场：

- 如果只替换视觉，优先保持 `court-sheet.png` 的大图切片位置不变。
- 如果改变球场比例或主 court 切片位置，需要同步修改 `SPRITES.court`。
- 如果改变可玩区域，需要同步修改 `src/game/constants.js` 中的 `COURT` 和 `SINGLES`。

UI：

- 触屏按钮和 HUD 目前主要由 `ui-sheet.png`、`hit-button.png`、`special-button.png`、`charge-meter-vertical.png` 提供。
- 替换按钮时，保持图像中心点和透明边距稳定，避免触屏按钮视觉和命中区域错位。

VFX：

- `vfx-sheet.png` 使用 magenta chroma key。
- 透明色规则在 `isChromaKeyPixel()` 中。
- 如果新 VFX 使用真实 alpha 透明，可以继续工作。
- 如果新 VFX 使用其他纯色背景，需要更新 chroma key 规则，或先离线抠图。

Cut-in：

- 当前 cut-in 图片尺寸为 `432x768`，和游戏画布一致。
- 替换 cut-in 时保持相同尺寸，最省事。
- 文件路径在 `ASSET_PATHS.specialCutin`、`ASSET_PATHS.gameResult`、`ASSET_PATHS.matchResult`。

## AI Asset Workflow

推荐工作流：

1. 先做可玩灰盒。
   - 用简单图形跑通移动、击球、计分、AI、触屏。
   - 不要一开始追求完整美术。

2. 固定资产规格。
   - 画布尺寸。
   - 图集尺寸。
   - 单帧尺寸。
   - 动作行。
   - 锚点和显示尺寸。

3. 生成一套垂直切片素材。
   - 一个完整球场。
   - 一套 player 动作。
   - 一套 rival 动作。
   - 球、落点、击中特效。
   - 基础 UI。
   - 一张必杀 cut-in。

4. 立刻接入游戏测试。
   - 检查角色脚底锚点。
   - 检查球拍是否被裁切。
   - 检查动画帧是否抖动。
   - 检查落点、轨迹、按钮是否清晰。
   - 检查手机尺寸下是否可读。

5. 再批量扩展。
   - 更多角色。
   - 更多球场皮肤。
   - 更多必杀 cut-in。
   - 更多 UI 风格和 VFX。

不要一次生成全部素材。游戏素材最容易出问题的地方不是“单张图不好看”，而是动作、尺寸、锚点、风格、透明背景和代码切片不一致。

## Prompt Templates

### Character Atlas

```text
Create an original anime sports pixel-art tennis character sprite atlas for a 2D vertical tennis game.

Canvas: 1024x2560.
Grid: 4 columns x 10 rows.
Each frame: 256x256.
Transparent background.
Pixel-art style with clean high-contrast outline, readable racket silhouette, vivid sportswear, consistent face and hair.

Rows:
0 player idle, 2 unique frames repeated across first 2 cells
1 player run, 4 frames
2 player forehand/backhand hit, 4 frames
3 player special shot with energy effect, 4 frames
4 player serve, 4 frames
5 rival idle, 2 unique frames repeated across first 2 cells
6 rival run, 4 frames
7 rival hit, 4 frames
8 rival special shot with energy effect, 4 frames
9 rival serve, 4 frames

Keep feet aligned to the same baseline in every frame.
Keep character centered in each 256x256 cell.
Do not crop racket, hair, shoes, or energy effects.
Original characters only. Do not copy existing anime, manga, game, school uniforms, logos, or character designs.
```

### Court Sheet

```text
Create an original pixel-art tennis court asset sheet for a 432x768 vertical 2D tennis game.

Include:
- one complete vertical tennis court scene
- net
- fence
- scoreboard
- lights
- bench
- ball cart
- court tiles and line tiles
- foliage and shadow strips

Style:
high-quality anime sports pixel art, crisp outlines, readable court lines, bright outdoor school-court atmosphere.

Keep the main court readable at 432x768.
Do not include copyrighted logos or real school names.
```

### UI Buttons

```text
Create pixel-art mobile game UI buttons for a vertical tennis game.

Include:
- circular hit button
- special shot button
- d-pad / virtual joystick
- pause button
- restart button
- sound toggle
- vertical charge meter

Style:
anime sports arcade UI, high contrast, readable on mobile, transparent background, no text baked into icons unless requested.
```

### VFX Sheet

```text
Create a pixel-art VFX sprite sheet for a 2D tennis game.

Include:
- normal tennis ball
- fast tennis ball streak
- landing ring
- perfect landing ring
- hit spark
- special shot trail
- small impact burst
- charge glow

Style:
bright arcade sports effects, cyan/yellow energy, transparent background or pure magenta background for chroma key.
Keep each effect isolated with enough padding.
```

### Manga Cut-in

```text
Create a 432x768 manga-style special shot cut-in image for an original anime sports tennis game.

Composition:
- dramatic tennis player close-up
- racket and glowing tennis ball
- speed lines and energy
- vertical mobile game framing
- no text

Style:
original anime sports illustration, high contrast, intense but clean, suitable as an overlay during a special shot.
Do not copy existing anime characters, uniforms, logos, or poses too closely.
```

## Integration Checklist

新增或替换素材后，逐项检查：

- 图片路径是否已加入 `ASSET_PATHS`。
- `loadGameAssets()` 是否加载并返回该资源。
- `SPRITES` 中的 `sx/sy/sw/sh` 是否对应正确切片。
- 角色 atlas 是否仍是 `1024x2560`。
- 角色单帧是否仍是 `256x256`。
- 角色显示尺寸 `82x82` 是否合适。
- 每个 `256x256` 单元格是否都有足够留白，且没有任何像素碰到单元格边界。
- 角色脚底是否统一对齐到约 `y=238`。
- 每一行动作是否是连续动画，而不是四个不相关的姿势。
- 同一角色在 40 帧里的头身比、腿长、服装、球拍大小是否一致。
- 角色 atlas 是否没有混入独立 VFX、粒子、落点圈或大能量轨迹。
- `*-source.png` 和透明 PNG 是否同步更新。
- idle/run/hit/special/serve 是否都能播放。
- 角色脚底是否稳定。
- 球拍和特效是否被裁切。
- 球场线条是否和 `COURT`、`SINGLES` 可玩区域匹配。
- 触屏按钮视觉位置是否和 `input.js` 命中区域匹配。
- VFX 背景是否透明，或 chroma key 是否能正确处理。
- cut-in 是否是 `432x768`。
- 本地服务器打开后浏览器控制台无资源加载错误。

## Licensing And Style Rules

- 当前素材按用户确认视为本项目可使用素材。
- 后续 AI 生成素材必须保留生成记录、提示词、来源和日期。
- 不要复制具体 IP 的人物、校服、标志、队徽、学校名、招式名或构图。
- 可以参考“原创运动番”“热血网球”“街机像素体育”的抽象风格方向。
- 如果使用第三方素材，必须记录许可证和来源链接。
- 商业发布前，需要再次确认所有 AI 工具和素材来源的使用条款。

## Git Checkpoint Workflow

后续每次较大的功能、素材或架构改动完成后，建议自动做一次 Git checkpoint。

项目级规则写在 `AGENTS.md`，后续 Codex 进入这个仓库时应按该规则执行：

1. 完成实现。
2. 运行相关检查。
3. 查看 `git status --short`。
4. 暂存本次相关文件。
5. 提交一个描述清楚的 commit。
6. 推送当前分支到 `origin`。

也可以手动运行脚本：

```powershell
.\scripts\git-checkpoint.ps1 -Message "Add character selection screen" -Push
```

不要在以下情况自动提交：

- 只是讨论方案或阅读代码。
- 实现还没完成。
- 检查失败且未修复。
- 改动里混入了和当前任务无关的用户文件。
- 用户明确要求不要提交或不要推送。
