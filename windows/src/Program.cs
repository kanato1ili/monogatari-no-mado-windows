using System;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;

[assembly: System.Runtime.Versioning.TargetFramework(".NETFramework,Version=v4.8")]   // 無いと古い動きになり、画面の倍率を教えてもらえない
[assembly: AssemblyTitle("物語の窓")]
[assembly: AssemblyProduct("物語の窓")]
[assembly: AssemblyVersion("1.0.0.0")]
[assembly: AssemblyFileVersion("1.0.0.0")]

static class Program
{
    public const string Version = "1.0.0";
    public static string Again = "--settings";   // 自分を起動し直すときの渡し方
    static Mutex one;

    [STAThread]
    static int Main(string[] args)
    {
        Application.EnableVisualStyles(); Application.SetCompatibleTextRenderingDefault(false);
        Web.Folder = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "web");
        var data = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "MonogatariNoMado");
        int at = Array.IndexOf(args, "--data"); bool test = at >= 0 && at + 1 < args.Length;   // 試すときは置き場所を分ける
        if (test) { data = Path.GetFullPath(args[at + 1]).TrimEnd('\\', '/'); Again += " --data \"" + data + "\""; }
        Directory.CreateDirectory(data); Log.File = Path.Combine(data, "log.txt");
        Application.ThreadException += (s, e) => Log.Write("誤り " + e.Exception);
        AppDomain.CurrentDomain.UnhandledException += (s, e) => Log.Write("誤り " + e.ExceptionObject);

        if (!File.Exists(Path.Combine(Web.Folder, "works.json"))) return Say("web フォルダーが見つかりません。zip の中身を全部、同じ場所に取り出してから開いてください。");
        try { CoreWebView2Environment.GetAvailableBrowserVersionString(); }
        catch (WebView2RuntimeNotFoundException) { return Say("このアプリには Microsoft Edge WebView2 ランタイムが必要です。Microsoft のサイトから入れて、もう一度開いてください。"); }
        catch (DllNotFoundException) { return Say("WebView2Loader.dll が見つかりません。zip の中身を全部、同じ場所に取り出してから開いてください。"); }

        var store = new Store(Path.Combine(data, "settings.json"), Path.Combine(Web.Folder, "works.json"));
        var ui = new WindowsFormsSynchronizationContext(); SynchronizationContext.SetSynchronizationContext(ui);
        at = Array.IndexOf(args, "--smoke"); if (at >= 0) return Smoke.Run(store, data, args.Skip(at + 1).ToArray(), ui);

        bool mine; var id = @"Local\MonogatariNoMado" + (test ? ".test" : ""); one = new Mutex(true, id, out mine);
        var open = new EventWaitHandle(false, EventResetMode.AutoReset, id + ".open");
        if (!mine && args.Contains("--settings")) { try { mine = one.WaitOne(8000); } catch (AbandonedMutexException) { mine = true; } }   // 起動し直しのときは、前の自分が終わるのを待つ
        if (!mine) { open.Set(); return 0; }   // もう動いていれば、そちらの設定を開く

        var host = new Host(store, data);
        ThreadPool.RegisterWaitForSingleObject(open, (o, t) => ui.Post(x => host.Settings(), null), null, -1, false);
        ui.Post(async x =>
        {
            try { await host.Start(); if (!args.Contains("--quiet")) host.Settings(); if (test && args.Contains("--check")) await Smoke.Check(host, data, args.Contains("--restart")); }
            catch (Exception e) { Log.Write("始められません " + e); Say("始められませんでした。\n" + e.Message); Application.Exit(); }
        }, null);
        Application.Run(); host.Dispose(); GC.KeepAlive(one); return 0;
    }

    /// <summary>再起動の前に、二重起動の見張りを手放す</summary>
    public static void Release() { try { one.ReleaseMutex(); } catch (ApplicationException) { } }
    static int Say(string s) { MessageBox.Show(s, "物語の窓", MessageBoxButtons.OK, MessageBoxIcon.Information); return 1; }
}
