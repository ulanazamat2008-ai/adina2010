namespace ServiceDesk.Domain.Models;

/// <summary>Өтінім санаттары. Қоймада санаттың аты сақталады.</summary>
public static class Category
{
    public static readonly string[] All =
        ["IT", "Сантехника", "Электрика", "Жылыту және желдету", "Жиһаз", "Басқа"];

    public static int IndexOf(string? name) => Array.IndexOf(All, name);
}
