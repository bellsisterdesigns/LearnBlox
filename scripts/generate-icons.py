#!/usr/bin/env python3
"""Generate LearnBlox home-screen icons: tilted 3D metallic LB frame on charcoal."""

from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
MASTER = 1024
TILT = -18


def lerp(a: tuple[int, int, int], b: tuple[int, int, int], t: float) -> tuple[int, int, int]:
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))  # type: ignore[return-value]


def rounded_mask(size: int, inset: int, radius: int) -> Image.Image:
    mask = Image.new("L", (size, size), 0)
    draw = ImageDraw.Draw(mask)
    draw.rounded_rectangle((inset, inset, size - inset - 1, size - inset - 1), radius=radius, fill=255)
    return mask


def paint_vertical_gradient(size: int, top: tuple[int, int, int], bottom: tuple[int, int, int]) -> Image.Image:
    img = Image.new("RGB", (size, size), top)
    px = img.load()
    for y in range(size):
        color = lerp(top, bottom, y / max(1, size - 1))
        for x in range(size):
            px[x, y] = color
    return img


def draw_block_letter_l(draw: ImageDraw.ImageDraw, x: int, y: int, w: int, h: int, fill: tuple[int, int, int, int]) -> None:
    stem = int(w * 0.34)
    foot = int(h * 0.22)
    draw.rectangle((x, y, x + stem, y + h), fill=fill)
    draw.rectangle((x, y + h - foot, x + w, y + h), fill=fill)


def draw_block_letter_b(draw: ImageDraw.ImageDraw, x: int, y: int, w: int, h: int, fill: tuple[int, int, int, int], hole: tuple[int, int, int, int]) -> None:
    stem = int(w * 0.30)
    bar = int(h * 0.20)
    draw.rectangle((x, y, x + w, y + h), fill=fill)
    draw.rectangle((x + stem, y + bar, x + w - int(w * 0.12), y + h // 2 - int(bar * 0.28)), fill=hole)
    draw.rectangle((x + stem, y + h // 2 + int(bar * 0.28), x + w - int(w * 0.12), y + h - bar), fill=hole)


def make_master() -> Image.Image:
    size = MASTER
    bg = paint_vertical_gradient(size, (8, 14, 28), (16, 32, 58)).convert("RGBA")

    # Soft electric-blue bloom behind the tilted frame.
    glow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse((170, 150, 860, 860), fill=(0, 162, 255, 70))
    glow = glow.filter(ImageFilter.GaussianBlur(48))
    bg = Image.alpha_composite(bg, glow)

    frame_inset = 214
    frame_radius = 78
    hole_inset = 368
    hole_radius = 42

    def rotated_round_rect(inset: int, radius: int, fill: tuple[int, int, int, int]) -> Image.Image:
        layer = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        ImageDraw.Draw(layer).rounded_rectangle(
            (inset, inset, size - inset - 1, size - inset - 1),
            radius=radius,
            fill=fill,
        )
        return layer.rotate(TILT, resample=Image.Resampling.BICUBIC, expand=False)

    # 3D extrusion: stacked darker plates shifted down-right.
    extrusion = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    depth = 46
    for i in range(depth, 0, -1):
        shade = lerp((10, 70, 140), (0, 188, 255), 1 - i / depth)
        plate = rotated_round_rect(frame_inset, frame_radius, (*shade, 255))
        shifted = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        shifted.paste(plate, (i, i + 2), plate)
        extrusion = Image.alpha_composite(extrusion, shifted)
    bg = Image.alpha_composite(bg, extrusion)

    # Metallic front plate.
    metal = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    metal_rgb = paint_vertical_gradient(size, (248, 252, 255), (176, 196, 214)).convert("RGBA")
    metal_mask = rounded_mask(size, frame_inset, frame_radius).rotate(TILT, resample=Image.Resampling.BICUBIC, expand=False)
    metal.paste(metal_rgb, (0, 0), metal_mask)

    # Inner cutout through the plate.
    hole = rounded_mask(size, hole_inset, hole_radius).rotate(TILT, resample=Image.Resampling.BICUBIC, expand=False)
    metal_mask_cut = ImageChops_subtract(metal_mask, hole)
    metal = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    metal.paste(metal_rgb, (0, 0), metal_mask_cut)

    # Crisp bevel: light top edge + electric rim.
    rim = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    rd = ImageDraw.Draw(rim)
    rd.rounded_rectangle(
        (frame_inset, frame_inset, size - frame_inset - 1, size - frame_inset - 1),
        radius=frame_radius,
        outline=(255, 255, 255, 230),
        width=10,
    )
    rd.rounded_rectangle(
        (frame_inset + 10, frame_inset + 10, size - frame_inset - 11, size - frame_inset - 11),
        radius=frame_radius - 8,
        outline=(0, 196, 255, 180),
        width=8,
    )
    rim = rim.rotate(TILT, resample=Image.Resampling.BICUBIC, expand=False)
    metal = Image.alpha_composite(metal, rim)
    bg = Image.alpha_composite(bg, metal)

    # Dark well inside the frame so LB pops.
    well = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    well_rgb = paint_vertical_gradient(size, (12, 22, 40), (8, 16, 30)).convert("RGBA")
    well.paste(well_rgb, (0, 0), hole)
    bg = Image.alpha_composite(bg, well)

    # Bold blocky LB, kept upright for home-screen readability.
    letters = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    ld = ImageDraw.Draw(letters)
    lx, ly, lw, lh = 300, 378, 168, 268
    bx, by, bw, bh = 492, 378, 196, 268
    shadow = (0, 90, 160, 255)
    face = (236, 246, 255, 255)
    accent = (0, 196, 255, 255)
    draw_block_letter_l(ld, lx + 8, ly + 10, lw, lh, shadow)
    draw_block_letter_b(ld, bx + 8, by + 10, bw, bh, shadow, (0, 0, 0, 0))
    draw_block_letter_l(ld, lx, ly, lw, lh, face)
    draw_block_letter_b(ld, bx, by, bw, bh, face, (10, 18, 34, 255))
    # Electric edge ticks on the letters.
    ld.rectangle((lx, ly, lx + int(lw * 0.34), ly + 10), fill=accent)
    ld.rectangle((bx, by, bx + bw, by + 10), fill=accent)
    bg = Image.alpha_composite(bg, letters)

    return bg


def ImageChops_subtract(a: Image.Image, b: Image.Image) -> Image.Image:
    from PIL import ImageChops

    return ImageChops.subtract(a, b)


def export_icon(master: Image.Image, size: int, path: Path) -> None:
    icon = master.resize((size, size), Image.Resampling.LANCZOS).convert("RGBA")
    icon.save(path, format="PNG")


def export_maskable(master: Image.Image, size: int, path: Path) -> None:
    canvas = paint_vertical_gradient(size, (8, 14, 28), (16, 32, 58)).convert("RGBA")
    inner = int(size * 0.72)
    emblem = master.resize((inner, inner), Image.Resampling.LANCZOS)
    offset = (size - inner) // 2
    canvas.paste(emblem, (offset, offset), emblem)
    canvas.save(path, format="PNG")


def write_favicon_svg() -> None:
    svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#08101c"/>
      <stop offset="1" stop-color="#10203a"/>
    </linearGradient>
    <linearGradient id="metal" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#f8fcff"/>
      <stop offset="1" stop-color="#b0c4d6"/>
    </linearGradient>
  </defs>
  <rect width="64" height="64" rx="14" fill="url(#bg)"/>
  <g transform="rotate(-18 32 32)">
    <rect x="13" y="15" width="38" height="38" rx="7" fill="#0077c8"/>
    <rect x="12" y="12" width="38" height="38" rx="7" fill="url(#metal)" stroke="#00c4ff" stroke-width="1.6"/>
    <rect x="22" y="22" width="18" height="18" rx="3.5" fill="#0b1526"/>
  </g>
  <g fill="#eef6ff">
    <rect x="18.5" y="24" width="5.2" height="16"/>
    <rect x="18.5" y="35.2" width="11.2" height="4.8"/>
    <rect x="32.2" y="24" width="13.4" height="16"/>
    <rect x="36.4" y="27.2" width="6.6" height="3.4" fill="#0b1526"/>
    <rect x="36.4" y="33.4" width="6.6" height="3.4" fill="#0b1526"/>
  </g>
</svg>
"""
    (PUBLIC / "favicon.svg").write_text(svg, encoding="utf-8")


def main() -> None:
    PUBLIC.mkdir(parents=True, exist_ok=True)
    master = make_master()
    export_icon(master, 512, PUBLIC / "icon-512.png")
    export_icon(master, 192, PUBLIC / "icon-192.png")
    export_icon(master, 180, PUBLIC / "apple-touch-icon.png")
    export_icon(master, 64, PUBLIC / "favicon.png")
    export_maskable(master, 192, PUBLIC / "icon-192-maskable.png")
    export_maskable(master, 512, PUBLIC / "icon-512-maskable.png")
    write_favicon_svg()
    print("Wrote LearnBlox tilted-frame icons")


if __name__ == "__main__":
    main()
