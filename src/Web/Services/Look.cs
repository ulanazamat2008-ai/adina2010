using ServiceDesk.Domain.Models;

namespace ServiceDesk.Web.Services;

/// <summary>Мәртебелер мен санаттардың түсі және белгішесі, күн форматы.</summary>
public static class Look
{
    public static string CssClass(this TicketStatus status) => status switch
    {
        TicketStatus.New => "status-new",
        TicketStatus.Assigned => "status-assigned",
        TicketStatus.InProgress => "status-in_progress",
        TicketStatus.Done => "status-done",
        _ => "status-rejected"
    };

    public static string Icon(this TicketStatus status) => status switch
    {
        TicketStatus.New => "bi-inbox",
        TicketStatus.Assigned => "bi-person-check",
        TicketStatus.InProgress => "bi-gear-wide-connected",
        TicketStatus.Done => "bi-check2-circle",
        _ => "bi-x-octagon"
    };

    public static string ActionIcon(TicketStatus status) => status switch
    {
        TicketStatus.InProgress => "bi-play-fill",
        TicketStatus.Done => "bi-check2",
        _ => "bi-x-lg"
    };

    public static string CategoryIcon(string category) => category switch
    {
        "IT" => "bi-pc-display",
        "Сантехника" => "bi-droplet",
        "Электрика" => "bi-lightning-charge",
        "Жылыту және желдету" => "bi-thermometer-half",
        "Жиһаз" => "bi-lamp",
        _ => "bi-three-dots"
    };

    public static string Day(DateTime utc) => utc.ToLocalTime().ToString("dd.MM.yyyy");
    public static string Hour(DateTime utc) => utc.ToLocalTime().ToString("HH:mm");
    public static string DayHour(DateTime utc) => $"{Day(utc)} {Hour(utc)}";

    public static string Duration(TimeSpan? time) => time switch
    {
        null => "–",
        { TotalHours: >= 1 } t => $"{(int)t.TotalHours} сағ {t.Minutes} мин",
        { } t => $"{t.Minutes} мин"
    };

    public static uint Hash(string text, uint seed = 7) => text.Aggregate(seed, (h, c) => unchecked(h * 31 + c));
}
