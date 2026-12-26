using Microsoft.JSInterop;

namespace ServiceDesk.Web.Services;

/// <summary>Браузердің өзі ғана орындай алатын әрекеттер (wwwroot/js/site.js).</summary>
public class Browser(IJSRuntime js)
{
    readonly IJSInProcessRuntime js = (IJSInProcessRuntime)js;

    public void ScrollTo(string elementId) => js.InvokeVoid("site.scrollTo", elementId);
    // NavigateTo тек # бөлігі өзгергенде LocationChanged оқиғасын шақырмайды, сондықтан адрес тікелей ауысады
    public void SetHash(string route) => js.InvokeVoid("site.setHash", route);
    public void ScrollTop() => js.InvokeVoid("site.scrollTop");
    public void ShowFirstError(string formId) => js.InvokeVoid("site.showFirstError", formId);
    public void SetBodyClass(string name) => js.InvokeVoid("site.setBodyClass", name);
}
