using Microsoft.AspNetCore.Components;
using ServiceDesk.Domain.Models;
using ServiceDesk.Web.Pages;

namespace ServiceDesk.Web.Services;

/// <summary>Мәзірдегі бір бет. Role бос болса, бет барлық рөлге ашық.</summary>
public record PageInfo(string Route, string Title, string Icon, RenderFragment Content, UserRole? Role = null);

/// <summary>Адрес бойынша бетті табады және оған рөлдің құқығын тексереді.</summary>
public static class PageMap
{
    static readonly PageInfo[] Pages =
    [
        new("my", "Менің өтінімдерім", "bi-grid-1x2", Page<MyTicketsPage>(), UserRole.Requester),
        new("create", "Өтінім жасау", "bi-plus-circle", Page<CreatePage>(), UserRole.Requester),
        new("dispatcher", "Барлық өтінімдер", "bi-kanban", Page<DispatcherPage>(), UserRole.Dispatcher),
        new("report", "Есеп", "bi-bar-chart", Page<ReportPage>(), UserRole.Dispatcher),
        new("worker", "Менің тапсырмаларым", "bi-list-task", Page<WorkerPage>(), UserRole.Worker),
        new("mail", "Пошта", "bi-envelope-paper", Page<MailPage>()),
        new("about", "Жоба туралы", "bi-journal-check", Page<AboutPage>())
    ];

    public static IEnumerable<PageInfo> MenuOf(User user) =>
        Pages.Where(p => p.Role is null || p.Role == user.Role);

    public static string HomeOf(User user) => MenuOf(user).First().Route;

    public static RenderFragment Find(User user, string route)
    {
        if (route.StartsWith("ticket-") && int.TryParse(route[7..], out int id)) return TicketPage(id);
        if (Pages.FirstOrDefault(p => p.Route == route) is not { } page)
            return Error(404, "Бет табылмады", "Мұндай бет жоқ.");
        return page.Role is null || page.Role == user.Role
            ? page.Content
            : Error(403, "Қол жеткізу тыйым салынған", "Сіздің рөліңізде бұл бетті қарауға құқық жоқ.");
    }

    static RenderFragment Page<T>() where T : SdPage => builder =>
    {
        builder.OpenComponent<T>(0);
        builder.CloseComponent();
    };

    static RenderFragment TicketPage(int id) => builder =>
    {
        builder.OpenComponent<TicketPage>(0);
        builder.AddAttribute(1, nameof(ServiceDesk.Web.Pages.TicketPage.Id), id);
        builder.CloseComponent();
    };

    static RenderFragment Error(int code, string title, string text) => builder =>
    {
        builder.OpenComponent<ErrorPage>(0);
        builder.AddAttribute(1, nameof(ErrorPage.Code), code);
        builder.AddAttribute(2, nameof(ErrorPage.Heading), title);
        builder.AddAttribute(3, nameof(ErrorPage.Text), text);
        builder.CloseComponent();
    };
}
