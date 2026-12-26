using Microsoft.AspNetCore.Components.Web;
using Microsoft.AspNetCore.Components.WebAssembly.Hosting;
using ServiceDesk.Domain.Services;
using ServiceDesk.Web;
using ServiceDesk.Web.Services;

var builder = WebAssemblyHostBuilder.CreateDefault(args);
builder.RootComponents.Add<App>("#app");
builder.RootComponents.Add<HeadOutlet>("head::after");

builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddSingleton<IStorage, BrowserStorage>();
builder.Services.AddSingleton<TicketRepository>();
builder.Services.AddSingleton<INotifier, MailNotifier>();
builder.Services.AddSingleton<TicketService>();
builder.Services.AddSingleton<Browser>();
builder.Services.AddSingleton<AppState>();

await builder.Build().RunAsync();
