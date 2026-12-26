using System.Runtime.InteropServices;

namespace ServiceDesk.Domain.Algorithms;

// Құрылымдардың өрістері core.h файлындағы TicketRow және ReportRow құрылымдарымен бірдей
[StructLayout(LayoutKind.Sequential)]
struct TicketRow
{
    public int Id, Status, Category, WorkerId, CreatedMinutes, ClosedMinutes, TextOffset;
}

[StructLayout(LayoutKind.Sequential)]
struct ReportRow
{
    public int WorkerId, New, Assigned, InProgress, Done, Rejected, Percent, AverageMinutes;
}

/// <summary>C++ тілінде жазылған core модулінің функциялары.</summary>
static class NativeCore
{
    const string Core = "core";

    [DllImport(Core)] public static extern int sd_validate_ticket(byte[] title, int category, int categoryCount, byte[] description);
    [DllImport(Core)] public static extern int sd_can_change(int role, int status, int hasWorker, int newStatus);
    [DllImport(Core)] public static extern int sd_image_kind(byte[] data, int size);
    [DllImport(Core)] public static extern int sd_filter([In] TicketRow[] rows, int count, byte[] texts, byte[] query, int status, int category, [In, Out] int[] result);
    [DllImport(Core)] public static extern void sd_count_statuses([In] TicketRow[] rows, int count, [In, Out] int[] counts);
    [DllImport(Core)] public static extern int sd_percent(int done, int rejected);
    [DllImport(Core)] public static extern void sd_report([In] TicketRow[] rows, int count, [In, Out] ReportRow[] report, int workers);
}
