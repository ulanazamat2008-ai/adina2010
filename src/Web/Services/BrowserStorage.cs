using Microsoft.JSInterop;
using ServiceDesk.Domain.Services;

namespace ServiceDesk.Web.Services;

/// <summary>Деректерді браузердің localStorage қоймасында сақтайды.</summary>
public class BrowserStorage(IJSRuntime js) : IStorage
{
    readonly IJSInProcessRuntime js = (IJSInProcessRuntime)js;

    // Қойма жабық болса (мысалы, жеке терезеде), дерек бет жабылғанша жадта тұрады
    readonly MemoryStorage fallback = new();

    public string? Read(string key)
    {
        try { return js.Invoke<string?>("localStorage.getItem", key) ?? fallback.Read(key); }
        catch (JSException) { return fallback.Read(key); }
    }

    public bool Write(string key, string value)
    {
        try
        {
            js.InvokeVoid("localStorage.setItem", key, value);
            return true;
        }
        catch (JSException)
        {
            fallback.Write(key, value);
            return false;
        }
    }

    public void Remove(string key)
    {
        fallback.Remove(key);
        try { js.InvokeVoid("localStorage.removeItem", key); }
        catch (JSException) { }
    }
}
