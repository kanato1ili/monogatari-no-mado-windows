using System;
using System.Collections.Generic;
using System.Drawing;
using System.IO;
using System.Linq;

/// <summary>画面を使わずに確かめられるところ: 設定の保存・壊れた設定・物語のめぐり方・つくった物語・隠れ具合の計算</summary>
static class Tests
{
    static int bad;
    static void Is(bool ok, string what) { if (!ok) bad++; Console.WriteLine((ok ? "ok   " : "NG   ") + what); }

    static int Main(string[] a)
    {
        string works = a[0], file = Path.Combine(a[1], "s", "settings.json"); Func<Store> open = () => new Store(file, works);
        var s = open(); Is(s.All.Count() == 11 && s.Now.id == "ginga", "はじめは銀河鉄道の夜");
        Is(s.All.All(w => w.stops.Length == w.@short.Length && w.views.Length == 4), "場面と眺める場所の数");
        Is(s.Set("load", 99) && s.Num("load") == 10, "範囲の外は端に収める"); Is(!s.Set("load", "たくさん") && s.Num("load") == 10, "数でないものは捨てる");
        Is(!s.Set("view", "nowhere") && !s.Set("unknown", 1) && !s.Set("sound", 1), "知らない値と名前は捨てる");
        s.Choose("urashima"); s.Set("text", true); s.Save(); s.Save(); s = open(); Is(s.Now.id == "urashima" && s.On("text"), "しまって読み直す");
        File.WriteAllText(file, "{こわれた"); s = open(); Is(s.Now.id == "urashima", "壊れていたら控えから戻す");
        File.WriteAllText(file, "[1,2]"); File.WriteAllText(file + ".bak", "x"); s = open(); Is(s.Now.id == "ginga", "控えも壊れていたら初期値");
        foreach (var t0 in new[] { "", "null", "{\"favs\":5,\"mine\":\"x\",\"load\":null}" }) { File.WriteAllText(file, t0); s = open(); s.Tidy(); Is(s.All.Count() == 11 && s.Num("load") == 6, "おかしな中身でも始められる " + t0); }

        Is(s.Next(1).id == "taketori" && s.Next(-1).id == "ukishima", "全部をめぐる"); s.Set("favs", new object[] { "alice", "kaitei", "none", "alice" }); s.Tidy();
        Is(((string[])s.Values["favs"]).Length == 2 && s.Next(1).id == "kaitei" && s.Next(-1).id == "alice", "お気に入りの中をめぐる"); s.Set("favs", new object[] { "alice" }); Is(s.Next(1).id == "taketori", "お気に入りが1つなら全部");
        s.Set("rotate", 5); double t = 1e12, m = 60000; Is(!s.Turn(t) && !s.Turn(t + 4 * m) && s.Now.id == "ginga", "時間までは替えない"); Is(s.Turn(t + 5 * m) && s.Now.id == "taketori" && !s.Turn(t + 6 * m), "時間が来たら1つだけ替える"); Is(!s.Turn(t - 99 * m) && s.Now.id == "taketori", "時計が戻ったら数え直す");

        var r = new Dictionary<string, object> { { "id", "my12345678" }, { "title", "  とても長い題をつけてみたらどうなるか " }, { "words", "一行目/つづき\n\n二行目\n三\n四\n五" }, { "v", "ginga" }, { "s", "alice" }, { "f", "kaitei" }, { "c", "senya" }, { "n", "urashima" } };
        s.Set("mine", new object[] { r, new Dictionary<string, object> { { "v", "../x" } }, 3 }); var w0 = s.All.Last(); Is(s.All.Count() == 12 && w0.mine && w0.title.Length == 12 && w0.look == "ginga" && w0.stops[1] == "珊瑚の森", "つくった物語");
        s.Choose(w0.id); var p = s.Page(1920, 1080); Is(p.StartsWith("mix.html?app&v=ginga&s=alice&f=kaitei&c=senya&n=urashima&t=") && !p.Contains(" ") && p.EndsWith("#wallpaper") && Uri.UnescapeDataString(p).Contains("一行目／つづき/二行目/三/四&"), "つくった物語のページ");
        s.Save(); s = open(); Is(s.Now.id == w0.id && s.All.Count() == 12, "つくった物語をしまって読み直す"); s.Set("mine", new object[0]); s.Tidy(); Is(s.Now.id == "ginga", "消したら初めの物語へ");
        s.Set("sharp", true); Is(s.Page(1920, 1080).Contains("&px=2.07") && s.Page(7680, 4320).Contains("&px=8.3"), "画面どおりに描く画素数"); s.Set("fps", 0);
        Is(s.Wall(144, false, false, true).Contains("\"fps\":144") && s.Wall(144, true, false, true).Contains("\"fps\":30") && s.Wall(60, false, false, true).Contains("\"sound\":0"), "コマ数と音");

        s.Set("shadeAt", 2); s.Set("shade", 40); Is(s.Wall(60, false, false, true).Contains("\"winShade\":[2,0.4]"), "アイコンの後ろの暗さを渡す");

        var scr = new Rectangle(0, 0, 1920, 1080); Func<Rectangle[], double> seen = q => Native.Seen(scr, q.ToList());
        Is(seen(new Rectangle[0]) == 1 && seen(new[] { scr }) == 0 && seen(new[] { new Rectangle(0, 0, 1920, 1040) }) <= .05, "最大化で隠れる"); Is(seen(new[] { new Rectangle(0, 0, 960, 1040), new Rectangle(960, 0, 960, 1040) }) <= .05 && Math.Abs(seen(new[] { new Rectangle(0, 0, 960, 1080) }) - .5) < .02, "左右に並べても隠れる、半分なら見える"); Is(Native.Seen(new Rectangle(-1920, 0, 1920, 1080), new List<Rectangle> { scr }) == 1, "別の画面の窓では隠れない");
        Console.WriteLine(bad == 0 ? "すべて合格" : bad + "件失敗"); return bad;
    }
}
