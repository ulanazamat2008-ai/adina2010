using ServiceDesk.Domain.Algorithms;
using ServiceDesk.Domain.Models;

namespace ServiceDesk.Domain.Services;

/// <summary>
/// Өтініммен жасалатын операциялар. Әдістер қате болса оның мәтінін,
/// ал бәрі дұрыс болса null қайтарады.
/// </summary>
public class TicketService(TicketRepository repository, INotifier notifier, TimeProvider clock)
{
    DateTime Now => clock.GetUtcNow().UtcDateTime;

    public Ticket? Create(User author, string title, string? category, string description, string? photo, out TicketErrors errors)
    {
        title = title.Trim();
        description = description.Trim();
        errors = TicketAlgorithms.Validate(title, category, description);
        if (errors != TicketErrors.None || author is not Requester) return null;

        var ticket = new Ticket { Title = title, Category = category!, Description = description, Photo = photo };
        ticket.Open(author, Now);
        repository.Add(ticket);
        if (!repository.Save())
        {
            ticket.Photo = null;  // фото қоймаға сыймаса, өтінім фотосыз сақталады
            repository.Save();
        }
        return ticket;
    }

    public string? Assign(User user, Ticket ticket, int workerId)
    {
        if (user is not Dispatcher) return "Қол жеткізу тыйым салынған.";
        if (ticket.IsClosed) return "Өтінім жабылған, тағайындау мүмкін емес.";
        if (repository.Users.FirstOrDefault(u => u.Id == workerId) is not Worker worker)
            return "Тізімнен орындаушыны таңдаңыз.";

        ticket.AssignTo(worker, user, Now);
        notifier.WorkerAssigned(ticket, worker);
        repository.Save();
        return null;
    }

    public string? ChangeStatus(User user, Ticket ticket, TicketStatus status, string? comment)
    {
        comment = string.IsNullOrWhiteSpace(comment) ? null : comment.Trim();
        if (user.GetActions(ticket).All(a => a.Status != status))
            return "Бұл әрекет өтінімнің қазіргі мәртебесі үшін қолжетімсіз.";
        if (status.RequiresComment() && comment is null)
            return status == TicketStatus.Done ? "Не істелгенін жазыңыз" : "Қабылдамау себебін көрсетіңіз";

        ticket.ChangeStatus(status, user, comment, Now);
        notifier.StatusChanged(ticket, repository.GetUser(ticket.AuthorId), comment);
        repository.Save();
        return null;
    }
}
