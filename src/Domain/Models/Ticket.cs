using System.Text.Json.Serialization;

namespace ServiceDesk.Domain.Models;

/// <summary>
/// Өтінім. Мәртебе, орындаушы және тарих сырттан тек оқылады:
/// оларды AssignTo және ChangeStatus әдістері ғана бірге өзгертеді.
/// </summary>
public class Ticket
{
    public int Id { get; set; }
    public string Title { get; set; } = "";
    public string Description { get; set; } = "";
    public string Category { get; set; } = "";
    public int AuthorId { get; set; }
    public string? Photo { get; set; }
    public DateTime CreatedAt { get; set; }

    [JsonInclude]
    public TicketStatus Status { get; internal set; } = TicketStatus.New;
    [JsonInclude] public int? WorkerId { get; internal set; }
    [JsonInclude] internal List<HistoryEntry> Entries { get; set; } = [];

    [JsonIgnore] public IReadOnlyList<HistoryEntry> History => Entries;
    [JsonIgnore] public bool HasWorker => WorkerId is not null;
    [JsonIgnore] public bool IsClosed => Status.IsFinal();
    [JsonIgnore]
    public DateTime? ClosedAt => IsClosed ? Entries[^1].Time : null;

    internal void Open(User author, DateTime time)
    {
        AuthorId = author.Id;
        CreatedAt = time;
        Entries.Add(new HistoryEntry(
            author.Id, null, TicketStatus.New, "Өтінім құрылды", time));
    }

    internal void AssignTo(Worker worker, User by, DateTime time)
    {
        WorkerId = worker.Id;
        string comment = "Орындаушы тағайындалды: " + worker.Name;
        MoveTo(TicketStatus.Assigned, by, comment, time);
    }

    internal void ChangeStatus(
        TicketStatus status, User by, string? comment, DateTime time) =>
        MoveTo(status, by, comment, time);

    void MoveTo(TicketStatus status, User by, string? comment, DateTime time)
    {
        Entries.Add(new HistoryEntry(by.Id, Status, status, comment, time));
        Status = status;
    }
}
