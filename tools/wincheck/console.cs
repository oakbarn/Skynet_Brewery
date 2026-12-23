// Windows start-window check: which processes share this console, and send Ctrl+Break to another process's console.
using System; using System.Runtime.InteropServices;
public static class Con {
  [DllImport("kernel32.dll", SetLastError = true)] static extern uint GetConsoleProcessList(uint[] list, uint count);
  [DllImport("kernel32.dll", SetLastError = true)] static extern bool FreeConsole();
  [DllImport("kernel32.dll", SetLastError = true)] static extern bool AttachConsole(uint pid);
  [DllImport("kernel32.dll", SetLastError = true)] static extern bool SetConsoleCtrlHandler(Handler h, bool add);
  public delegate bool Handler(uint ev);
  static readonly Handler Ignore = ev => true; // Ctrl+Break goes to every process on that console, this one too: it must not end it
  [DllImport("kernel32.dll", SetLastError = true)] static extern bool GenerateConsoleCtrlEvent(uint ev, uint group);
  public static int Main(string[] a) {
    if (a.Length > 0 && a[0] == "list") { var l = new uint[256]; uint n = GetConsoleProcessList(l, 256); for (int i = 0; i < n; i++) Console.WriteLine(l[i]); return 0; }
    if (a.Length > 1 && a[0] == "break") {
      uint pid = uint.Parse(a[1]); FreeConsole();
      if (!AttachConsole(pid)) { Console.Error.WriteLine("AttachConsole: " + Marshal.GetLastWin32Error()); return 2; }
      SetConsoleCtrlHandler(Ignore, true);
      if (!GenerateConsoleCtrlEvent(1, 0)) { Console.Error.WriteLine("GenerateConsoleCtrlEvent: " + Marshal.GetLastWin32Error()); return 3; }
      System.Threading.Thread.Sleep(500); return 0;
    }
    return 1;
  }
}
