namespace ServiceDesk.Domain.Models;

/// <summary>Өтінім мәртебелері. Реті C++ кодындағы Status тізімімен бірдей.</summary>
public enum TicketStatus { New, Assigned, InProgress, Done, Rejected }

/// <summary>Пайдаланушы рөлдері. Реті C++ кодындағы Role тізімімен бірдей.</summary>
public enum UserRole { Requester, Dispatcher, Worker }

public static class TicketStatusExtensions
{
    public static readonly TicketStatus[] All = Enum.GetValues<TicketStatus>();

    public static string Title(this TicketStatus status) => status switch
    {
        TicketStatus.New => "Жаңа",
        TicketStatus.Assigned => "Тағайындалды",
        TicketStatus.InProgress => "Орындалуда",
        TicketStatus.Done => "Орындалды",
        _ => "Қабылданбады"
    };

    public static bool IsFinal(this TicketStatus status) =>
        status is TicketStatus.Done or TicketStatus.Rejected;

    /// <summary>Өтінімді жабатын мәртебелерде түсініктеме міндетті.</summary>
    public static bool RequiresComment(this TicketStatus status) => status.IsFinal();
}
