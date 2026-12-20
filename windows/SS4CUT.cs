using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Reflection;
using System.Text;
using System.Threading;
using Forms = System.Windows.Forms;

internal sealed class BoothHost : IDisposable
{
    internal const string Origin = "http://127.0.0.1:18742";
    private const int MaxPhotoBytes = 8 * 1024 * 1024;
    private static readonly Dictionary<string, string> ContentTypes = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
    {
        { ".html", "text/html; charset=utf-8" }, { ".js", "text/javascript; charset=utf-8" },
        { ".mjs", "text/javascript; charset=utf-8" }, { ".css", "text/css; charset=utf-8" },
        { ".png", "image/png" }, { ".woff2", "font/woff2" }, { ".wasm", "application/wasm" },
        { ".tflite", "application/octet-stream" }, { ".webmanifest", "application/manifest+json" },
    };

    private readonly TcpListener listener = new TcpListener(IPAddress.Loopback, 18742);
    private readonly string root;
    private readonly string printKey = Guid.NewGuid().ToString("N");
    private readonly Action<Stream> printPhoto;
    private int printing;

    internal BoothHost(string rootDirectory, Action<Stream> printPhoto)
    {
        root = Path.GetFullPath(rootDirectory).TrimEnd(Path.DirectorySeparatorChar) + Path.DirectorySeparatorChar;
        this.printPhoto = printPhoto;
    }

    internal void Start()
    {
        listener.Start(32);
        new Thread(Listen) { IsBackground = true }.Start();
    }

    public void Dispose()
    {
        listener.Stop();
    }

    private void Listen()
    {
        while (true)
        {
            TcpClient client;
            try { client = listener.AcceptTcpClient(); }
            catch (SocketException) { return; }
            catch (ObjectDisposedException) { return; }
            ThreadPool.QueueUserWorkItem(_ =>
            {
                try { Handle(client); }
                catch (IOException) { client.Close(); }
                catch (SocketException) { client.Close(); }
                catch (ObjectDisposedException) { }
            });
        }
    }

    private void Handle(TcpClient client)
    {
        using (client)
        using (var output = client.GetStream())
        using (var input = new BufferedStream(output))
        {
            client.ReceiveTimeout = 5000;
            client.SendTimeout = 15000;
            try
            {
                string method, route;
                Dictionary<string, string> headers;
                if (!ReadRequest(input, out method, out route, out headers))
                {
                    Reply(output, 400, "지원하지 않는 요청입니다.");
                    return;
                }
                if (!String.Equals(Header(headers, "Host"), "127.0.0.1:18742", StringComparison.Ordinal))
                {
                    Reply(output, 403, "로컬 포토부스에서만 접근할 수 있습니다.");
                    return;
                }
                if (route == "/rp108/session" && method == "GET" && Header(headers, "X-SS4CUT-Client") == "booth")
                    Reply(output, 200, "{\"key\":\"" + printKey + "\"}", "application/json; charset=utf-8");
                else if (route == "/rp108/print" && method == "POST")
                    Print(input, output, headers);
                else if (method == "GET" || method == "HEAD")
                    ServeFile(output, route, method == "HEAD");
                else
                    Reply(output, 405, "지원하지 않는 요청입니다.");
            }
            catch (IOException) { }
            catch (ArgumentException) { Reply(output, 400, "지원하지 않는 주소입니다."); }
            catch (NotSupportedException) { Reply(output, 400, "지원하지 않는 주소입니다."); }
            catch (UnauthorizedAccessException) { Reply(output, 403, "파일을 읽을 수 없습니다."); }
        }
    }

    private static bool ReadRequest(Stream input, out string method, out string route, out Dictionary<string, string> headers)
    {
        method = null;
        route = null;
        headers = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
        var buffer = new byte[16384];
        int count = 0;
        while (count < buffer.Length)
        {
            int next = input.ReadByte();
            if (next < 0) return false;
            buffer[count++] = (byte)next;
            if (count >= 4 && buffer[count-4] == 13 && buffer[count-3] == 10 &&
                buffer[count-2] == 13 && buffer[count-1] == 10) break;
        }
        if (count == buffer.Length) return false;
        string[] lines = Encoding.ASCII.GetString(buffer, 0, count-4).Split(new[] { "\r\n" }, StringSplitOptions.None);
        string[] request = lines[0].Split(' ');
        if (request.Length != 3 || request[2] != "HTTP/1.1" || !request[1].StartsWith("/") ||
            request[1].StartsWith("//")) return false;
        method = request[0];
        route = request[1].Split('?')[0];
        for (int i = 1; i < lines.Length; i++)
        {
            int colon = lines[i].IndexOf(':');
            if (colon < 1) return false;
            string name = lines[i].Substring(0, colon);
            if (headers.ContainsKey(name)) return false;
            headers.Add(name, lines[i].Substring(colon + 1).Trim());
        }
        return !headers.ContainsKey("Transfer-Encoding");
    }

    private static string Header(Dictionary<string, string> headers, string name)
    {
        string value;
        return headers.TryGetValue(name, out value) ? value : null;
    }

    private void Print(Stream input, Stream output, Dictionary<string, string> headers)
    {
        if (Header(headers, "Origin") != Origin || Header(headers, "X-SS4CUT-Print-Key") != printKey)
        {
            Reply(output, 403, "포토부스 인쇄 연결이 만료되었습니다.");
            return;
        }
        int length;
        if (Header(headers, "Content-Type") != "image/jpeg" ||
            !int.TryParse(Header(headers, "Content-Length"), out length) || length < 4 || length > MaxPhotoBytes)
        {
            Reply(output, 400, "RP-108 인쇄용 JPEG가 필요합니다.");
            return;
        }
        if (Interlocked.CompareExchange(ref printing, 1, 0) != 0)
        {
            Reply(output, 409, "앞선 인쇄 작업을 처리 중입니다.");
            return;
        }

        try
        {
            if (String.Equals(Header(headers, "Expect"), "100-continue", StringComparison.OrdinalIgnoreCase))
            {
                byte[] ready = Encoding.ASCII.GetBytes("HTTP/1.1 100 Continue\r\n\r\n");
                output.Write(ready, 0, ready.Length);
            }
            var photo = new byte[length];
            for (int offset = 0; offset < photo.Length;)
            {
                int read = input.Read(photo, offset, photo.Length - offset);
                if (read == 0) { Reply(output, 400, "사진 데이터가 중간에 끊겼습니다."); return; }
                offset += read;
            }
            if (photo[0] != 0xff || photo[1] != 0xd8)
            {
                Reply(output, 400, "JPEG 사진을 읽을 수 없습니다.");
                return;
            }

            try
            {
                using (var image = new MemoryStream(photo, false)) printPhoto(image);
            }
            catch (Exception error)
            {
                var invocation = error as TargetInvocationException;
                Exception cause = invocation == null ? error : invocation.InnerException;
                string message = cause is InvalidOperationException ? cause.Message :
                    "CP1500에 작업을 전달하지 못했습니다. Windows 인쇄 대기열과 프린터 상태를 확인해 주세요.";
                Reply(output, 422, message);
                return;
            }
            Reply(output, 204, "");
        }
        finally { Volatile.Write(ref printing, 0); }
    }

    private void ServeFile(Stream output, string route, bool head)
    {
        string relative = Uri.UnescapeDataString(route.TrimStart('/'));
        if (relative.Length == 0) relative = "index.html";
        string file = Path.GetFullPath(Path.Combine(root, relative));
        string type;
        bool publicPath = file.StartsWith(root, StringComparison.OrdinalIgnoreCase) &&
            (Path.GetDirectoryName(file) + Path.DirectorySeparatorChar == root ||
             file.StartsWith(Path.Combine(root, "assets") + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase));
        if (!publicPath || !ContentTypes.TryGetValue(Path.GetExtension(file), out type) || !File.Exists(file))
        {
            Reply(output, 404, "파일을 찾을 수 없습니다.");
            return;
        }
        using (var stream = File.OpenRead(file))
        {
            WriteHeaders(output, 200, type, stream.Length);
            if (!head) stream.CopyTo(output);
        }
    }

    private static void Reply(Stream output, int status, string message, string type = "text/plain; charset=utf-8")
    {
        byte[] body = new UTF8Encoding(false).GetBytes(message);
        WriteHeaders(output, status, type, body.Length);
        output.Write(body, 0, body.Length);
    }

    private static void WriteHeaders(Stream output, int status, string type, long length)
    {
        string reason = status == 200 ? "OK" : status == 204 ? "No Content" : "Request rejected";
        string fields = "HTTP/1.1 " + status + " " + reason + "\r\nContent-Type: " + type +
            "\r\nContent-Length: " + length + "\r\nConnection: close\r\nCache-Control: no-store" +
            "\r\nX-Content-Type-Options: nosniff\r\nX-Frame-Options: DENY\r\n\r\n";
        byte[] bytes = Encoding.ASCII.GetBytes(fields);
        output.Write(bytes, 0, bytes.Length);
    }
}

internal static class BoothLauncher
{
    [STAThread]
    private static void Main()
    {
        bool first;
        using (var instance = new Mutex(true, @"Local\SS4CUT.RP108.18742", out first))
        {
            try
            {
                if (!first) { OpenBooth(); return; }
                string root = Path.GetFullPath(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, ".."));
                if (!File.Exists(Path.Combine(root, "index.html")))
                    throw new InvalidOperationException("ZIP 전체를 풀고 windows 폴더 안의 SS4CUT.exe를 실행해 주세요.");
                using (var dispatcher = new Forms.Control())
                using (var host = new BoothHost(root, image => dispatcher.Invoke((Action)(() => PrintRp108.PrintFromBooth(image)))))
                using (var tray = new Forms.NotifyIcon())
                using (var menu = new Forms.ContextMenuStrip())
                {
                    if (dispatcher.Handle == IntPtr.Zero) throw new InvalidOperationException("Windows 인쇄 연결을 열 수 없습니다.");
                    host.Start();
                    OpenBooth();
                    menu.Items.Add("포토부스 열기", null, delegate { OpenBooth(); });
                    menu.Items.Add("종료", null, delegate { Forms.Application.ExitThread(); });
                    tray.Text = "SS4CUT RP-108";
                    tray.Icon = System.Drawing.SystemIcons.Application;
                    tray.ContextMenuStrip = menu;
                    tray.Visible = true;
                    Forms.Application.Run();
                }
            }
            catch (Exception error)
            {
                Forms.MessageBox.Show(error.Message, "SS4CUT", Forms.MessageBoxButtons.OK, Forms.MessageBoxIcon.Warning);
            }
        }
    }

    private static void OpenBooth()
    {
        var roots = new[]
        {
            Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),
            Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86),
            Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
        };
        string chrome = Array.Find(Array.ConvertAll(roots, root => Path.Combine(root, @"Google\Chrome\Application\chrome.exe")), File.Exists);
        if (chrome == null) throw new InvalidOperationException("Google Chrome을 설치한 후 SS4CUT을 다시 여세요.");
        string profile = Path.Combine(roots[2], @"SS4CUT\Chrome");
        Process.Start(new ProcessStartInfo(chrome,
            "--user-data-dir=\"" + profile + "\" --disable-background-mode --no-first-run --start-fullscreen --new-window \"" +
            BoothHost.Origin + "/?fullscreen=1\"") { UseShellExecute = false });
    }
}
