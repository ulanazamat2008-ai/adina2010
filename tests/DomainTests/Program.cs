using ServiceDesk.Domain.Algorithms;
using ServiceDesk.Domain.Models;
using ServiceDesk.Domain.Services;

Console.OutputEncoding = System.Text.Encoding.UTF8;
int number = 0, failed = 0;

void Check<T>(string name, T expected, T actual)
{
    number++;
    bool ok = EqualityComparer<T>.Default.Equals(expected, actual);
    if (!ok) failed++;
    Console.WriteLine($"{number,2} {name}: күтілгені={Show(expected)}, нақты={Show(actual)} {(ok ? "OK" : "FAIL")}");
}
static string Show(object? value) => value?.ToString() ?? "null";

var storage = new MemoryStorage();
var clock = new TestClock();
var repository = new TicketRepository(storage, clock);
var service = new TicketService(repository, new MailNotifier(repository, clock), clock);
var author = repository.Users.OfType<Requester>().First();
var stranger = repository.Users.OfType<Requester>().Last();
var dispatcher = repository.Users.OfType<Dispatcher>().First();
var worker = repository.Workers[0];
var otherWorker = repository.Workers[1];

// Мұрагерлік және полиморфизм
foreach (var type in new[] { typeof(Requester), typeof(Dispatcher), typeof(Worker) })
    Console.WriteLine($"type {type.Name} -> {type.BaseType!.Name} (abstract: {type.BaseType.IsAbstract})");
Check("CanView: өтініш беруші көретін өтінім саны", 3, repository.VisibleTo(author).Count);
Check("CanView: диспетчер көретін өтінім саны", 5, repository.VisibleTo(dispatcher).Count);
Check("CanView: орындаушы көретін өтінім саны", 2, repository.VisibleTo(worker).Count);

// Өтінімнің толық жолы
Check("Create: бос форма", null, service.Create(author, " ", null, "", null, out var errors)?.Id);
Check("Create: бос форманың қателері", TicketErrors.Title | TicketErrors.Category | TicketErrors.Description, errors);
Check("Create: диспетчер өтінім жасай алмайды", null, service.Create(dispatcher, "Кран ағып тұр", "Сантехника", "Асүйде су тамып тұр", null, out _)?.Id);
var ticket = service.Create(author, "  Кран ағып тұр ", "Сантехника", "Асүйде су тамып тұр", null, out _)!;
Check("Create: нөмірі", 6, ticket.Id);
Check("Create: тақырыптың шеткі бос орындары алынды", "Кран ағып тұр", ticket.Title);
Check("Create: мәртебесі", TicketStatus.New, ticket.Status);

Console.WriteLine($"actions new: {author.Role}={Labels(author)}; {dispatcher.Role}={Labels(dispatcher)}; {worker.Role}={Labels(worker)}");
Check("Assign: өтініш беруші тағайындай алмайды", "Қол жеткізу тыйым салынған.", service.Assign(author, ticket, worker.Id));
Check("Assign: орындаушы емес адам", "Тізімнен орындаушыны таңдаңыз.", service.Assign(dispatcher, ticket, author.Id));
Check("Assign: дұрыс", null, service.Assign(dispatcher, ticket, worker.Id));
Check("Assign: мәртебесі", TicketStatus.Assigned, ticket.Status);
Check("Assign: хат кімге кетті", worker.Email, repository.Mails[^1].ToEmail);
Console.WriteLine($"actions assigned: {author.Role}={Labels(author)}; {dispatcher.Role}={Labels(dispatcher)}; {worker.Role}={Labels(worker)}");

Check("ChangeStatus: бөтен орындаушы", "Бұл әрекет өтінімнің қазіргі мәртебесі үшін қолжетімсіз.", service.ChangeStatus(otherWorker, ticket, TicketStatus.InProgress, null));
Check("ChangeStatus: жұмысқа алу", null, service.ChangeStatus(worker, ticket, TicketStatus.InProgress, null));
Check("ChangeStatus: түсініктемесіз аяқтау", "Не істелгенін жазыңыз", service.ChangeStatus(worker, ticket, TicketStatus.Done, "  "));
Check("ChangeStatus: мәртебе өзгермеді", TicketStatus.InProgress, ticket.Status);
clock.Advance(TimeSpan.FromMinutes(90));
Check("ChangeStatus: аяқтау", null, service.ChangeStatus(worker, ticket, TicketStatus.Done, "Кранды ауыстырдым"));
Check("Ticket.IsClosed", true, ticket.IsClosed);
Check("Ticket.ClosedAt - CreatedAt", TimeSpan.FromMinutes(90), ticket.ClosedAt - ticket.CreatedAt);
Check("History: жазба саны", 4, ticket.History.Count);
Check("ChangeStatus: жабық өтінім", "Бұл әрекет өтінімнің қазіргі мәртебесі үшін қолжетімсіз.", service.ChangeStatus(dispatcher, ticket, TicketStatus.Rejected, "Себеп"));
Check("Assign: жабық өтінім", "Өтінім жабылған, тағайындау мүмкін емес.", service.Assign(dispatcher, ticket, worker.Id));
Check("Mails: автордың хаттары", 2, repository.Mails.Count(m => m.ToUserId == author.Id));
Check("CanView: бөтен өтініш беруші", false, stranger.CanView(ticket));

// Сақтау және қайта жүктеу
var reloaded = new TicketRepository(storage, clock);
Check("Repository: қайта жүктелген өтінім саны", 6, reloaded.Tickets.Count);
Check("Repository: мәртебе сақталды", TicketStatus.Done, reloaded.FindTicket(6)!.Status);
Check("Repository: тарих сақталды", 4, reloaded.FindTicket(6)!.History.Count);
Check("HistoryEntry: мәндері бірдей жазбалар тең", ticket.History[0], reloaded.FindTicket(6)!.History[0]);
storage.Write("service-desk-v2", "{бүлінген");
Check("Repository: бүлінген деректің орнына бастапқы дерек", 5, new TicketRepository(storage, clock).Tickets.Count);

// C++ алгоритмдері C# арқылы
var row = TicketAlgorithms.Report(repository.Tickets, repository.Workers)[0];
Check("Report: орындалғаны", 2, row.Done);
Check("Report: орындалу пайызы", 100, row.Percent);
Check("Report: орташа уақыты", TimeSpan.FromMinutes((240 + 90) / 2), row.AverageTime);
Check("Percent: жабылған өтінім жоқ", null, TicketAlgorithms.Percent(0, 0));
Check("Filter: «КРАН»", 2, TicketAlgorithms.Filter(repository.Tickets, t => t.Title, "КРАН", null, null).Count);
Check("Filter: бос тізім", 0, TicketAlgorithms.Filter([], t => t.Title, "кран", null, null).Count);

Console.WriteLine($"total={number} failed={failed}");
return failed;

string Labels(User user) => "[" + string.Join(", ", user.GetActions(ticket).Select(a => a.Label)) + "]";

class TestClock : TimeProvider
{
    DateTimeOffset now = new(2026, 12, 21, 9, 0, 0, TimeSpan.Zero);
    public override DateTimeOffset GetUtcNow() => now;
    public void Advance(TimeSpan time) => now += time;
}
