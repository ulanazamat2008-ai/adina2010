using Microsoft.AspNetCore.Components;
using ServiceDesk.Domain.Models;
using ServiceDesk.Domain.Services;
using ServiceDesk.Web.Services;

namespace ServiceDesk.Web.Pages;

/// <summary>Барлық беттің базалық класы: ортақ қызметтер және беттің атауы.</summary>
public abstract class SdPage : ComponentBase
{
    [Inject] protected AppState State { get; set; } = null!;
    [Inject] protected TicketRepository Repository { get; set; } = null!;

    /// <summary>Жоғарғы жолақта және браузер қойындысында көрінетін атау.</summary>
    protected abstract string Title { get; }

    protected User User => State.CurrentUser!;

    protected override void OnParametersSet() => State.SetTitle(Title);
}
