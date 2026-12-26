using ServiceDesk.Domain.Models;

namespace ServiceDesk.Domain.Services;

/// <summary>Өзгерістер туралы хабарлау тәсілі.</summary>
public interface INotifier
{
    void WorkerAssigned(Ticket ticket, Worker worker);
    void StatusChanged(Ticket ticket, User author, string? comment);
}

/// <summary>Хаттарды құрастырып, «Пошта» бөліміне қосады.</summary>
public class MailNotifier(TicketRepository repository, TimeProvider clock) : INotifier
{
    public void WorkerAssigned(Ticket ticket, Worker worker) =>
        Send(worker, $"№{ticket.Id} жаңа өтінім",
            $"""
            Сәлеметсіз бе, {worker.Name}!

            Сізге жаңа №{ticket.Id} өтінім тағайындалды: {ticket.Title}

            Санат: {ticket.Category}
            Сипаттама: {ticket.Description}

            -- Mini Service Desk
            """);

    public void StatusChanged(Ticket ticket, User author, string? comment) =>
        Send(author, $"№{ticket.Id} өтінімнің мәртебесі өзгерді",
            $"""
            Сәлеметсіз бе, {author.Name}!

            Сіздің №{ticket.Id} өтініміңіздің мәртебесі «{ticket.Status.Title()}» болып өзгерді. Түсініктеме: {comment ?? "–"}

            Өтінім тақырыбы: {ticket.Title}

            -- Mini Service Desk
            """);

    void Send(User to, string subject, string body) =>
        repository.AddMail(to, subject, body, clock.GetUtcNow().UtcDateTime);
}
