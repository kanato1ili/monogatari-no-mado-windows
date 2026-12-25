using System;
using System.Collections;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text;
using System.Web.Script.Serialization;

/// <summary>物語1つ。はじめからある作品は ui\works.json、つくった物語は設定の mine から作る</summary>
class Story
{
    public string id, title, by, go, vehicle, touch, look, page, lamp, line, deep;
    public string[] views, stops, @short;
    public bool mine;
}

/// <summary>設定。保存と読み込み、値の確かめ、次の物語の決め方</summary>
class Store
{
    public static readonly JavaScriptSerializer Json = new JavaScriptSerializer { MaxJsonLength = int.MaxValue };
    public static readonly string[] Views = { "shore", "front", "window", "air" };
    public static readonly int[] Rotate = { 0, 1, 3, 5, 10, 15, 30, 60, 120, 180, 360, 720, 1440 };

    static readonly Dictionary<string, object> Default = new Dictionary<string, object>
    {
        { "work", "ginga" }, { "stop", -1 }, { "every", 75 }, { "rotate", 0 }, { "favs", new string[0] }, { "mine", new object[0] }, { "view", "shore" },
        { "screens", "all" }, { "load", 6 }, { "sharp", false }, { "fps", 60 }, { "covered", true }, { "battery", "auto" }, { "remote", true }, { "gpu", "auto" },
        { "sound", false }, { "volume", 50 }, { "yield", true }, { "bright", 90 }, { "shadeAt", 0 }, { "shade", 50 }, { "clock", true }, { "text", false },
        { "speed", 1.0 }, { "meteor", 1.0 }, { "peek", .45 }, { "touch", true }, { "dbl", true }, { "keys", false }, { "guided", false }, { "turnAt", 0.0 },
    };
    // 数は下限と上限、言葉は選べるもの
    static readonly Dictionary<string, double[]> Range = new Dictionary<string, double[]>
    {
        { "stop", new[] { -1.0, 9 } }, { "every", new[] { 10.0, 3600 } }, { "rotate", new[] { 0.0, 1440 } }, { "load", new[] { 1.0, 10 } }, { "fps", new[] { 0.0, 60 } }, { "volume", new[] { 5.0, 100 } },
        { "bright", new[] { 30.0, 100 } }, { "shadeAt", new[] { 0.0, 3 } }, { "shade", new[] { 10.0, 90 } }, { "speed", new[] { .2, 4 } }, { "meteor", new[] { 0.0, 6 } }, { "peek", new[] { 0.0, 1 } }, { "turnAt", new[] { 0.0, 1e15 } },
    };
    static readonly Dictionary<string, string[]> Choice = new Dictionary<string, string[]> { { "view", Views }, { "battery", new[] { "auto", "go", "still" } }, { "gpu", new[] { "auto", "low", "high" } } };

    readonly Dictionary<string, object> v = new Dictionary<string, object>();
    readonly string file; readonly List<Story> built; List<Story> mine = new List<Story>();

    public Store(string file, string works)
    {
        this.file = file; built = Json.Deserialize<List<Story>>(File.ReadAllText(works, Encoding.UTF8));
        foreach (var w in built) { w.look = w.id; w.page = w.id + ".html?app"; }
        foreach (var k in Default) v[k.Key] = k.Value;
        foreach (var f in new[] { file, file + ".bak" })
        {
            if (!File.Exists(f)) continue;
            try { foreach (var k in Json.Deserialize<Dictionary<string, object>>(File.ReadAllText(f, Encoding.UTF8))) Set(k.Key, k.Value); break; }
            catch (Exception e) { Log.Write("設定を読めませんでした " + f + " " + e.Message); }
        }
        Tidy();
    }

    public void Save()
    {
        Directory.CreateDirectory(Path.GetDirectoryName(file)); var t = file + ".tmp"; File.WriteAllText(t, Json.Serialize(v), new UTF8Encoding(false));
        if (File.Exists(file)) File.Replace(t, file, file + ".bak"); else File.Move(t, file);   // 途中で電源が落ちても、前の設定が残る
    }

    /// <summary>知らない名前や形の違う値は捨て、数は範囲に収める。変わったら true</summary>
    public bool Set(string key, object val)
    {
        object d; if (val == null || !Default.TryGetValue(key, out d)) return false; object x;
        try
        {
            if (key == "favs") x = Strings(val);
            else if (key == "mine") { var l = Items(val).Select(Recipe).Where(r => r != null).Take(12).ToArray(); x = l; mine = l.Select(Make).ToList(); }
            else if (d is bool) { if (!(val is bool)) return false; x = val; }
            else if (d is string) { x = val as string; if (x == null || Choice.ContainsKey(key) && !Choice[key].Contains((string)x)) return false; }
            else { double n = Convert.ToDouble(val, CultureInfo.InvariantCulture); if (double.IsNaN(n)) return false; n = Math.Min(Range[key][1], Math.Max(Range[key][0], n)); x = d is int ? (object)(int)Math.Round(n) : n; }
        }
        catch (Exception) { return false; }
        bool same = key != "favs" && key != "mine" && x.Equals(v[key]); v[key] = x; return !same;
    }

    static IEnumerable<object> Items(object o) { return ((IEnumerable)o).Cast<object>(); }
    static string[] Strings(object o) { return Items(o).OfType<string>().Distinct().ToArray(); }

    /// <summary>前に選んだものが今は無いときの後始末</summary>
    public void Tidy()
    {
        if (All.All(w => w.id != Text("work"))) v["work"] = built[0].id;
        if (Num("stop") >= Now.stops.Length) v["stop"] = -1;
        v["favs"] = ((string[])v["favs"]).Where(f => All.Any(w => w.id == f)).ToArray();
    }

    public string Text(string k) { return (string)v[k]; }
    public bool On(string k) { return (bool)v[k]; }
    public double Num(string k) { return Convert.ToDouble(v[k], CultureInfo.InvariantCulture); }
    public Dictionary<string, object> Values { get { return new Dictionary<string, object>(v); } }
    public IEnumerable<Story> All { get { return built.Concat(mine); } }
    public Story Now { get { return All.FirstOrDefault(w => w.id == Text("work")) ?? built[0]; } }

    /* ── 物語を替える ── */
    public void Choose(string id) { if (All.Any(w => w.id == id)) { v["work"] = id; v["stop"] = -1; v["turnAt"] = 0.0; } }

    /// <summary>次（dir=-1 なら前）の物語。お気に入りが2つ以上あればその中を、無ければ全部をめぐる</summary>
    public Story Next(int dir)
    {
        var all = All.ToList(); var favs = (string[])v["favs"]; var list = favs.Length > 1 ? all.Where(w => favs.Contains(w.id)).ToList() : all; int at = all.IndexOf(Now);
        return dir > 0 ? list.FirstOrDefault(w => all.IndexOf(w) > at) ?? list[0] : list.LastOrDefault(w => all.IndexOf(w) < at) ?? list[list.Count - 1];
    }

    /// <summary>時間が来ていたら次の物語へ替えて true。初めて・時計が戻った・間隔を縮めたときは数え直すだけ</summary>
    public bool Turn(double now)
    {
        double every = Num("rotate") * 60000, due = Num("turnAt"); if (every <= 0) return false;
        if (due == 0 || due > now + every) { v["turnAt"] = now + every; return false; }
        if (now < due) return false;
        Choose(Next(1).id); v["turnAt"] = now + every; return true;
    }

    /* ── ページへ渡すもの ── */
    /// <summary>読み込むページ。これが変わったときだけ読み直す。画面どおりに描くときは画素数も渡す</summary>
    public string Page(int w, int h)
    {
        double px = On("sharp") ? Math.Min(8.3, w * (double)h / 1e6) : 0;
        return Now.page + "&deep=" + Now.deep + "&q=" + (int)Num("load") + (px > 0 ? "&px=" + px.ToString("0.00", CultureInfo.InvariantCulture) : "") + "#wallpaper";
    }

    public string Wall(int hz, bool eco, bool still, bool sound)
    {
        int fps = (int)Num("fps"); if (fps == 0) fps = Math.Max(30, Math.Min(240, hz)); if (eco) fps = 30;
        return Json.Serialize(new Dictionary<string, object> {
            { "view", Text("view") }, { "fps", fps }, { "stop", (int)Num("stop") }, { "every", Num("every") }, { "speed", Num("speed") }, { "meteor", Num("meteor") }, { "bright", Num("bright") / 100 },
            { "tilt", Num("peek") }, { "clock", On("clock") }, { "shadeAt", 0 }, { "shade", 0 }, { "winShade", new[] { Num("shadeAt"), Num("shade") / 100 } }, { "eco", eco }, { "still", still }, { "text", On("text") }, { "turn", false }, { "dbl", On("dbl") }, { "sound", sound && On("sound") ? Num("volume") / 100 : 0 } });
    }

    /* ── 物語メーカー ── */
    static readonly string[] Parts = { "v", "s", "f", "c", "n" };
    Dictionary<string, object> Recipe(object o)
    {
        var d = o as Dictionary<string, object>; if (d == null) return null; var r = new Dictionary<string, object>();
        foreach (var k in Parts) { object p; if (!d.TryGetValue(k, out p) || !built.Any(w => w.id == p as string && w.id != "ukishima")) return null; r[k] = p; }
        object id, t, w0; d.TryGetValue("id", out id); d.TryGetValue("title", out t); d.TryGetValue("words", out w0);
        r["id"] = (id as string ?? "").StartsWith("my") ? id : "my" + Guid.NewGuid().ToString("N").Substring(0, 8);
        r["title"] = Title(t as string); r["words"] = Words(w0 as string); return r;
    }
    static string Cut(string s, int n) { return s.Length <= n ? s : s.Substring(0, char.IsHighSurrogate(s[n - 1]) ? n - 1 : n); }
    public static string Title(string s) { s = Cut(string.Join(" ", (s ?? "").Split((char[])null, StringSplitOptions.RemoveEmptyEntries)), 12).Trim(); return s == "" ? "名のない物語" : s; }
    /// <summary>言葉は4行まで、1行16字まで（mix.js は / で行を分ける）</summary>
    public static string Words(string s) { return string.Join("\n", (s ?? "").Replace('/', '／').Split('\n').Select(l => Cut(l.Trim(), 16)).Where(l => l != "").Take(4)); }

    Story Make(Dictionary<string, object> r)
    {
        Func<string, Story> of = k => built.First(w => w.id == (string)r[k]); Func<string, string> esc = Uri.EscapeDataString; var c = of("c"); var f = of("f"); var u = of("v");
        return new Story {
            id = (string)r["id"], title = (string)r["title"], by = "わたしの物語", go = u.go, vehicle = u.vehicle, touch = of("s").touch, views = u.views, stops = f.stops, @short = f.@short, lamp = c.lamp, line = c.line, deep = c.deep, look = u.id, mine = true,
            page = "mix.html?app&" + string.Join("&", Parts.Select(k => k + "=" + r[k])) + "&t=" + esc((string)r["title"]) + "&b=" + esc("わたしの物語") + "&w=" + esc(((string)r["words"]).Replace('\n', '/')) };
    }
}

/// <summary>困ったときに見る記録。大きくなりすぎたら作り直す</summary>
static class Log
{
    public static string File; static readonly object gate = new object();
    public static void Write(string s)
    {
        if (File == null) return;
        try { lock (gate) { var f = new FileInfo(File); if (f.Exists && f.Length > 512 * 1024) f.Delete(); System.IO.File.AppendAllText(File, DateTime.Now.ToString("MM-dd HH:mm:ss ") + s + "\r\n", Encoding.UTF8); } }
        catch (IOException) { }
        catch (UnauthorizedAccessException) { }
    }
}
