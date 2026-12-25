using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Win32;

/// <summary>全体の世話役。壁紙の窓を画面ごとに置き、休ませ方を決め、通知領域と設定の画面をつなぐ</summary>
class Host : NativeWindow, IDisposable
{
    const string RunKey = @"Software\Microsoft\Windows\CurrentVersion\Run", Name = "MonogatariNoMado";
    readonly Store set;
    readonly string data, script;
    readonly NotifyIcon tray = new NotifyIcon();
    readonly List<Pane> panes = new List<Pane>();
    readonly Timer watch = new Timer { Interval = 400 }, mouse = new Timer { Interval = 33 }, save = new Timer { Interval = 500 }, rebuild = new Timer { Interval = 1200 };
    readonly uint taskbar = RegisterWindowMessage("TaskbarCreated");
    readonly Dictionary<string, Icon> icons = new Dictionary<string, Icon>();
    CoreWebView2Environment env;
    Desk desk;
    SettingsForm form;
    PanelForm panel;
    int stop, tick, quiet;
    bool paused, locked, dark, asleep, saver, lost, others, building, again, ending;
    Native.POINT last;
    string told = "";
    public event Action Changed;

    [DllImport("user32", CharSet = CharSet.Unicode)] static extern uint RegisterWindowMessage(string s);

    public Host(Store s, string dataDir)
    {
        set = s; data = dataDir; script = File.ReadAllText(Path.Combine(Web.Folder, "host.js"));
        CreateHandle(new CreateParams { Caption = Name });
        var g = new Guid("6fe69556-704a-47a0-8f24-c28d936fda47"); Native.RegisterPowerSettingNotification(Handle, ref g, 0);   // 画面の消灯
        Native.RegisterRawInputDevices(new[] { new Native.RAWDEV { Page = 1, Usage = 2, Flags = 0x100, Hwnd = Handle } }, 1, (uint)Marshal.SizeOf(typeof(Native.RAWDEV)));
        SystemEvents.DisplaySettingsChanged += Displays; SystemEvents.SessionSwitch += Session;
        rebuild.Tick += async delegate { rebuild.Stop(); await Build(); };
        save.Tick += delegate { save.Stop(); Keep(); };
        watch.Tick += delegate { Watch(); };
        mouse.Tick += delegate { Follow(); };
        Tray(); Keys();
    }

    public Store Set { get { return set; } }
    public CoreWebView2Environment Env { get { return env; } }
    public int Stop { get { return stop; } }
    public bool Paused { get { return paused; } }
    public IEnumerable<Pane> Panes { get { return panes; } }

    public async Task Start()
    {
        await Browser(); await Build(); watch.Start(); mouse.Start();
    }

    /* ── 窓を置く ── */
    IEnumerable<Screen> Targets()
    {
        var all = Screen.AllScreens.OrderBy(s => s.Primary ? 0 : 1).ThenBy(s => s.Bounds.X).ThenBy(s => s.Bounds.Y).ToList(); var k = set.Text("screens"); int n;
        if (k == "main") return all.Take(1);
        if (int.TryParse(k, out n) && n >= 1 && n <= all.Count) return new[] { all[n - 1] };
        return all;
    }

    async Task Build()
    {
        if (building) { again = true; return; }
        building = true;
        try
        {
            await Place();
        }
        catch (Exception e) { Log.Write("窓を置けませんでした " + e.Message); if (!ending && !lost) rebuild.Start(); }
        finally { building = false; }
        if (lost) Reopen(); else Watch();
    }

    async Task Place()
    {
        do
        {
            again = false;
            foreach (var p in panes) p.Js("window.Ginga&&Ginga.pause()");
            if (panes.Count > 0) await Task.Delay(350);
            foreach (var p in panes) p.Dispose();
            panes.Clear(); Hertz.Clear(); told = "";
            if (ending) return;
            desk = Desk.Find();
            if (desk == null || desk.Parent == IntPtr.Zero) { Log.Write("デスクトップの窓が見つかりません"); rebuild.Start(); return; }   // エクスプローラーがまだ起きていない
            panes.AddRange(Targets().Select((s, i) => new Pane(s, i == 0, desk)));
            foreach (var p in panes.ToArray())
            {
                if (ending || lost) break;
                if (p.First) p.Stopped += i => { stop = i; Tell(); };
                p.Said += m => { if (m.StartsWith("error")) Log.Write(m); };
                p.Broken += Reopen;
                await p.Open(env, script);
            }
            if (ending || lost) return;
            Log.Write("窓を置きました " + panes.Count + "枚 " + (desk.Raised ? "新しい組み立て" : "以前の組み立て"));
        } while (again && !ending);
    }

    async Task Browser()
    {
        var e = await Web.Start(Path.Combine(data, "browser"), set.Text("gpu")); env = e;
        e.BrowserProcessExited += (o, a) => { if (e == env && a.BrowserProcessExitKind == CoreWebView2BrowserProcessExitKind.Failed) Reopen(); };   // 窓が1枚も無いときに落ちても気づけるように
    }

    /// <summary>ブラウザー側が丸ごと落ちたとき。環境から作り直す</summary>
    async void Reopen()
    {
        lost = true; if (building || ending) return;   // 置いている途中なら、終わりしだい作り直す
        building = true; bool ok = false;
        if (form != null) form.Dispose(); if (panel != null) panel.Dispose();   // 開いていた画面も同じブラウザーなので、一緒に閉じる
        for (int i = 0; !ok && !ending; i++)
        {
            await Task.Delay(Math.Min(60000, 3000 << Math.Min(i, 5)));
            try { if (!ending) { await Browser(); ok = true; } }
            catch (Exception e) { Log.Write("作り直せません " + e.Message); }
        }
        building = false; lost = false;
        if (!ending) await Build();
    }

    void Displays(object s, EventArgs e) { rebuild.Stop(); rebuild.Start(); }
    void Session(object s, SessionSwitchEventArgs e)
    {
        switch (e.Reason)
        {
            case SessionSwitchReason.SessionLock: case SessionSwitchReason.ConsoleDisconnect: case SessionSwitchReason.RemoteDisconnect: locked = true; break;
            case SessionSwitchReason.SessionUnlock: case SessionSwitchReason.ConsoleConnect: case SessionSwitchReason.RemoteConnect: locked = false; break;
        }
        Watch();
    }

    /* ── 動かすか休むか ── */
    enum Rest { Go, Eco, Still }
    public bool Awake;   // 試験用: 画面が消えていても動かす
    bool Off { get { return !Awake && (locked || dark || asleep || saver); } }
    bool Remote { get { return set.On("remote") && SystemInformation.TerminalServerSession; } }
    Rest Power()
    {
        if (Remote && !Awake) return Rest.Still;
        var k = set.Text("battery"); Native.POWER p;
        if (k == "go" || !Native.GetSystemPowerStatus(out p) || p.Ac != 0) return Rest.Go;
        return k == "still" || p.Saver == 1 || p.Percent <= 20 ? Rest.Still : Rest.Eco;
    }

    public string Status
    {
        get
        {
            if (paused) return "一時停止しています";
            if (panes.Count == 0) return "用意しています";
            if (Off) return "画面が消えている間は休みます";
            if (Remote && !Awake) return "リモート接続中なので、動かない1枚の絵にしています";
            if (panes.All(p => !p.Seen)) return "窓で隠れているので休んでいます";
            var r = Power();
            return r == Rest.Eco ? "バッテリーで動いているので、控えめに動かしています" : r == Rest.Still ? "バッテリーを守るため、動かない1枚の絵にしています" : "動いています";
        }
    }

    void Watch()
    {
        if (ending || building || panes.Count == 0) return; tick++; saver = Native.Saver();
        if (!Native.IsWindow(desk.Parent) || panes.Any(p => !Native.IsWindow(p.Handle))) { if (!rebuild.Enabled) rebuild.Start(); return; }
        if (tick % 8 == 0 && desk.Raised && panes.All(p => p.Handle != Native.GetWindow(desk.Icons, 2))) foreach (var p in panes) desk.Order(p.Handle);   // もとの壁紙が前に出たら並べ直す
        if (!paused && !Off && set.Turn((DateTime.UtcNow - new DateTime(1970, 1, 1)).TotalMilliseconds)) { stop = 0; Later(); return; }
        if (!set.On("sound") || !set.On("yield")) { others = false; quiet = 0; }
        else if (tick % 3 == 0) { if (Audio.Others(Own())) quiet = 4; else if (quiet > 0) quiet--; others = quiet > 0; }
        var covers = set.On("covered") ? Native.Covers() : new List<Rectangle>(); var rest = Power();
        foreach (var p in panes)
        {
            var b = p.Screen.Bounds;
            if (Native.Seen(b, covers) > .05) { p.Hidden = 0; p.Seen = true; } else if (++p.Hidden >= 3) p.Seen = false;
            p.Go(set.Page(b.Width, b.Height));
            p.Set(set.Wall(Hz(p.Screen), rest == Rest.Eco, rest == Rest.Still, p.First && !others), !paused && !Off && p.Seen);
        }
        if (Status != told) { told = Status; Tell(); }
    }

    ICollection<int> Own()
    {
        var l = new List<int> { Process.GetCurrentProcess().Id };
        try { foreach (var p in env.GetProcessInfos()) l.Add(p.ProcessId); } catch (COMException) { }
        return l;
    }

    [DllImport("user32")] static extern IntPtr GetDC(IntPtr h);
    [DllImport("gdi32", CharSet = CharSet.Unicode)] static extern IntPtr CreateDC(string driver, string dev, string port, IntPtr m);
    [DllImport("gdi32")] static extern int GetDeviceCaps(IntPtr dc, int i);
    [DllImport("gdi32")] static extern bool DeleteDC(IntPtr dc);
    static readonly Dictionary<string, int> Hertz = new Dictionary<string, int>();
    /// <summary>画面の書き換えの速さ（1秒に何回か）</summary>
    static int Hz(Screen s)
    {
        int n; if (Hertz.TryGetValue(s.DeviceName, out n)) return n;
        var dc = CreateDC(s.DeviceName, null, null, IntPtr.Zero); n = dc == IntPtr.Zero ? 60 : GetDeviceCaps(dc, 116); if (dc != IntPtr.Zero) DeleteDC(dc);
        return Hertz[s.DeviceName] = n > 1 ? n : 60;
    }

    /* ── マウス ── のぞき込みは 1/30 秒ごとに位置を見るだけ。押したことは生の入力で知る（横取りはしない） */
    void Follow()
    {
        Native.POINT c;
        if (paused || Off || panes.Count == 0 || desk == null || !Native.GetCursorPos(out c) || c.X == last.X && c.Y == last.Y) return;
        last = c;
        foreach (var p in panes)
        {
            if (!p.Seen || !p.Screen.Bounds.Contains(c.X, c.Y)) continue;
            if (set.Num("peek") > 0) p.Point("move", c);
            if (set.On("touch") && desk.Hit(c)) p.Point("hover", c);
        }
    }

    bool held; Native.POINT from;
    void Button(ushort f)
    {
        Native.POINT c; if (!set.On("touch") || desk == null || !Native.GetCursorPos(out c)) return;
        if ((f & 1) != 0) { held = desk.Hit(c); from = c; }
        if ((f & 2) == 0 || !held) return;
        held = false; if (Math.Abs(c.X - from.X) + Math.Abs(c.Y - from.Y) > 8) return;   // 範囲選択は触ったことにしない
        var t = new Timer { Interval = 25 };   // 選択が決まるのを待ち、アイコンの上なら何もしない
        t.Tick += delegate { t.Dispose(); if (ending || desk == null || desk.Selected() > 0) return; foreach (var p in panes) if (p.Screen.Bounds.Contains(c.X, c.Y)) p.Point("tap", c); };
        t.Start();
    }

    protected override void WndProc(ref Message m)
    {
        if (m.Msg == 0x00FF) Raw(m.LParam);
        else if (m.Msg == 0x0312) { int i = m.WParam.ToInt32() - 1; if (i >= 0 && i < 4) Do(new[] { "scene", "next", "prev", "pause" }[i]); }
        else if (m.Msg == 0x0218 && m.WParam.ToInt64() == 0x8013) { dark = Marshal.ReadInt32(m.LParam, 20) == 0; Watch(); }
        else if (m.Msg == 0x0218 && (m.WParam.ToInt64() == 4 || m.WParam.ToInt64() == 7 || m.WParam.ToInt64() == 18)) { asleep = m.WParam.ToInt64() == 4; Watch(); }   // スリープに入る・戻る
        else if (taskbar != 0 && m.Msg == taskbar) { Log.Write("エクスプローラーが起き直しました"); rebuild.Stop(); rebuild.Start(); }
        base.WndProc(ref m);
    }

    void Raw(IntPtr h)
    {
        int head = 8 + 2 * IntPtr.Size; uint size = 0; Native.GetRawInputData(h, 0x10000003, IntPtr.Zero, ref size, (uint)head);
        if (size == 0 || size > 4096) return; var b = Marshal.AllocHGlobal((int)size);
        try
        {
            if (Native.GetRawInputData(h, 0x10000003, b, ref size, (uint)head) != size || Marshal.ReadInt32(b) != 0) return;
            var f = (ushort)Marshal.ReadInt16(b, head + 4); if ((f & 3) != 0) Button(f);
        }
        finally { Marshal.FreeHGlobal(b); }
    }

    /* ── 操作 ── */
    public void Do(string what)
    {
        int i;
        if (what == "scene") foreach (var p in panes) p.Js("window.Ginga&&Ginga.next()");
        else if (what == "next" || what == "prev") Choose(set.Next(what == "next" ? 1 : -1).id);
        else if (what == "pause") { paused = !paused; Later(); }
        else if (what == "settings") Settings();
        else if (what == "quit") Quit();
        else if (what.StartsWith("go:") && int.TryParse(what.Substring(3), out i) && i >= 0 && i < set.Now.stops.Length) foreach (var p in panes) p.Js("window.Ginga&&Ginga.go(" + i + ")");
    }

    public void Choose(string id) { if (id == null || id == set.Now.id) return; set.Choose(id); stop = 0; Later(); }

    public void Put(string key, object val)
    {
        if (key == "work") { Choose(val as string); return; }
        if (key == "turnAt") return;   // 数えるのはアプリの側だけ
        string gpu = set.Text("gpu"), screens = set.Text("screens"), was = set.Now.id;
        if (!set.Set(key, val)) return;
        if (key == "rotate") set.Set("turnAt", 0);
        set.Tidy(); if (set.Now.id != was) stop = 0;
        if (key == "keys") Keys();
        if (set.Text("screens") != screens) { rebuild.Stop(); rebuild.Start(); }
        Later();
        if (set.Text("gpu") != gpu) Restart();
    }

    void Later() { save.Stop(); save.Start(); Watch(); Tell(); }
    void Keep()
    {
        try { set.Save(); }
        catch (IOException e) { Log.Write("設定をしまえません " + e.Message); }
        catch (UnauthorizedAccessException e) { Log.Write("設定をしまえません " + e.Message); }
    }
    void Tell() { Face(); if (Changed != null) Changed(); }

    void Keys()
    {
        uint[] vk = { 0x23, 0x22, 0x21, 0x13 };   // Ctrl+Alt＋ End・PageDown・PageUp・Pause
        for (int i = 0; i < 4; i++)
        {
            Native.UnregisterHotKey(Handle, i + 1);
            if (set.On("keys") && !Native.RegisterHotKey(Handle, i + 1, 0x4003, vk[i])) Log.Write("ショートカットキーがほかのアプリと重なっています " + i);
        }
    }

    static string Command { get { return "\"" + Application.ExecutablePath + "\" --quiet"; } }
    public static bool AutoStart
    {
        get { using (var k = Registry.CurrentUser.OpenSubKey(RunKey)) return k != null && (k.GetValue(Name) as string) == Command; }
        set { using (var k = Registry.CurrentUser.CreateSubKey(RunKey)) if (value) k.SetValue(Name, Command); else k.DeleteValue(Name, false); }
    }

    /* ── 通知領域 ── */
    void Tray()
    {
        var m = new ContextMenuStrip(); Func<string, string, ToolStripItem> add = (t, w) => m.Items.Add(t, null, delegate { Do(w); });
        add("次の場面へ", "scene"); add("次の物語", "next"); add("前の物語", "prev");
        var list = new ToolStripMenuItem("物語をえらぶ"); list.DropDownItems.Add("…"); m.Items.Add(list);
        var pause = add("一時停止", "pause"); m.Items.Add(new ToolStripSeparator()); add("設定…", "settings"); add("終了（もとの壁紙に戻す）", "quit");
        m.Opening += delegate
        {
            pause.Text = paused ? "動かす" : "一時停止"; list.DropDownItems.Clear();
            foreach (var w in set.All) { var id = w.id; list.DropDownItems.Add(new ToolStripMenuItem(w.title.Replace("&", "&&"), null, delegate { Choose(id); }) { Checked = id == set.Now.id }); }
        };
        tray.ContextMenuStrip = m; tray.MouseClick += (s, e) => { if (e.Button == MouseButtons.Left) Panel(); };
        Face(); tray.Visible = true;
    }

    /// <summary>通知領域の絵を、今の物語に合わせる</summary>
    void Face()
    {
        var w = set.Now; Icon i;
        if (!icons.TryGetValue(w.look, out i))
        {
            var f = Path.Combine(Web.Folder, "art", w.look + ".ico");
            icons[w.look] = i = File.Exists(f) ? new Icon(f, SystemInformation.SmallIconSize) : Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        }
        if (tray.Icon != i) tray.Icon = i;
        var t = "物語の窓 — " + w.title; if (tray.Text != t) tray.Text = t;
    }

    public void Settings()
    {
        if (env == null || ending) return;
        if (form == null || form.IsDisposed) form = new SettingsForm(this);
        form.Show(); if (form.WindowState == FormWindowState.Minimized) form.WindowState = FormWindowState.Normal;
        form.Activate(); Native.SetForegroundWindow(form.Handle);
    }
    void Panel() { if (env == null || ending) return; if (panel == null || panel.IsDisposed) panel = new PanelForm(this); panel.Toggle(); }

    /* ── 終わる ── */
    public async void Quit() { if (ending) return; await Close(); Application.Exit(); }
    async void Restart()
    {
        if (ending) return; await Close(); Program.Release();
        Process.Start(new ProcessStartInfo(Application.ExecutablePath, Program.Again) { UseShellExecute = false }); Application.Exit();
    }
    async Task Close()
    {
        ending = true; foreach (var t in new[] { watch, mouse, save, rebuild }) t.Stop(); Keep();
        foreach (var p in panes) p.Js("window.Ginga&&Ginga.pause()"); await Task.Delay(400);   // 音を絞りきってから
        if (form != null) form.Dispose(); if (panel != null) panel.Dispose();
        var gone = new TaskCompletionSource<bool>(); if (env != null) env.BrowserProcessExited += delegate { gone.TrySetResult(true); };
        foreach (var p in panes) p.Dispose(); panes.Clear(); tray.Visible = false;
        if (env != null) await Task.WhenAny(gone.Task, Task.Delay(6000));   // ブラウザー側が終わるのを待つ。残っていると、次の起動が前の指定を引きずる
        if (desk != null && !desk.Raised) Native.SystemParametersInfo(0x14, 0, null, 0);   // 以前の組み立てでは、もとの壁紙を描き直させる
    }

    public void Dispose()
    {
        SystemEvents.DisplaySettingsChanged -= Displays; SystemEvents.SessionSwitch -= Session; tray.Dispose();
        if (Handle != IntPtr.Zero) DestroyHandle();
    }
}
