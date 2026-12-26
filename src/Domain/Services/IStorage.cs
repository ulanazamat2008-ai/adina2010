namespace ServiceDesk.Domain.Services;

/// <summary>Деректер сақталатын орын. Сайтта ол – браузер қоймасы, тестте – жедел жад.</summary>
public interface IStorage
{
    string? Read(string key);
    bool Write(string key, string value);
    void Remove(string key);
}

public class MemoryStorage : IStorage
{
    readonly Dictionary<string, string> items = [];

    public string? Read(string key) => items.GetValueOrDefault(key);
    public bool Write(string key, string value) { items[key] = value; return true; }
    public void Remove(string key) => items.Remove(key);
}
