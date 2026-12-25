"""Create original, scalable-resolution PWA icons using Pillow (not needed to build)."""
from PIL import Image, ImageDraw
from pathlib import Path

out = Path(__file__).resolve().parents[1] / "public" / "icons"
out.mkdir(exist_ok=True)
for size, filename, mask in [(192, "icon-192.png", False), (512, "icon-512.png", False), (512, "maskable-512.png", True)]:
    scale = 4
    n = size * scale
    im = Image.new("RGBA", (n, n), "#1d57bf" if mask else (0,0,0,0))
    d = ImageDraw.Draw(im)
    def coords(points): return tuple(round(v*n) for v in points)
    if not mask:
        d.rounded_rectangle(coords((.035,.035,.965,.965)), radius=round(n*.21), fill="#1d57bf")
    # A speech bubble and waveform, all important content inside maskable safe zone.
    d.rounded_rectangle(coords((.22,.24,.78,.70)), radius=round(n*.115), fill="#ffffff")
    d.polygon([coords((.32,.65)), coords((.32,.79)), coords((.47,.66))], fill="#ffffff")
    for x, height in zip([.33,.415,.5,.585,.67],[.09,.17,.24,.15,.09]):
        w=.045
        d.rounded_rectangle(coords((x-w/2,.47-height/2,x+w/2,.47+height/2)), radius=round(n*w/2), fill="#1d57bf")
    im.resize((size,size), Image.Resampling.LANCZOS).save(out/filename)
