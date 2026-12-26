using ServiceDesk.Domain.Algorithms;

namespace ServiceDesk.Domain.Models;

/// <summary>
/// Пайдаланушының базалық класы. Әр рөл өз құқықтарын және
/// әрекеттерін туынды класта анықтайды.
/// </summary>
public abstract class User(int id, string name, string email)
{
    public int Id { get; } = id;
    public string Name { get; } = name;
    public string Email { get; } = email;

    public abstract UserRole Role { get; }
    public abstract string RoleName { get; }

    /// <summary>Пайдаланушы бұл өтінімді көре ала ма?</summary>
    public abstract bool CanView(Ticket ticket);

    /// <summary>Рөлге тән әрекеттер. Әдепкіде әрекет жоқ.</summary>
    protected virtual IEnumerable<TicketAction> Candidates(Ticket ticket) =>
        [];

    /// <summary>
    /// Қазіргі мәртебеде рұқсат етілген әрекеттер.
    /// Ережені C++ алгоритмі тексереді.
    /// </summary>
    public IReadOnlyList<TicketAction> GetActions(Ticket ticket) =>
        CanView(ticket)
            ? Candidates(ticket)
                .Where(a => TicketAlgorithms.CanChange(Role, ticket, a.Status))
                .ToList()
            : [];

    public string Initials =>
        string.Concat(Name.Split(' ', StringSplitOptions.RemoveEmptyEntries)
            .Take(2).Select(p => p[0])).ToUpperInvariant();
}

/// <summary>Өтініш беруші: тек өз өтінімдерін көреді.</summary>
public sealed class Requester(int id, string name, string email)
    : User(id, name, email)
{
    public override UserRole Role => UserRole.Requester;
    public override string RoleName => "Өтініш беруші";
    public override bool CanView(Ticket ticket) => ticket.AuthorId == Id;
}

/// <summary>Диспетчер: барлық өтінімді көреді және бөледі.</summary>
public sealed class Dispatcher(int id, string name, string email)
    : User(id, name, email)
{
    public override UserRole Role => UserRole.Dispatcher;
    public override string RoleName => "Диспетчер";
    public override bool CanView(Ticket ticket) => true;

    protected override IEnumerable<TicketAction> Candidates(Ticket ticket) =>
    [
        new(TicketStatus.InProgress, "Жұмысқа беру"),
        new(TicketStatus.Done, "Орындалды деп белгілеу"),
        new(TicketStatus.Rejected, "Қабылдамау")
    ];
}

/// <summary>Орындаушы: өзіне тағайындалған өтінімдерді орындайды.</summary>
public sealed class Worker(int id, string name, string email)
    : User(id, name, email)
{
    public override UserRole Role => UserRole.Worker;
    public override string RoleName => "Орындаушы";
    public override bool CanView(Ticket ticket) => ticket.WorkerId == Id;

    protected override IEnumerable<TicketAction> Candidates(Ticket ticket) =>
    [
        new(TicketStatus.InProgress, "Жұмысқа алу"),
        new(TicketStatus.Done, "Аяқтау"),
        new(TicketStatus.Rejected, "Қабылдамау")
    ];
}
