using System;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;

/// <summary>確かめ用。--smoke 出力先 幅x高さ [作品,…] は、ふつうの窓で順に開いて絵と記録を残す。--data 場所 --check は、本当にアイコンの後ろへ置いて確かめる</summary>
static class Smoke
{
    static StreamWriter Note(string f) { return new StreamWriter(f, false, new UTF8Encoding(false)) { AutoFlush = true }; }

    static async Task Shot(CoreWebView2Controller v, string file) { using (var o = File.Create(file)) await v.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png, o); }

    public static int Run(Store set, string data, string[] a, SynchronizationContext ui)
    {
        int bad = 0; var z = a[1].Split('x').Select(int.Parse).ToArray(); var only = a.Length > 2 && !a[2].StartsWith("--") ? a[2].Split(',') : set.All.Select(w => w.id).ToArray(); Directory.CreateDirectory(a[0]);
        ui.Post(async x =>
        {
            var log = Note(Path.Combine(a[0], "smoke.txt"));
            try
            {
                var env = await Web.Start(Path.Combine(data, "browser"), "auto");
                var f = new Form { FormBorderStyle = FormBorderStyle.None, StartPosition = FormStartPosition.Manual, Bounds = new Rectangle(0, 0, z[0], z[1]), ShowInTaskbar = false }; f.Show();
                var v = await env.CreateCoreWebView2ControllerAsync(f.Handle); v.Bounds = new Rectangle(0, 0, z[0], z[1]);
                await Web.Setup(v.CoreWebView2, File.ReadAllText(Path.Combine(Web.Folder, "host.js"))); string got = "", wall = set.Wall(60, false, false, false);
                v.CoreWebView2.WebMessageReceived += (s, e) => { var m = e.TryGetWebMessageAsString(); log.WriteLine("  " + m); got += m + "\n"; };
                v.CoreWebView2.NavigationCompleted += async (s, e) => await v.CoreWebView2.ExecuteScriptAsync("window.Win&&Win.set(" + wall + ");window.Ginga&&(Ginga.wall(" + wall + "),Ginga.resume())");
                foreach (var id in only)
                {
                    set.Choose(id); var t = DateTime.Now; got = ""; log.WriteLine(id); v.CoreWebView2.Navigate(Web.Base + set.Page(z[0], z[1]));
                    for (int i = 0; i < 200 && !got.Contains("ginga:drawn"); i++) await Task.Delay(100);
                    log.WriteLine("  最初の絵まで " + (DateTime.Now - t).TotalSeconds.ToString("0.0") + "秒"); await Task.Delay(5000);
                    await v.CoreWebView2.ExecuteScriptAsync("window.__n=0;(function f(){window.__n++;requestAnimationFrame(f)})();0"); await Task.Delay(3000);
                    log.WriteLine("  " + await v.CoreWebView2.ExecuteScriptAsync("JSON.stringify({fps:window.__n/3|0,info:window.Ginga&&Ginga.info()})")); await Shot(v, Path.Combine(a[0], id + ".png"));
                    if (!got.Contains("ginga:drawn") || got.Contains("error")) { bad++; log.WriteLine("  NG"); }
                }
                foreach (var p in new[] { "settings.html", "panel.html" })
                {
                    v.Bounds = p[0] == 'p' ? new Rectangle(0, 0, 372 * Native.Dpi(f.Location) / 96, 430 * Native.Dpi(f.Location) / 96) : new Rectangle(0, 0, z[0], z[1]); v.CoreWebView2.Navigate(Web.Base + p + "?demo"); await Task.Delay(1500); await v.CoreWebView2.ExecuteScriptAsync("Win.veil(0)"); await Task.Delay(1500); await Shot(v, Path.Combine(a[0], p + ".png"));
                }
                v.Bounds = new Rectangle(0, 0, z[0], z[1]); v.CoreWebView2.Navigate(Web.Base + "settings.html?demo"); await Task.Delay(1500);   // 物語メーカーの見本が動くか
                await v.CoreWebView2.ExecuteScriptAsync("Win.veil(0);make(null)"); await Task.Delay(9000); await Shot(v, Path.Combine(a[0], "maker.png"));
                v.Close();
            }
            catch (Exception e) { bad++; log.WriteLine("NG " + e); }
            log.WriteLine("失敗 " + bad); log.Dispose(); Application.Exit();
        }, null);
        Application.Run(); return bad;
    }

    /// <summary>アイコンの後ろに置けたか、窓の並びと絵を記録し、物語・場面・一時停止を動かしてから、もとに戻して終わる</summary>
    public static async Task Check(Host host, string data, bool restart)
    {
        var log = Note(Path.Combine(data, "check.txt")); int n = 0; host.Awake = true; host.Put("covered", false);
        try
        {
            Func<string, Task> look = async what =>
            {
                await Task.Delay(9000); var d = Desk.Find(); log.WriteLine(what + ": " + host.Set.Now.id + " 場面" + host.Stop + " 「" + host.Status + "」 新しい組み立て=" + d.Raised);
                foreach (var p in host.Panes)
                {
                    Native.RECT r; Native.GetWindowRect(p.Handle, out r); log.WriteLine("  窓 " + r.L + "," + r.T + "-" + r.R + "," + r.B + " 親=" + Native.Class(Native.GetAncestor(p.Handle, 1)) + " すぐ前=" + Native.Class(Native.GetWindow(p.Handle, 3)) + " 見える=" + p.Seen); await p.Shot(Path.Combine(data, "check" + n + ".png"));
                }
                n++;
            };
            await look("はじめ"); host.Do("next"); await look("次の物語"); host.Do("scene"); await look("次の場面"); host.Do("pause"); await look("一時停止"); host.Do("pause"); host.Put("shadeAt", 1); host.Put("shade", 90); host.Do("settings"); await look("再開・左を暗く・設定画面を開く");
        }
        catch (Exception e) { log.WriteLine("NG " + e); }
        log.WriteLine("終わり"); log.Dispose(); if (restart) host.Put("gpu", "low"); else host.Quit();
    }
}
