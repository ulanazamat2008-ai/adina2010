using System.Globalization;
using System.Text;

namespace ServiceDesk.Web.Services;

/// <summary>Пейзаждың баптаулары. Seed бірдей болса, сурет те бірдей шығады.</summary>
public record SceneOptions(
    int Palette = 0, uint Seed = 1, bool Peak = false, bool Terraces = false, bool Frame = false, bool Birds = true);

/// <summary>Тау пейзажын SVG түрінде салады: бес қабат, күн, тұман және құстар.</summary>
public class SceneBuilder(SceneOptions options)
{
    const int Width = 1600, Height = 900;

    record Palette(string Top, string Middle, string Bottom, string Light, string[] Layers);

    static readonly Palette[] Palettes =
    [
        new("#0f1e1a", "#2e4a3f", "#c9a45a", "#f3d48a", ["#4d6b5c", "#35513f", "#243b2e", "#172a20", "#0c1712"]),
        new("#0b1716", "#1f3d3b", "#7fa79c", "#cfe6dc", ["#4e7470", "#375a55", "#26443f", "#18302c", "#0c1a18"]),
        new("#120f0c", "#3a2a1c", "#b9773c", "#f0b56a", ["#5a4a3a", "#3e3427", "#2a251c", "#1a1712", "#0e0d0a"]),
        new("#060b09", "#10211a", "#2f4d3c", "#9fc7a3", ["#2c4637", "#22392c", "#192c22", "#112018", "#08120d"]),
        new("#1a201e", "#4a5753", "#a7b1aa", "#eef2ea", ["#6c7a73", "#56645d", "#3e4a44", "#28322d", "#141a17"])
    ];

    // Әр қабаттың биіктігі, толқыны және кедір-бұдырының саны
    static readonly (int Y, int Wave, int Detail)[] Layers =
        [(470, 170, 9), (560, 150, 12), (640, 120, 15), (730, 95, 18), (820, 70, 22)];

    static int nextId;

    readonly Palette palette = Palettes[options.Palette % Palettes.Length];
    readonly string id = "sc" + ++nextId;
    readonly StringBuilder svg = new();
    uint state = options.Seed;

    public string Build()
    {
        var layers = new StringBuilder();
        for (int i = 0; i < Layers.Length; i++) layers.Append(Layer(i));
        double sunX = options.Peak ? 800 : 300 + Random() * 1000;
        double sunY = options.Peak ? 330 : 260 + Random() * 120;

        Add($"""<svg class="scene" viewBox="0 0 {Width} {Height}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><defs>""");
        Add($"""<linearGradient id="{id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{palette.Top}"/><stop offset=".55" stop-color="{palette.Middle}"/><stop offset="1" stop-color="{palette.Bottom}"/></linearGradient>""");
        Add($"""<radialGradient id="{id}g"><stop offset="0" stop-color="{palette.Light}" stop-opacity=".55"/><stop offset="1" stop-color="{palette.Light}" stop-opacity="0"/></radialGradient>""");
        Add($"""<filter id="{id}b" x="-20%" y="-200%" width="140%" height="500%"><feGaussianBlur stdDeviation="30"/></filter></defs>""");
        Add($"""<rect width="{Width}" height="{Height}" fill="url(#{id}s)"/>""");
        Add($"""<circle cx="{sunX:F0}" cy="{sunY:F0}" r="420" fill="url(#{id}g)"/><circle cx="{sunX:F0}" cy="{sunY:F0}" r="52" fill="{palette.Light}" opacity=".55"/>""");
        if (options.Birds)
            svg.Append("""<g class="sc-birds" stroke="#0b1410" stroke-width="5" fill="none" stroke-linecap="round" opacity=".75"><path d="M1040 240 q18 -16 36 0 q18 -16 36 0"/><path d="M1130 200 q12 -11 24 0 q12 -11 24 0"/><path d="M990 300 q10 -9 20 0 q10 -9 20 0"/></g>""");
        svg.Append(layers);
        if (options.Frame)
            svg.Append("""<g class="ly" data-d="0.5"><path d="M0 0 L330 0 C300 120 360 210 260 300 C200 360 250 470 170 560 C120 640 180 760 90 900 L0 900Z" fill="#07100c"/><path d="M1600 0 L1290 0 C1320 140 1250 230 1350 330 C1420 410 1340 520 1430 610 C1490 700 1430 800 1510 900 L1600 900Z" fill="#07100c"/><path d="M0 820 C300 770 520 800 800 845 C1080 800 1320 770 1600 820 L1600 900 L0 900Z" fill="#0b1410"/></g>""");
        return svg.Append("</svg>").ToString();
    }

    string Layer(int index)
    {
        var (baseY, wave, detail) = Layers[index];
        var points = new List<(double X, double Y)>();
        double previous = 0;
        int count = detail * 4;
        for (int i = 0; i <= count; i++)
        {
            double x = -60 + i * (Width + 120.0) / count;
            double big = Math.Sin((double)i / count * Math.PI * (detail / 3.0) + index * 1.7 + options.Seed) * 0.5 + 0.5;
            previous = previous * 0.55 + Random() * 0.45;
            double y = baseY - wave * (0.2 + 0.55 * big + 0.45 * previous) + (Random() - 0.5) * 18;
            if (options.Peak && index == 1)
            {
                double d = (x - 800) / (x < 800 ? 120 : 175);
                y -= 360 * Math.Exp(-d * d) * (0.94 + Random() * 0.06);
            }
            if (options.Peak && index == 2) y -= 140 * Math.Exp(-Math.Pow((x - 560) / 200, 2));
            points.Add((x, y));
        }

        string line = string.Join(' ', points.Select(p => Text($"{p.X:F0},{p.Y:F0}")));
        var g = new StringBuilder(Text($"""<g class="ly" data-d="{0.06 + index * 0.07:F2}"><polygon points="-60,{Height} {line} {Width + 60},{Height}" fill="{palette.Layers[index]}"/>"""));
        if (index < 4)
            g.Append(Text($"""<polyline points="{line}" stroke="{palette.Light}" stroke-opacity="{0.16 - index * 0.03:F2}" stroke-width="3" fill="none"/>"""));
        if (options.Terraces && index == 3)
            for (int k = 0; k < 7; k++)
                g.Append(Text($"""<path d="M{120 + k * 30} {740 + k * 22} Q 800 {694 + k * 22} {1480 - k * 30} {740 + k * 22}" stroke="#5f8a5a" stroke-opacity=".35" stroke-width="5" fill="none"/>"""));
        if (index < 4)
            g.Append(Text($"""<ellipse class="sc-mist" cx="{300 + Random() * 1000:F0}" cy="{baseY - 10}" rx="{700 + Random() * 300:F0}" ry="60" fill="#e8efe9" filter="url(#{id}b)" opacity="{0.22 - index * 0.04:F2}"/>"""));
        return g.Append("</g>").ToString();
    }

    // Қарапайым кездейсоқ сандар генераторы (mulberry32): нәтижесі тек Seed мәніне тәуелді
    double Random()
    {
        unchecked
        {
            state += 0x6D2B79F5;
            uint t = (state ^ (state >> 15)) * (1 | state);
            t = (t + (t ^ (t >> 7)) * (61 | t)) ^ t;
            return (t ^ (t >> 14)) / 4294967296.0;
        }
    }

    void Add(FormattableString text) => svg.Append(Text(text));
    static string Text(FormattableString text) => text.ToString(CultureInfo.InvariantCulture);
}
