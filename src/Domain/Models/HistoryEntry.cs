namespace ServiceDesk.Domain.Models;

/// <summary>Өзгерістер тарихының бір жолы. Жазба құрылғаннан кейін өзгермейді.</summary>
public record HistoryEntry(
    int UserId, TicketStatus? OldStatus, TicketStatus NewStatus, string? Comment, DateTime Time);

/// <summary>Жүйе жіберген хат.</summary>
public record MailMessage(
    int Id, int ToUserId, string ToName, string ToEmail, string Subject, string Body, DateTime Time);

/// <summary>Пайдаланушыға ұсынылатын әрекет: жаңа мәртебе және батырманың жазуы.</summary>
public record TicketAction(TicketStatus Status, string Label);
