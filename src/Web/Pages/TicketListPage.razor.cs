using Microsoft.AspNetCore.Components;
using ServiceDesk.Domain.Models;

namespace ServiceDesk.Web.Pages;

/// <summary>
/// Өтінімдер тізімі бар беттердің ортақ класы. Туынды класс тек
/// мәтіндерді және көрсетілетін бағандарды таңдайды.
/// </summary>
public abstract partial class TicketListPage
{
    protected abstract string Subtitle { get; }
    protected virtual string Placeholder => "Нөмір, тақырып, сипаттама бойынша іздеу...";
    protected virtual bool ShowAuthor => false;
    protected virtual bool ShowWorker => false;
    protected virtual bool CategoryFilter => false;
    protected virtual TicketStatus[] HiddenStatuses => [];
    protected virtual RenderFragment? Action => null;
}

public class MyTicketsPage : TicketListPage
{
    protected override string Title => "Менің өтінімдерім";
    protected override string Subtitle => "Барлық өтінімдеріңіз және олардың қазіргі мәртебесі";
    protected override bool ShowWorker => true;
    protected override RenderFragment? Action => CreateLink;
}

public class DispatcherPage : TicketListPage
{
    protected override string Title => "Барлық өтінімдер";
    protected override string Subtitle => "Өтінімдерді орындаушыларға бөліп, орындалуын бақылаңыз";
    protected override string Placeholder => "Нөмір, тақырып, өтініш беруші, орындаушы бойынша іздеу...";
    protected override bool ShowAuthor => true;
    protected override bool ShowWorker => true;
    protected override bool CategoryFilter => true;

    protected override RenderFragment? Action
    {
        get
        {
            int waiting = Repository.Tickets.Count(t => t.Status == TicketStatus.New);
            return waiting > 0 ? WaitingButton(waiting) : null;
        }
    }
}

public class WorkerPage : TicketListPage
{
    protected override string Title => "Менің тапсырмаларым";
    protected override string Subtitle => "Сізге тағайындалған өтінімдер";
    protected override string Placeholder => "Нөмір, тақырып, өтініш беруші бойынша іздеу...";
    protected override bool ShowAuthor => true;
    protected override TicketStatus[] HiddenStatuses => [TicketStatus.New];
}
