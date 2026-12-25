# 独立した作品（作品名.html）の約束

壁紙アプリ「物語の窓」（Windows・Android 共通）に載る、1作品＝1ページの 3D 作品。**絵は作品ごとに一から作る。** `shell.js` が受け持つのはアプリとの約束（起動・停止・画質の自動調整・音の絞り・傾き・時刻・指・静止画）だけ。

## ページの形
- `<canvas id="gl">` を1枚、画面いっぱい（CSS で `position:fixed;inset:0;width:100%;height:100%`）。
- 読み込みは、この2行をこの順で。ほかの外部読み込みは Google Fonts の `<link>` だけ（アプリでは外される）。
  `<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js" integrity="sha384-CI3ELBVUz9XQO+97x6nwMDPosPR5XvsxW2ua7N1Xeygeh1IxtgqtCkGfQY9WWdHu" crossorigin="anonymous"></script>`
  `<script src="shell.js"></script>`
- `html.wall` では画面の部品（題・ボタンなど）を全部隠す。`html.wall.text` のときだけ、題字と一節を見せる（書体は `"Zen Antique"`）。canvas に透明度の切り替えをかけない。
- 壁紙でないとき（Artifact で見るとき）は、題・場面を選ぶボタン・次へのボタン・音のボタンを、作品に合わせた意匠で置く。

## Shell.begin({...}) に渡すもの
| 名前 | 中身 |
|---|---|
| `canvas` | canvas 要素 |
| `stops` | 場面の数（4〜6） |
| `first` | はじめの場面（省略 0） |
| `resize(W,H,dpr)` | 大きさが変わった。`dpr` は画質込みの倍率。描画先もここで作り直す |
| `step(dt,real)` | 時間を進める。**見た目はすべてここで進める**（`dt` は速さの設定込み、`real` は実時間）。`performance.now()` や `Date` を絵に使わない |
| `draw()` | いまの状態を1枚描く。何度呼んでも同じ絵になること |
| `go(from,to)` | 場面の移り変わりを始める |
| `busy()` | 移り変わりの途中か |
| `view(name,quick)` | 眺める場所。`shore`（基本）`front` `window` `air` の4つ。quick なら即座に |
| `tap(x,y)` `hover(x,y)` | 触れた所（-1〜1、上が正） |
| `drag(dx,dy)` `zoom(k)` | 見回す（動く範囲を必ず制限する）・寄る（壁紙では来ない） |
| `event()` | ときどき起こる小さな見せ場（流れ星の役） |
| `mark(i)` | 場面が決まった（題字やボタンの更新） |
| `audio(Sound)` | 音を初めて出すときに一度だけ。`Sound.ac` に作り、`Sound.bus`（直接）と `Sound.wet`（残響）へつなぐ。鳴らす前に必ず `Sound.ok` を見る。急に大きい音は禁止 |
| `fail(text)` | 描画できないときの知らせ |

使えるもの: `Shell.LEVEL`（1〜10。粒の数や水面の細かさを変える）、`Shell.lean.x/.y`（傾き。-1〜1×設定。カメラを少し回り込ませ、手前と奥のずれを見せる）、`Shell.sky`（`day` `dusk` `night` `am` `moon` `hour`。空と光の色に効かせる）、`Shell.FIN`＋`Shell.fin(uniform.value)`（最後の仕上げの着色器で `gl_FragColor=vec4(shellFin(c,uv),1.)`）。

## 守ること
- three.js は **r128**。`outputColorSpace`・`samples` などの新しい名前は無い。同梱はコアだけ（GLTFLoader・EffectComposer などは無い。必要なものは自分で書く）。画像・模型・音のファイルは使わず、すべてコードで作る。
- 乱数は種を固定した自前のものを使い、同じ時刻なら同じ絵にする。
- 1コマの重さ: `LEVEL 5`（既定）で、スマホで 60fps を狙う。三角形 30 万・描画の命令 80 回以内が目安。毎コマの大きな配列の作り直しは禁止。起動の用意は PC で 1.5 秒以内。
- 縦長 1080×2520（折りたたみの外画面）、ほぼ正方形 2184×1968（内画面）、横長のどれでも主役が画面に収まる。縦長では、上 1/4 は時計、下 1/5 はアイコンが重なる。
- 主役を白く飛ばさない。暗すぎて潰さない。

## 3.0 で決めたこと
- 画質の切り替えは `busy()` が終わるまで待つ。移り変わりの途中で描く大きさを変えると、絵が崩れる。
- `go` が失敗したら場面番号を進めない（`ginga:go …` を console に出す）。番号だけ進むと、ウィジェットの印と絵がずれる。
- 壁紙から停車場が変わったときは、行き先を覚えるだけにする。その場でも描くと、静止画を2回描いてしまう。
- 場面の数は作品ごとに違う（銀河鉄道の夜 6、四季浮島 4、ほかは 5）。数を決め打ちしない。ウィジェットの印も `k.stops.size` から描く。
