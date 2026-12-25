using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;

/// <summary>ほかのアプリが音を出しているかを、音量の計器で調べる（録音はしない）</summary>
static class Audio
{
    [ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class DeviceEnumerator { }
    [ComImport, Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IEnumerator { void a(); [PreserveSig] int GetDefault(int flow, int role, out IDevice d); }
    [ComImport, Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IDevice { [PreserveSig] int Activate(ref Guid id, int ctx, IntPtr p, [MarshalAs(UnmanagedType.IUnknown)] out object o); }
    [ComImport, Guid("77AA99A0-1BD6-484F-8BC7-2C654C9A9B6F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IManager { void a(); void b(); [PreserveSig] int GetSessions(out ISessions s); }
    [ComImport, Guid("E2F5BB11-0570-40CA-ACDD-3AA01277DEE8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface ISessions { [PreserveSig] int GetCount(out int n); [PreserveSig] int Get(int i, [MarshalAs(UnmanagedType.IUnknown)] out object s); }
    [ComImport, Guid("BFB7FF88-7239-4FC9-8FA2-07C950BE9C6D"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IControl { [PreserveSig] int GetState(out int s); void b(); void c(); void d(); void e(); void f(); void g(); void h(); void i(); void j(); void k(); [PreserveSig] int GetPid(out uint pid); [PreserveSig] int IsSystem(); }
    [ComImport, Guid("C02216F6-8C67-4B5B-9D00-D008E73E0064"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IMeter { [PreserveSig] int GetPeak(out float p); }

    public static bool Others(ICollection<int> own)
    {
        object en = null, man = null; IDevice dev = null; ISessions list = null;
        try
        {
            en = new DeviceEnumerator(); if (((IEnumerator)en).GetDefault(0, 1, out dev) != 0) return false;
            var id = typeof(IManager).GUID; if (dev.Activate(ref id, 23, IntPtr.Zero, out man) != 0 || ((IManager)man).GetSessions(out list) != 0) return false;
            int n; list.GetCount(out n);
            for (int i = 0; i < n; i++)
            {
                object s; if (list.Get(i, out s) != 0) continue;
                try { int st; uint pid; float peak; var c = (IControl)s; if (c.GetState(out st) != 0 || st != 1 || c.IsSystem() == 0) continue; c.GetPid(out pid); if (own.Contains((int)pid)) continue; if (((IMeter)s).GetPeak(out peak) == 0 && peak > .002f) return true; }
                finally { Marshal.ReleaseComObject(s); }
            }
            return false;
        }
        catch (COMException) { return false; }
        catch (InvalidCastException) { return false; }
        finally { foreach (var o in new object[] { list, man, dev, en }) if (o != null) Marshal.ReleaseComObject(o); }
    }
}
