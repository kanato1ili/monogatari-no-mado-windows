# 物語の窓 for Windows — 動く3Dの壁紙

Windows のデスクトップが、11の物語をのぞく窓になります。アイコンの後ろで 3D の景色が動き続ける壁紙アプリです。個人が作った非公式のアプリです。

**[ダウンロード（zip）](https://github.com/kanato1ili/monogatari-no-mado-windows/releases/latest/download/MonogatariNoMado.zip)**（Windows 10 / 11、64ビット）

![11の物語と、物語メーカーの画面](preview.jpg)

銀河鉄道の夜／竹取物語／七夕／浦島太郎／雪の女王／海底二万里／千夜一夜物語／人魚姫／不思議の国のアリス／ピーター・パン／四季浮島

Android 版は [monogatari-no-mado](https://github.com/kanato1ili/monogatari-no-mado) にあります。

## 使い方

1. zip の中身を、フォルダーごと好きな場所に取り出します（zip を開いたまま実行しないでください）。
2. `MonogatariNoMado.exe` を開くと、壁紙が動き始め、設定の画面が出ます。
3. 設定の画面は閉じてかまいません。画面の右下、時計のそばの絵を押すと操作盤が開きます。

署名を付けていないので、初めて開くときに Windows の警告が出ることがあります。このページから入手したものなら、「詳細情報」→「実行」で開けます。気になる場合は、下の手順で自分でも組み立てられます。

やめるときは、時計のそばの絵を右クリックして「終了」を選びます。もとの壁紙に戻ります。

消すときは、設定の「Windows の開始時に動かす」を切ってから終了し、取り出したフォルダーと `%LOCALAPPDATA%\MonogatariNoMado` を消してください。

## 必要なもの

- Windows 10 / 11（64ビット）
- Microsoft Edge WebView2 ランタイム（Windows 11 には初めから入っています）

動きが重いときは、設定の「3Dの負荷」を下げてください。外との通信はしません。

動作を確かめたのは Windows 11 のパソコン1台です。Windows 10 や、画面を2枚以上つないだ環境では、まだ試していません。

## コードのしくみ

絵はすべて、画像や 3D モデルを使わずコードで描いています（three.js と GLSL）。C# のアプリが、それを WebView2 でデスクトップのアイコンの後ろに映します。

| 場所 | 中身 |
|---|---|
| `alice.html` など10個の `作品名.html` | 1作品1ファイルの 3D 作品 |
| `shell.js` | 作品とアプリをつなぐ共通部分。約束は [docs/SHELL.md](docs/SHELL.md) |
| `index.html`、`main.js`、`kit.js`、`shaders.js`、`sound.js` | 「銀河鉄道の夜」 |
| `works/`、`mix.js` | 「物語メーカー」の部品 |
| `windows/src/` | 壁紙として映す C# のアプリ |
| `windows/ui/` | 設定画面と操作盤 |
| `assets/` | three.js、書体、一覧に使う絵 |

### 組み立て

.NET SDK は要りません。Windows に入っている C# のコンパイラーを使います。必要なのは Python 3 と Pillow です。

```
pip install pillow
python windows/build.py test
```

できたものは `windows/out/` に入ります。

## ライセンス

[MIT License](LICENSE) です。このリポジトリのコードと絵は、**自由に使い、改変し、流用してかまいません。** 商用でも、連絡は要りません。

- お願いするのは1つだけです。コードをコピーして配るときは、`LICENSE` の著作権表示と許諾文を一緒に入れてください。
- 無保証です。使って起きた問題の責任は負えません。

同梱している three.js、書体 Zen Antique、Microsoft Edge WebView2 SDK は、それぞれのライセンスに従います。詳しくは [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) をご覧ください。
