using System.Text.Json;
using System.Text.Json.Serialization;
using ServiceDesk.Domain.Models;

namespace ServiceDesk.Domain.Services;

/// <summary>Қоймада JSON түрінде сақталатын деректер.</summary>
public class StoreData
{
    public List<Ticket> Tickets { get; set; } = [];
    public List<MailMessage> Mails { get; set; } = [];
}

[JsonSerializable(typeof(StoreData))]
partial class StoreJson : JsonSerializerContext;

/// <summary>Барлық деректі оқу және сақтау осы класс арқылы жүреді.</summary>
public class TicketRepository
{
    const string Key = "service-desk-v2";

    readonly IStorage storage;
    readonly TimeProvider clock;
    StoreData data;

    public TicketRepository(IStorage storage, TimeProvider clock)
    {
        this.storage = storage;
        this.clock = clock;
        data = Load() ?? DemoData.Create(Users, clock.GetUtcNow().UtcDateTime);
        Save();
    }

    public IReadOnlyList<User> Users { get; } = DemoData.CreateUsers();
    public IReadOnlyList<Worker> Workers => Users.OfType<Worker>().ToList();
    public IReadOnlyList<Ticket> Tickets => data.Tickets;
    public IReadOnlyList<MailMessage> Mails => data.Mails;

    public User GetUser(int id) => Users.First(u => u.Id == id);
    public User? FindUser(string email) =>
        Users.FirstOrDefault(u => u.Email.Equals(email.Trim(), StringComparison.OrdinalIgnoreCase));
    public Ticket? FindTicket(int id) => data.Tickets.FirstOrDefault(t => t.Id == id);

    /// <summary>Пайдаланушы көре алатын өтінімдер, жаңасы бірінші тұрады.</summary>
    public List<Ticket> VisibleTo(User user) =>
        data.Tickets.Where(user.CanView).OrderByDescending(t => t.Id).ToList();

    internal void Add(Ticket ticket)
    {
        ticket.Id = data.Tickets.Select(t => t.Id).DefaultIfEmpty().Max() + 1;
        data.Tickets.Add(ticket);
    }

    internal void AddMail(User to, string subject, string body, DateTime time) =>
        data.Mails.Add(new MailMessage(data.Mails.Count + 1, to.Id, to.Name, to.Email, subject, body, time));

    public bool Save() => storage.Write(Key, JsonSerializer.Serialize(data, StoreJson.Default.StoreData));

    /// <summary>Деректерді бастапқы күйге қайтарады.</summary>
    public void Reset()
    {
        data = DemoData.Create(Users, clock.GetUtcNow().UtcDateTime);
        Save();
    }

    StoreData? Load()
    {
        if (storage.Read(Key) is not { } json) return null;
        try
        {
            return JsonSerializer.Deserialize(json, StoreJson.Default.StoreData);
        }
        catch (JsonException)
        {
            return null;  // бүлінген дерек оқылмайды, оның орнына бастапқы деректер алынады
        }
    }
}
