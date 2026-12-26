using ServiceDesk.Domain.Models;

namespace ServiceDesk.Domain.Services;

/// <summary>Тест аккаунттары мен бастапқы өтінімдер. Барлық дерек ойдан құрастырылған.</summary>
static class DemoData
{
    public static List<User> CreateUsers() =>
    [
        new Requester(1, "Әбдірахманов Нұрлан Серікұлы", "user@example.com"),
        new Requester(2, "Жұмабаева Айгерім Қанатқызы", "user2@example.com"),
        new Dispatcher(3, "Тоқтаров Дәурен Асқарұлы", "dispatcher@example.com"),
        new Worker(4, "Сәрсенбаев Бауыржан Ержанұлы", "worker@example.com"),
        new Worker(5, "Ахметов Ерлан Маратұлы", "worker2@example.com")
    ];

    public static StoreData Create(IReadOnlyList<User> users, DateTime now)
    {
        var data = new StoreData();
        var dispatcher = users.OfType<Dispatcher>().First();
        var worker = users.OfType<Worker>().First();
        var worker2 = users.OfType<Worker>().Last();
        DateTime Ago(int hours) => now.AddHours(-hours);

        Ticket Add(int authorId, string category, string title, string description, int hours)
        {
            var ticket = new Ticket { Id = data.Tickets.Count + 1, Category = category, Title = title, Description = description };
            ticket.Open(users.First(u => u.Id == authorId), Ago(hours));
            data.Tickets.Add(ticket);
            return ticket;
        }

        Add(1, "IT", "214-кабинеттегі принтер қосылмайды",
            "HP LaserJet принтері қосылмайды, қуат индикаторы жанбайды. Розетканы тексердік – жұмыс істейді.", 1);

        Add(2, "Сантехника", "2-қабаттағы асүйде кран ағып тұр",
            "Араластырғыштың астынан су үнемі тамып тұр, раковинаның астына су жиналды.", 24)
            .AssignTo(worker2, dispatcher, Ago(20));

        var lamp = Add(1, "Электрика", "Мәжіліс залында жарық жыпылықтайды",
            "Төбедегі екі шам жыпылықтайды, жұмыс істеу мүмкін емес.", 48);
        lamp.AssignTo(worker, dispatcher, Ago(47));
        lamp.ChangeStatus(TicketStatus.InProgress, worker, "Жаңа шамдарға тапсырыс бердім, ертең таңертең ауыстырамын.", Ago(40));

        var folder = Add(1, "IT", "Ортақ папкаға кіру мүмкін емес",
            @"Құпиясөзді ауыстырғаннан кейін \\server\docs желілік папкасы ашылмайды.", 72);
        folder.AssignTo(worker, dispatcher, Ago(71));
        folder.ChangeStatus(TicketStatus.InProgress, worker, null, Ago(70));
        folder.ChangeStatus(TicketStatus.Done, worker, "Windows тіркелгі деректері менеджерінде деректерді жаңарттым, папкаға кіру қалпына келді.", Ago(68));

        Add(2, "Жиһаз", "Жаңа кресло сатып алу",
            "Жаңа кеңсе креслосын сатып алуды сұраймын, ескісі ыңғайсыз.", 96)
            .ChangeStatus(TicketStatus.Rejected, dispatcher, "Жиһаз сатып алу қызмет көрсету аясына кірмейді. Басшының атына қызметтік хат жазыңыз.", Ago(95));

        return data;
    }
}
