using System;
using System.Collections.Generic;
using System.Drawing;
using System.Runtime.InteropServices;
using System.Text;

/// <summary>Windows の API の呼び出しと、デスクトップの窓の調べ方</summary>
static class Native
{
    [DllImport("user32")] static extern IntPtr MonitorFromPoint(POINT p, uint flags);
    [DllImport("shcore")] static extern int GetDpiForMonitor(IntPtr m, int kind, out uint x, out uint y);
    /// <summary>その場所の画面の倍率（96 が 100%）</summary>
    public static int Dpi(System.Drawing.Point at) { uint x, y; return GetDpiForMonitor(MonitorFromPoint(new POINT { X = at.X, Y = at.Y }, 2), 0, out x, out y) == 0 && x > 0 ? (int)x : 96; }

    public delegate bool EnumProc(IntPtr h, IntPtr l);
    [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L, T, R, B; }
    [StructLayout(LayoutKind.Sequential)] public struct POINT { public int X, Y; }
    [StructLayout(LayoutKind.Sequential)] public struct RAWDEV { public ushort Page, Usage; public uint Flags; public IntPtr Hwnd; }
    [StructLayout(LayoutKind.Sequential)] public struct POWER { public byte Ac, Flag, Percent, Saver; public int Life, Full; }

    [DllImport("user32", CharSet = CharSet.Unicode)] public static extern IntPtr FindWindow(string c, string n);
    [DllImport("user32", CharSet = CharSet.Unicode)] public static extern IntPtr FindWindowEx(IntPtr p, IntPtr after, string c, string n);
    [DllImport("user32", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr h, StringBuilder s, int n);
    [DllImport("user32")] public static extern bool EnumWindows(EnumProc e, IntPtr l);
    [DllImport("user32")] public static extern IntPtr SendMessageTimeout(IntPtr h, uint m, IntPtr w, IntPtr l, uint flags, uint ms, out IntPtr r);
    [DllImport("user32")] public static extern bool SetWindowPos(IntPtr h, IntPtr after, int x, int y, int w, int hh, uint flags);
    [DllImport("user32")] public static extern bool SetLayeredWindowAttributes(IntPtr h, uint key, byte alpha, uint flags);
    [DllImport("user32")] static extern bool GetLayeredWindowAttributes(IntPtr h, out uint key, out byte alpha, out uint flags);
    [DllImport("user32")] public static extern int GetWindowLong(IntPtr h, int i);
    [DllImport("user32")] public static extern IntPtr GetWindow(IntPtr h, uint cmd);
    [DllImport("user32")] public static extern IntPtr GetAncestor(IntPtr h, uint f);
    [DllImport("user32")] public static extern bool IsWindow(IntPtr h);
    [DllImport("user32")] static extern bool IsWindowVisible(IntPtr h);
    [DllImport("user32")] static extern bool IsIconic(IntPtr h);
    [DllImport("user32")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
    [DllImport("user32")] public static extern bool GetCursorPos(out POINT p);
    [DllImport("user32")] public static extern IntPtr WindowFromPoint(POINT p);
    [DllImport("user32")] public static extern bool SetForegroundWindow(IntPtr h);
    [DllImport("user32")] public static extern bool RegisterRawInputDevices(RAWDEV[] d, uint n, uint size);
    [DllImport("user32")] public static extern uint GetRawInputData(IntPtr h, uint cmd, IntPtr data, ref uint size, uint head);
    [DllImport("user32")] public static extern bool RegisterHotKey(IntPtr h, int id, uint mod, uint vk);
    [DllImport("user32")] public static extern bool UnregisterHotKey(IntPtr h, int id);
    [DllImport("user32")] public static extern IntPtr RegisterPowerSettingNotification(IntPtr h, ref Guid g, uint flags);
    [DllImport("user32", CharSet = CharSet.Unicode)] public static extern bool SystemParametersInfo(uint a, uint b, string s, uint f);
    [DllImport("user32", EntryPoint = "SystemParametersInfoW")] static extern bool Ask(uint a, uint b, out int v, uint f);
    /// <summary>スクリーンセーバーが出ているか（別のデスクトップで動くので、窓の一覧には出てこない）</summary>
    public static bool Saver() { int v; return Ask(0x72, 0, out v, 0) && v != 0; }
    [DllImport("dwmapi")] static extern int DwmGetWindowAttribute(IntPtr h, int a, out int v, int size);
    [DllImport("dwmapi")] static extern int DwmGetWindowAttribute(IntPtr h, int a, out RECT v, int size);
    [DllImport("dwmapi")] public static extern int DwmSetWindowAttribute(IntPtr h, int a, ref int v, int size);
    [DllImport("kernel32")] public static extern bool GetSystemPowerStatus(out POWER p);

    public const int WS_EX_LAYERED = 0x80000, WS_EX_TRANSPARENT = 0x20, WS_EX_NOREDIRECTIONBITMAP = 0x200000;

    public static string Class(IntPtr h) { var s = new StringBuilder(128); GetClassName(h, s, 128); return s.ToString(); }

    /// <summary>画面を隠している窓（不透明で、見えていて、最小化や別の仮想デスクトップでないもの）の四角</summary>
    public static List<Rectangle> Covers()
    {
        var list = new List<Rectangle>();
        EnumWindows((h, l) =>
        {
            if (!IsWindowVisible(h) || IsIconic(h)) return true;
            int cloaked, ex = GetWindowLong(h, -20);
            if (DwmGetWindowAttribute(h, 14, out cloaked, 4) == 0 && cloaked != 0) return true;
            if ((ex & WS_EX_TRANSPARENT) != 0) return true;
            if ((ex & WS_EX_LAYERED) != 0) { uint k, f; byte a; if (!GetLayeredWindowAttributes(h, out k, out a, out f) || (f & 1) != 0 || ((f & 2) != 0 && a < 250)) return true; }
            string c = Class(h); if (c == "Progman" || c == "WorkerW") return true;
            RECT r; if (DwmGetWindowAttribute(h, 9, out r, 16) != 0 && !GetWindowRect(h, out r)) return true;
            if (r.R - r.L > 40 && r.B - r.T > 20) list.Add(Rectangle.FromLTRB(r.L, r.T, r.R, r.B));
            return true;
        }, IntPtr.Zero);
        return list;
    }

    /// <summary>画面のうち見えている割合（0〜1）。格子の点で数える</summary>
    public static double Seen(Rectangle screen, List<Rectangle> covers)
    {
        const int nx = 32, ny = 20; int seen = 0;
        for (int i = 0; i < nx; i++) for (int j = 0; j < ny; j++)
        {
            int x = screen.X + (int)((i + .5) * screen.Width / nx), y = screen.Y + (int)((j + .5) * screen.Height / ny); bool hit = false;
            foreach (var r in covers) if (r.Contains(x, y)) { hit = true; break; }
            if (!hit) seen++;
        }
        return seen / (double)(nx * ny);
    }
}

/// <summary>アイコンの後ろの場所。Windows の版で窓の組み立てが違うので、両方に合わせる</summary>
class Desk
{
    public IntPtr Parent, Icons, Under;   // 差し込む親、アイコンの窓、もとの壁紙の窓
    public bool Raised;                   // 新しい組み立て（Windows 11 24H2 から）: どれも Progman の子

    public static Desk Find()
    {
        var progman = Native.FindWindow("Progman", null); if (progman == IntPtr.Zero) return null;
        IntPtr x; Native.SendMessageTimeout(progman, 0x052C, new IntPtr(0xD), new IntPtr(1), 0, 1000, out x);   // 壁紙とアイコンの間に層を作らせる
        var d = new Desk { Raised = (Native.GetWindowLong(progman, -20) & Native.WS_EX_NOREDIRECTIONBITMAP) != 0 };
        var icons = Native.FindWindowEx(progman, IntPtr.Zero, "SHELLDLL_DefView", null);
        if (d.Raised && icons != IntPtr.Zero) { d.Parent = progman; d.Icons = icons; d.Under = Native.FindWindowEx(progman, IntPtr.Zero, "WorkerW", null); return d; }
        d.Raised = false;
        Native.EnumWindows((h, l) =>
        {
            var v = Native.FindWindowEx(h, IntPtr.Zero, "SHELLDLL_DefView", null); if (v == IntPtr.Zero) return true;
            d.Icons = v; d.Parent = Native.FindWindowEx(IntPtr.Zero, h, "WorkerW", null); return d.Parent == IntPtr.Zero;
        }, IntPtr.Zero);
        if (d.Icons == IntPtr.Zero) return null;   // エクスプローラーが起き直している途中。少し待って探し直す
        if (d.Parent == IntPtr.Zero) { d.Parent = progman; d.Raised = d.Icons != IntPtr.Zero && Native.GetAncestor(d.Icons, 1) == progman; }
        return d;
    }

    /// <summary>アイコンのすぐ後ろ、もとの壁紙の前へ並べる</summary>
    public void Order(IntPtr h)
    {
        const uint keep = 0x1 | 0x2 | 0x10;   // 大きさと位置はそのまま、前面にしない
        Native.SetWindowPos(h, Raised ? Icons : IntPtr.Zero, 0, 0, 0, 0, keep);
        if (Raised && Under != IntPtr.Zero) Native.SetWindowPos(Under, new IntPtr(1), 0, 0, 0, 0, keep);
    }

    public IntPtr List { get { return Native.FindWindowEx(Icons, IntPtr.Zero, "SysListView32", null); } }

    /// <summary>カーソルの下がデスクトップ（アイコンの窓か、その後ろ）か</summary>
    public bool Hit(Native.POINT p) { var h = Native.WindowFromPoint(p); return h != IntPtr.Zero && (h == Icons || h == List || h == Parent || h == Under || Native.GetAncestor(h, 1) == Parent && Raised); }

    /// <summary>選ばれているアイコンの数。何もない所を押したときは 0</summary>
    public int Selected() { IntPtr r; return Native.SendMessageTimeout(List, 0x1032, IntPtr.Zero, IntPtr.Zero, 2, 200, out r) == IntPtr.Zero ? -1 : r.ToInt32(); }
}
