using System;
using System.Collections.Generic;
using System.Drawing;
using System.Linq;
using System.Runtime.InteropServices;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;

/// <summary>同梱のページを1枚載せた窓。設定の画面と、通知領域の操作盤のもと</summary>
abstract class PageForm : Form
{
    protected readonly Host host;
    readonly string page;
    static readonly Icon mark = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
    CoreWebView2Controller view;

    protected PageForm(Host h, string p)
    {
        host = h; page = p; BackColor = Color.FromArgb(9, 14, 34); AutoScaleMode = AutoScaleMode.None; StartPosition = FormStartPosition.Manual;
        Icon = mark; host.Changed += Send;
    }

    protected override async void OnHandleCreated(EventArgs e)
    {
        base.OnHandleCreated(e); int on = 1; Native.DwmSetWindowAttribute(Handle, 20, ref on, 4);   // 題の帯を暗く
        try
        {
            var v = await host.Env.CreateCoreWebView2ControllerAsync(Handle); if (IsDisposed) { v.Close(); return; }
            v.DefaultBackgroundColor = BackColor; v.Bounds = ClientRectangle;
            await Web.Setup(v.CoreWebView2, null); if (IsDisposed) { v.Close(); return; }
            v.CoreWebView2.WebMessageReceived += (s, a) =>
            {
                if (!a.Source.StartsWith(Web.Base + page)) return;
                try { Hear(Store.Json.Deserialize<Dictionary<string, object>>(a.WebMessageAsJson)); }
                catch (ArgumentException) { }
                catch (InvalidOperationException) { }
            };
            v.CoreWebView2.ProcessFailed += (s, a) => { if (a.ProcessFailedKind == CoreWebView2ProcessFailedKind.RenderProcessExited || a.ProcessFailedKind == CoreWebView2ProcessFailedKind.BrowserProcessExited) Drop(); };
            view = v; v.CoreWebView2.Navigate(Web.Base + page); v.MoveFocus(CoreWebView2MoveFocusReason.Programmatic);
        }
        catch (Exception x) { Log.Write("画面を開けません " + x.Message); if (!IsDisposed) Dispose(); }
    }

    void Hear(Dictionary<string, object> m)
    {
        object o; if (m == null) return;
        if (m.TryGetValue("set", out o) && o is Dictionary<string, object>) foreach (var k in (Dictionary<string, object>)o) host.Put(k.Key, k.Value);
        if (m.TryGetValue("auto", out o) && o is bool) { try { Host.AutoStart = (bool)o; } catch (Exception x) { Log.Write("自動起動を変えられません " + x.Message); } Send(); }
        if (m.TryGetValue("do", out o) && o is string) { var w = (string)o; if (w == "ready") Send(); else if (w == "close") Close(); else host.Do(w); }
    }

    protected void Send()
    {
        if (view == null || IsDisposed) return; var s = host.Set;
        var works = s.All.Select(w => new { w.id, w.title, w.by, w.go, w.vehicle, w.touch, w.views, w.stops, w.@short, w.lamp, w.line, w.deep, w.look, w.mine }).ToArray();
        var json = Store.Json.Serialize(new
        {
            set = s.Values, works, now = s.Now.id, stop = host.Stop, paused = host.Paused, status = host.Status, auto = Host.AutoStart, screens = Screen.AllScreens.Length,
            battery = (SystemInformation.PowerStatus.BatteryChargeStatus & BatteryChargeStatus.NoSystemBattery) == 0, version = Program.Version
        });
        Try(() => view.CoreWebView2.PostWebMessageAsJson(json));
    }

    protected override void OnResize(EventArgs e)
    {
        base.OnResize(e); if (view == null) return;
        Try(() => { view.IsVisible = WindowState != FormWindowState.Minimized; if (ClientSize.Width > 0 && ClientSize.Height > 0) view.Bounds = ClientRectangle; });
    }
    protected override void OnMove(EventArgs e) { base.OnMove(e); if (view != null) Try(() => view.NotifyParentWindowPositionChanged()); }
    /// <summary>ブラウザー側が落ちていたら、この画面は閉じる（次に開くと作り直される）</summary>
    void Try(Action f)
    {
        try { f(); return; }
        catch (InvalidOperationException) { }
        catch (COMException) { }
        Drop();
    }
    void Drop() { if (!IsDisposed && IsHandleCreated) BeginInvoke(new Action(Dispose)); }
    protected override void Dispose(bool d) { if (d) { host.Changed -= Send; if (view != null) { try { view.Close(); } catch (InvalidOperationException) { } catch (COMException) { } view = null; } } base.Dispose(d); }
    protected float Zoom(System.Drawing.Point at) { return Native.Dpi(at) / 96f; }
}

class SettingsForm : PageForm
{
    public SettingsForm(Host h) : base(h, "settings.html")
    {
        Text = "物語の窓"; var a = Screen.PrimaryScreen.WorkingArea; var k = Zoom(a.Location);
        var z = new Size(Math.Min((int)(1080 * k), a.Width - 20), Math.Min((int)(780 * k), a.Height - 20));
        MinimumSize = new Size(Math.Min((int)(420 * k), z.Width), Math.Min((int)(420 * k), z.Height));
        Bounds = new Rectangle(a.X + (a.Width - z.Width) / 2, a.Y + (a.Height - z.Height) / 2, z.Width, z.Height);
    }
}

/// <summary>通知領域の絵を押すと出る操作盤。ほかを押すと隠れ、1分使わなければ片付ける</summary>
class PanelForm : PageForm
{
    readonly Timer idle = new Timer { Interval = 60000 };
    DateTime hid = DateTime.MinValue;

    public PanelForm(Host h) : base(h, "panel.html")
    {
        FormBorderStyle = FormBorderStyle.None; ShowInTaskbar = false; TopMost = true; Text = "物語の窓の操作盤";
        idle.Tick += delegate { idle.Stop(); Dispose(); };
    }
    protected override CreateParams CreateParams { get { var c = base.CreateParams; c.ExStyle |= 0x80; return c; } }   // Alt+Tab に出さない
    protected override void OnHandleCreated(EventArgs e) { base.OnHandleCreated(e); int round = 2; Native.DwmSetWindowAttribute(Handle, 33, ref round, 4); }

    public void Toggle()
    {
        if (Visible) { Away(); return; }
        if ((DateTime.Now - hid).TotalMilliseconds < 300) return;   // 絵を押して閉じたとき、すぐ開き直さない
        idle.Stop(); var c = Cursor.Position; var a = Screen.FromPoint(c).WorkingArea; var k = Zoom(c); var z = new Size((int)(372 * k), (int)(430 * k)); int gap = (int)(12 * k);
        Bounds = new Rectangle(Math.Max(a.X + gap, Math.Min(c.X - z.Width / 2, a.Right - z.Width - gap)), c.Y > a.Y + a.Height / 2 ? a.Bottom - z.Height - gap : a.Y + gap, z.Width, z.Height);
        Show(); Activate(); Native.SetForegroundWindow(Handle); Send();
    }
    void Away() { hid = DateTime.Now; Hide(); idle.Start(); }
    protected override void OnDeactivate(EventArgs e) { base.OnDeactivate(e); if (Visible) Away(); }
    protected override void OnFormClosing(FormClosingEventArgs e) { if (e.CloseReason == CloseReason.UserClosing) { e.Cancel = true; Away(); } base.OnFormClosing(e); }
    protected override void Dispose(bool d) { if (d) idle.Dispose(); base.Dispose(d); }
}
