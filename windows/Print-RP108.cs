using System;
using System.IO;
using System.Linq;
using System.Printing;
using System.Runtime.InteropServices;
using System.Text.RegularExpressions;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Documents;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using Gdi = System.Drawing;
using GdiImaging = System.Drawing.Imaging;

internal static class PrintRp108
{
    private const double DipPerMm = 96d / 25.4;
    private const double Width = 100 * DipPerMm;
    private const double Height = 148 * DipPerMm;
    private const double Tolerance = 0.8 * DipPerMm;

    private static BitmapSource ReadPostcard(Stream stream)
    {
        using (var photo = new Gdi.Bitmap(stream))
        {
            if (photo.RawFormat.Guid != GdiImaging.ImageFormat.Jpeg.Guid ||
                !((photo.Width == 1200 && photo.Height == 1776) || (photo.Width == 1776 && photo.Height == 1200)))
                throw new InvalidOperationException("RP-108 엽서 규격의 포토부스 완성 사진이 필요합니다.");

            int stride = photo.Width * 4;
            var pixels = new byte[stride * photo.Height];
            var bounds = new Gdi.Rectangle(0, 0, photo.Width, photo.Height);
            var data = photo.LockBits(bounds, GdiImaging.ImageLockMode.ReadOnly, GdiImaging.PixelFormat.Format32bppArgb);
            try
            {
                for (int row = 0; row < photo.Height; row++)
                    Marshal.Copy(IntPtr.Add(data.Scan0, row * data.Stride), pixels, row * stride, stride);
            }
            finally { photo.UnlockBits(data); }
            return BitmapSource.Create(photo.Width, photo.Height, 96, 96, PixelFormats.Bgra32, null, pixels, stride);
        }
    }

    private static PrintQueue[] GetPrinters(LocalPrintServer server)
    {
        var printers = server.GetPrintQueues(new[] { EnumeratedPrintQueueTypes.Local, EnumeratedPrintQueueTypes.Connections })
            .Where(IsSelphy).OrderBy(queue => queue.FullName).ToArray();
        if (printers.Length == 0)
            throw new InvalidOperationException("Windows 프린터 목록에 Canon SELPHY CP1500을 추가해 주세요.");
        return printers;
    }

    internal static void PrintFromBooth(Stream stream)
    {
        BitmapSource photo = ReadPostcard(stream);
        using (var server = new LocalPrintServer())
        {
            var printers = GetPrinters(server);
            if (printers.Length == 1)
            {
                Submit(printers[0], photo);
                return;
            }
            using (var defaultQueue = server.DefaultPrintQueue)
            {
                var printer = defaultQueue == null ? null : printers.FirstOrDefault(queue =>
                    String.Equals(queue.FullName, defaultQueue.FullName, StringComparison.OrdinalIgnoreCase));
                if (printer == null)
                    throw new InvalidOperationException("CP1500이 여러 대 등록되어 있습니다. 사용할 CP1500을 Windows 기본 프린터로 지정해 주세요.");
                Submit(printer, photo);
            }
        }
    }

    private static void Submit(PrintQueue printer, BitmapSource photo)
    {
        PrintTicket ticket = ResolveBorderlessTicket(printer);
        var writer = PrintQueue.CreateXpsDocumentWriter(printer);
        writer.Write(DrawPostcard(photo), ticket);
    }

    private static bool IsSelphy(PrintQueue queue)
    {
        if (IsSelphyName(queue.FullName)) return true;
        try { return IsSelphyName(queue.QueueDriver.Name); }
        catch (PrintSystemException) { return false; }
    }

    private static bool IsSelphyName(string name)
    {
        return Regex.IsMatch(name ?? "", @"(^|[^A-Z0-9])CP[ _-]*1500([^A-Z0-9]|$)", RegexOptions.IgnoreCase);
    }

    private static bool IsPostcard(double? width, double? height)
    {
        return width.HasValue && height.HasValue &&
               Math.Abs(width.Value - Width) <= Tolerance && Math.Abs(height.Value - Height) <= Tolerance;
    }

    private static bool IsFullPage(PageImageableArea area)
    {
        return area != null && area.OriginWidth <= Tolerance && area.OriginHeight <= Tolerance &&
               area.OriginWidth + area.ExtentWidth >= Width - Tolerance &&
               area.OriginHeight + area.ExtentHeight >= Height - Tolerance;
    }

    private static PrintTicket ResolveBorderlessTicket(PrintQueue printer)
    {
        PrintTicket baseline = printer.UserPrintTicket ?? printer.DefaultPrintTicket ?? new PrintTicket();
        var mediaOptions = printer.GetPrintCapabilities(baseline).PageMediaSizeCapability
            .Where(media => IsPostcard(media.Width, media.Height)).ToArray();
        if (mediaOptions.Length == 0)
            throw new InvalidOperationException("프린터 드라이버가 RP-108 엽서(100 × 148 mm)를 제공하지 않습니다. Windows 인쇄 기본 설정에서 CP1500의 Postcard(P) 용지를 확인해 주세요.");

        foreach (PageMediaSize media in mediaOptions)
        {
            var request = new PrintTicket
            {
                PageMediaSize = media,
                PageOrientation = PageOrientation.Portrait,
                PageBorderless = PageBorderless.Borderless,
                PagesPerSheet = 1,
                PageScalingFactor = 100,
                CopyCount = 1,
            };
            PrintTicket ticket = printer.MergeAndValidatePrintTicket(baseline, request).ValidatedPrintTicket;
            PrintCapabilities validated = printer.GetPrintCapabilities(ticket);
            PageMediaSize actualMedia = ticket.PageMediaSize;
            bool exactSize = IsPostcard(validated.OrientedPageMediaWidth ?? (actualMedia == null ? null : actualMedia.Width),
                                        validated.OrientedPageMediaHeight ?? (actualMedia == null ? null : actualMedia.Height));
            if (!exactSize || (ticket.PagesPerSheet.HasValue && ticket.PagesPerSheet.Value != 1) ||
                (ticket.PageScalingFactor.HasValue && ticket.PageScalingFactor.Value != 100) ||
                (ticket.CopyCount.HasValue && ticket.CopyCount.Value != 1)) continue;

            // Some drivers encode borderless as a paper option and describe it through the printable area.
            if (IsFullPage(validated.PageImageableArea) ||
                (validated.PageImageableArea == null && ticket.PageBorderless == PageBorderless.Borderless))
                return ticket;
        }
        throw new InvalidOperationException("드라이버가 RP-108에 무테 인쇄를 적용하지 않아 인쇄를 중단했습니다. CP1500의 인쇄 기본 설정에서 Postcard(P)와 Borderless(무테)를 확인해 주세요.");
    }

    private static FixedPage DrawPostcard(BitmapSource photo)
    {
        var picture = new DrawingGroup();
        using (DrawingContext drawing = picture.Open())
        {
            bool landscape = photo.PixelWidth > photo.PixelHeight;
            if (landscape)
                drawing.PushTransform(new MatrixTransform(0, 1, -1, 0, Width, 0));
            drawing.DrawImage(photo, new Rect(0, 0, landscape ? Height : Width, landscape ? Width : Height));
            if (landscape) drawing.Pop();
        }
        var page = new FixedPage { Width = Width, Height = Height };
        var image = new Image { Width = Width, Height = Height, Source = new DrawingImage(picture), Stretch = Stretch.Fill };
        FixedPage.SetLeft(image, 0);
        FixedPage.SetTop(image, 0);
        page.Children.Add(image);
        page.Measure(new Size(Width, Height));
        page.Arrange(new Rect(0, 0, Width, Height));
        return page;
    }
}
