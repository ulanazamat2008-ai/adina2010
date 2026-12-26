using Microsoft.AspNetCore.Components;
using ServiceDesk.Domain.Models;
using ServiceDesk.Domain.Services;

namespace ServiceDesk.Web.Services;

/// <summary>Қысқа хабарлама. Мәтіні бірдей екі хабарлама да екі бөлек объект болып саналады.</summary>
public class Toast(string type, string message)
{
    public string Type => type;
    public string Message => message;
}

/// <summary>Сайттың ортақ күйі: кім кіргені, қай бет ашық және хабарламалар.</summary>
public class AppState
{
    const string UserKey = "service-desk-user";
    const string Password = "123456";  // барлық тест аккаунтына ортақ

    readonly IStorage storage;
    readonly TicketRepository repository;
    readonly NavigationManager navigation;
    readonly Browser browser;

    public AppState(IStorage storage, TicketRepository repository, NavigationManager navigation, Browser browser)
    {
        this.storage = storage;
        this.repository = repository;
        this.navigation = navigation;
        this.browser = browser;
        if (int.TryParse(storage.Read(UserKey), out int id))
            CurrentUser = repository.Users.FirstOrDefault(u => u.Id == id);
    }

    public event Action? Changed;

    public User? CurrentUser { get; private set; }
    public string Title { get; private set; } = "Mini Service Desk";
    /// <summary>Деректер қайтарылғанда өседі, сонда ашық бет жаңадан салынады.</summary>
    public int DataVersion { get; private set; }
    public List<Toast> Toasts { get; } = [];

    /// <summary>Адрестің # белгісінен кейінгі бөлігі.</summary>
    public string Route => new Uri(navigation.Uri).Fragment.TrimStart('#');

    /// <summary>Адресте бет көрсетілмеген: рөлдің басты бетіне өту керек.</summary>
    public bool IsHomeRoute => Route is "" or "login" or "home";

    public void Go(string route) => browser.SetHash(route);

    public void SetTitle(string title)
    {
        if (Title == title) return;
        Title = title;
        Changed?.Invoke();
    }

    public bool SignIn(string email, string password)
    {
        if (repository.FindUser(email) is not { } user || password != Password) return false;
        CurrentUser = user;
        storage.Write(UserKey, user.Id.ToString());
        Notify("success", $"Қош келдіңіз, {user.Name}!");
        Go(PageMap.HomeOf(user));
        return true;
    }

    public void SignOut()
    {
        CurrentUser = null;
        storage.Remove(UserKey);
        Notify("success", "Жүйеден шықтыңыз.");
        Go("login");
    }

    public void ResetData()
    {
        repository.Reset();
        DataVersion++;
        Notify("success", "Деректер бастапқы күйге қайтарылды.");
        if (CurrentUser is not null) Go(PageMap.HomeOf(CurrentUser));
    }

    public void Notify(string type, string message)
    {
        var toast = new Toast(type, message);
        Toasts.Add(toast);
        Changed?.Invoke();
        _ = HideLater(toast);
    }

    public void Hide(Toast toast)
    {
        if (Toasts.Remove(toast)) Changed?.Invoke();
    }

    async Task HideLater(Toast toast)
    {
        await Task.Delay(5000);
        Hide(toast);
    }
}
