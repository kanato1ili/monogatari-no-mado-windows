using System;
using System.Drawing;
using System.Globalization;
using System.IO;
using System.Runtime.InteropServices;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;

/// <summary>画面1枚ぶんの壁紙。アイコンの後ろに置いた窓の中で、物語のページを動かす</summary>
class Pane : NativeWindow, IDisposable
{
    public readonly Screen Screen;
    public readonly bool First;
    public bool Seen = true;                    // 今、少しでも見えているか
    public int Hidden;                          // 続けて隠れていた回数
    public event Action<int> Stopped;
    public event Action<string> Said;
    public event Action Broken;
    CoreWebView2Controller view;
    string page, wall = "", want;
    bool run, ready, moving, dead;
    int fails;
    readonly Timer retry = new Timer();

    public Pane(Screen s, bool first, Desk desk)
    {
        Screen = s; First = first; var b = s.Bounds;
        retry.Tick += delegate { retry.Stop(); if (dead || view == null) return; ready = false; try { view.CoreWebView2.Reload(); } catch (InvalidOperationException) { } catch (COMException) { } };
        const int child = 0x40000000, clip = 0x06000000;
        Native.RECT p; Native.GetWindowRect(desk.Parent, out p);
        CreateHandle(new CreateParams { X = b.X - p.L, Y = b.Y - p.T, Width = b.Width, Height = b.Height, Parent = desk.Parent, Style = child | clip, ExStyle = 0x08000000 | (desk.Raised ? Native.WS_EX_LAYERED : 0) });
        if (desk.Raised) Native.SetLayeredWindowAttributes(Handle, 0, 255, 2);
        desk.Order(Handle);
        Native.SetWindowPos(Handle, IntPtr.Zero, 0, 0, 0, 0, 0x1 | 0x2 | 0x4 | 0x10 | 0x40);   // 並べてから見せる
    }

    public async Task Open(CoreWebView2Environment env, string script)
    {
        if (dead) return; var v = await env.CreateCoreWebView2ControllerAsync(Handle);
        if (dead) { v.Close(); return; }
        v.Bounds = new Rectangle(System.Drawing.Point.Empty, Screen.Bounds.Size);
        v.DefaultBackgroundColor = Color.FromArgb(255, 4, 8, 20);
        await Web.Setup(v.CoreWebView2, script);
        if (dead) { v.Close(); return; }
        v.CoreWebView2.WebMessageReceived += (s, e) => { string m; try { m = e.TryGetWebMessageAsString(); } catch (ArgumentException) { return; } Hear(m); };
        v.CoreWebView2.NavigationCompleted += (s, e) =>
        {
            if (dead) return;
            if (!e.IsSuccess) { Log.Write("読み込めません " + e.WebErrorStatus); Again(); return; }
            ready = true; Apply();
        };
        v.CoreWebView2.ProcessFailed += (s, e) =>
        {
            Log.Write("描画が止まりました " + e.ProcessFailedKind + " " + e.Reason); if (dead) return;
            if (e.ProcessFailedKind == CoreWebView2ProcessFailedKind.BrowserProcessExited) { if (Broken != null) Broken(); }
            else if (e.ProcessFailedKind == CoreWebView2ProcessFailedKind.RenderProcessExited) Again();
        };
        view = v;
        if (want != null) { var w = want; want = null; Go(w); }
    }

    /// <summary>続けて失敗するときは、間をあけて読み直す（2秒から、最長1分）</summary>
    void Again() { ready = false; retry.Interval = Math.Min(60000, 2000 << Math.Min(fails++, 5)); retry.Start(); }

    void Hear(string m)
    {
        if (m == null || dead) return; int i;
        if (m.StartsWith("ginga:drawn")) fails = 0;
        else if (m == "ginga:context-lost") Again();
        else if (m.StartsWith("ginga:stop=") && int.TryParse(m.Substring(11), out i) && Stopped != null) Stopped(i);
        if (Said != null) Said(m);
    }

    /// <summary>ページを替える。幕を下ろし、音を絞りきってから読み込む</summary>
    public async void Go(string p)
    {
        if (view == null || moving) { want = p; return; }
        if (p == page) return;
        moving = true;
        try
        {
            if (page != null) { Js("window.Win&&Win.veil(1);window.Ginga&&Ginga.pause()"); await Task.Delay(run && Seen ? 950 : 350); }
            if (dead) return;
            page = p; ready = false; retry.Stop(); view.CoreWebView2.Navigate(Web.Base + p);
        }
        catch (InvalidOperationException) { page = null; }   // ブラウザー側が落ちた直後。Broken から作り直す
        catch (COMException) { page = null; }
        finally { moving = false; }
        if (want != null && !dead) { var w = want; want = null; Go(w); }
    }

    public void Set(string json, bool go) { if (wall == json && run == go) return; wall = json; run = go; Apply(); }

    void Apply()
    {
        if (!ready || moving || dead) return;
        Js("window.Win&&Win.set(" + wall + ");window.Ginga&&(Ginga.wall(" + wall + "),Ginga." + (run ? "resume" : "pause") + "())");
        try { view.CoreWebView2.MemoryUsageTargetLevel = run ? CoreWebView2MemoryUsageTargetLevel.Normal : CoreWebView2MemoryUsageTargetLevel.Low; }
        catch (NotImplementedException) { }   // 古いランタイムには無い
        catch (InvalidOperationException) { }
        catch (COMException) { }
    }

    public async void Js(string s)
    {
        if (view == null || dead) return;
        try { await view.CoreWebView2.ExecuteScriptAsync(s); }
        catch (InvalidOperationException) { }
        catch (COMException) { }
    }

    /// <summary>画面の座標を、窓の中の 0〜1 で渡す</summary>
    public void Point(string what, Native.POINT p)
    {
        if (!ready || !run) return; var b = Screen.Bounds; var c = CultureInfo.InvariantCulture;
        Js("window.Win&&Win." + what + "(" + ((p.X - b.X) / (double)b.Width).ToString("0.0000", c) + "," + ((p.Y - b.Y) / (double)b.Height).ToString("0.0000", c) + ")");
    }

    public async Task Shot(string file) { if (view != null) using (var f = File.Create(file)) await view.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png, f); }

    public void Dispose()
    {
        if (dead) return; dead = true; retry.Dispose();
        if (view != null) { try { view.Close(); } catch (InvalidOperationException) { } catch (COMException) { } view = null; }
        if (Handle != IntPtr.Zero) DestroyHandle();
    }
}

/// <summary>同梱のページだけを開く、ブラウザーの共通の決まり</summary>
static class Web
{
    public const string Base = "https://monogatari.invalid/";
    public static string Folder;   // exe の隣の web フォルダー

    public static async Task Setup(CoreWebView2 c, string script)
    {
        c.SetVirtualHostNameToFolderMapping("monogatari.invalid", Folder, CoreWebView2HostResourceAccessKind.DenyCors);
        var s = c.Settings;
        s.AreDevToolsEnabled = s.AreDefaultContextMenusEnabled = s.IsStatusBarEnabled = s.IsZoomControlEnabled = s.AreBrowserAcceleratorKeysEnabled = false;
        s.IsPasswordAutosaveEnabled = s.IsGeneralAutofillEnabled = s.IsReputationCheckingRequired = false;
        c.NavigationStarting += (o, e) => { if (!e.Uri.StartsWith(Base)) e.Cancel = true; };
        c.NewWindowRequested += (o, e) => e.Handled = true;
        c.PermissionRequested += (o, e) => e.State = CoreWebView2PermissionState.Deny;
        c.DownloadStarting += (o, e) => e.Cancel = true;
        if (script != null) await c.AddScriptToExecuteOnDocumentCreatedAsync(script);
    }

    public static Task<CoreWebView2Environment> Start(string data, string gpu)
    {
        // 音を操作なしで鳴らせるようにし、「見えない窓」とみなされて止められるのを防ぐ（止めるかどうかは自分で決める）
        var a = "--autoplay-policy=no-user-gesture-required --disable-features=CalculateNativeWinOcclusion --disable-backgrounding-occluded-windows --disable-renderer-backgrounding --disable-background-timer-throttling";
        if (gpu == "low") a += " --force_low_power_gpu"; else if (gpu == "high") a += " --force_high_performance_gpu";
        return CoreWebView2Environment.CreateAsync(null, data, new CoreWebView2EnvironmentOptions(a, "ja"));
    }
}
