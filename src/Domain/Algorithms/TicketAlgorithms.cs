using System.Text;
using ServiceDesk.Domain.Models;

namespace ServiceDesk.Domain.Algorithms;

[Flags]
public enum TicketErrors { None = 0, Title = 1, Category = 2, Description = 4 }

/// <summary>Есептің бір жолы. Percent немесе AverageTime бос болса, есептейтін дерек жоқ.</summary>
public record WorkerReport(
    User Worker, int Assigned, int InProgress, int Done, int Rejected, int? Percent, TimeSpan? AverageTime);

/// <summary>
/// C# кластары мен C++ модулінің арасындағы көпір: объектілерді қарапайым
/// жазбаларға айналдырып, C++ функциясын шақырады.
/// </summary>
public static class TicketAlgorithms
{
    public static TicketErrors Validate(string title, string? category, string description) =>
        (TicketErrors)NativeCore.sd_validate_ticket(
            Utf8(title), Category.IndexOf(category), Category.All.Length, Utf8(description));

    public static bool CanChange(UserRole role, Ticket ticket, TicketStatus newStatus) =>
        NativeCore.sd_can_change((int)role, (int)ticket.Status, ticket.HasWorker ? 1 : 0, (int)newStatus) == 1;

    /// <summary>Файлдың алғашқы байттары суретке (JPG, PNG, GIF, WEBP) сәйкес келе ме?</summary>
    public static bool IsImage(byte[] header) => NativeCore.sd_image_kind(header, header.Length) != 0;

    /// <summary>Өтінімдерді кілт сөз, мәртебе және санат бойынша іріктейді.</summary>
    public static List<Ticket> Filter(
        IReadOnlyList<Ticket> tickets, Func<Ticket, string> searchText, string query, TicketStatus? status, string? category)
    {
        var rows = new TicketRow[tickets.Count];
        var texts = new List<byte>();
        for (int i = 0; i < rows.Length; i++)
        {
            rows[i] = ToRow(tickets[i]);
            rows[i].TextOffset = texts.Count;
            texts.AddRange(Utf8(searchText(tickets[i])));
        }

        var found = new int[rows.Length];
        int count = NativeCore.sd_filter(rows, rows.Length, [.. texts, 0], Utf8(query.Trim()),
            status is null ? -1 : (int)status, string.IsNullOrEmpty(category) ? -1 : Category.IndexOf(category), found);
        return found.Take(count).Select(i => tickets[i]).ToList();
    }

    public static IReadOnlyDictionary<TicketStatus, int> CountByStatus(IReadOnlyList<Ticket> tickets)
    {
        var counts = new int[TicketStatusExtensions.All.Length];
        NativeCore.sd_count_statuses(tickets.Select(ToRow).ToArray(), tickets.Count, counts);
        return TicketStatusExtensions.All.ToDictionary(s => s, s => counts[(int)s]);
    }

    /// <summary>Орындалған өтінімдердің жабылғандар ішіндегі пайызы. Жабылғаны жоқ болса – null.</summary>
    public static int? Percent(int done, int rejected) => OrNull(NativeCore.sd_percent(done, rejected));

    public static List<WorkerReport> Report(IReadOnlyList<Ticket> tickets, IReadOnlyList<Worker> workers)
    {
        var report = workers.Select(w => new ReportRow { WorkerId = w.Id }).ToArray();
        NativeCore.sd_report(tickets.Select(ToRow).ToArray(), tickets.Count, report, report.Length);
        return report.Select((r, i) => new WorkerReport(
            workers[i], r.Assigned, r.InProgress, r.Done, r.Rejected, OrNull(r.Percent),
            r.AverageMinutes < 0 ? null : TimeSpan.FromMinutes(r.AverageMinutes))).ToList();
    }

    static TicketRow ToRow(Ticket t) => new()
    {
        Id = t.Id,
        Status = (int)t.Status,
        Category = Category.IndexOf(t.Category),
        WorkerId = t.WorkerId ?? 0,
        CreatedMinutes = Minutes(t.CreatedAt),
        ClosedMinutes = t.ClosedAt is { } closed ? Minutes(closed) : 0
    };

    static int Minutes(DateTime time) => (int)(time - DateTime.UnixEpoch).TotalMinutes;
    static int? OrNull(int value) => value < 0 ? null : value;

    // C++ мәтіннің соңын нөлдік байт арқылы таниды
    static byte[] Utf8(string text) => [.. Encoding.UTF8.GetBytes(text.Replace("\0", "")), 0];
}
