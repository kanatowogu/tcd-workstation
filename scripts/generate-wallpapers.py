"""Generate unified 1990s CRT-native Bayer-dithered wallpapers for TCD-OS (S2, S3-A, S4-A).

Outputs 512x285 (exact 1:2 of 1024x570 virtual CRT workspace) PNGs in public/assets/wallpapers/.
"""

import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

W, H = 512, 285
OUT_DIR = Path(__file__).resolve().parent.parent / "public" / "assets" / "wallpapers"

# 4x4 Bayer threshold matrix normalized to [-0.5, 0.5]
BAYER4 = [
    [(v / 16.0) - 0.5 for v in row]
    for row in [
        [0, 8, 2, 10],
        [12, 4, 14, 6],
        [3, 11, 1, 9],
        [15, 7, 13, 5],
    ]
]


def hex_rgb(code: str) -> tuple[int, int, int]:
    code = code.lstrip("#")
    return int(code[0:2], 16), int(code[2:4], 16), int(code[4:6], 16)


def bayer_dither_palette(img: Image.Image, palette_hex: list[str], spread: float = 34.0) -> Image.Image:
    """Apply ordered 4x4 Bayer dithering to a fixed 1990s CRT palette."""
    palette = [hex_rgb(c) for c in palette_hex]
    rgb = img.convert("RGB")
    src = rgb.load()
    out = Image.new("RGB", rgb.size)
    dst = out.load()
    w, h = rgb.size

    for y in range(h):
        brow = BAYER4[y & 3]
        # Subtle CRT scanline attenuation on odd rows
        scan = -4 if (y & 1) else 2
        for x in range(w):
            r, g, b = src[x, y]
            d = brow[x & 3] * spread + scan
            rr = max(0, min(255, int(r + d)))
            gg = max(0, min(255, int(g + d)))
            bb = max(0, min(255, int(b + d)))

            best_c = palette[0]
            best_dist = 1_000_000_000
            for pr, pg, pb in palette:
                dr = rr - pr
                dg = gg - pg
                db = bb - pb
                dist = dr * dr * 2 + dg * dg * 3 + db * db
                if dist < best_dist:
                    best_dist = dist
                    best_c = (pr, pg, pb)
            dst[x, y] = best_c
    return out


def make_radial_vignette(base_rgb: tuple[int, int, int], center_rgb: tuple[int, int, int], cx: float, cy: float) -> Image.Image:
    img = Image.new("RGB", (W, H))
    px = img.load()
    for y in range(H):
        dy = (y - cy) / (H * 0.72)
        for x in range(W):
            dx = (x - cx) / (W * 0.62)
            t = min(1.0, math.sqrt(dx * dx + dy * dy))
            # Smoothstep falloff
            s = t * t * (3 - 2 * t)
            r = int(center_rgb[0] * (1 - s) + base_rgb[0] * s)
            g = int(center_rgb[1] * (1 - s) + base_rgb[1] * s)
            b = int(center_rgb[2] * (1 - s) + base_rgb[2] * s)
            px[x, y] = (r, g, b)
    return img


def draw_pixel_text(draw: ImageDraw.ImageDraw, x: int, y: int, text: str, color: tuple[int, int, int], scale: int = 1):
    """Draw crisp 3x5 bitmap glyphs for authentic 1990s architectural/terminal stamps."""
    FONT = {
        "0": ["111", "101", "101", "101", "111"],
        "1": ["010", "110", "010", "010", "111"],
        "2": ["111", "001", "111", "100", "111"],
        "3": ["111", "001", "111", "001", "111"],
        "4": ["101", "101", "111", "001", "001"],
        "5": ["111", "100", "111", "001", "111"],
        "6": ["111", "100", "111", "101", "111"],
        "7": ["111", "001", "001", "010", "010"],
        "8": ["111", "101", "111", "101", "111"],
        "9": ["111", "101", "111", "001", "111"],
        "A": ["010", "101", "111", "101", "101"],
        "B": ["110", "101", "110", "101", "110"],
        "C": ["111", "100", "100", "100", "111"],
        "D": ["110", "101", "101", "101", "110"],
        "E": ["111", "100", "110", "100", "111"],
        "F": ["111", "100", "110", "100", "100"],
        "G": ["111", "100", "101", "101", "111"],
        "H": ["101", "101", "111", "101", "101"],
        "I": ["111", "010", "010", "010", "111"],
        "J": ["001", "001", "001", "101", "111"],
        "K": ["101", "101", "110", "101", "101"],
        "L": ["100", "100", "100", "100", "111"],
        "M": ["101", "111", "111", "101", "101"],
        "N": ["111", "101", "101", "101", "101"],
        "O": ["111", "101", "101", "101", "111"],
        "P": ["111", "101", "111", "100", "100"],
        "Q": ["111", "101", "101", "111", "001"],
        "R": ["110", "101", "110", "101", "101"],
        "S": ["111", "100", "111", "001", "111"],
        "T": ["111", "010", "010", "010", "010"],
        "U": ["101", "101", "101", "101", "111"],
        "V": ["101", "101", "101", "101", "010"],
        "W": ["101", "101", "111", "111", "101"],
        "X": ["101", "101", "010", "101", "101"],
        "Y": ["101", "101", "010", "010", "010"],
        "Z": ["111", "001", "010", "100", "111"],
        "-": ["000", "000", "111", "000", "000"],
        ":": ["000", "010", "000", "010", "000"],
        ".": ["000", "000", "000", "000", "010"],
        "/": ["001", "001", "010", "100", "100"],
        " ": ["000", "000", "000", "000", "000"],
    }
    cx = x
    for ch in text.upper():
        glyph = FONT.get(ch, FONT[" "])
        for gy, row in enumerate(glyph):
            for gx, bit in enumerate(row):
                if bit == "1":
                    draw.rectangle(
                        [cx + gx * scale, y + gy * scale, cx + (gx + 1) * scale - 1, y + (gy + 1) * scale - 1],
                        fill=color,
                    )
        cx += 4 * scale


def build_s2_wallpaper() -> Image.Image:
    """S2: Subtle municipal archive fracture & underground conduit #79 beneath calm 1990s bureaucracy."""
    img = make_radial_vignette((10, 22, 27), (31, 66, 75), W * 0.64, H * 0.42)
    draw = ImageDraw.Draw(img, "RGBA")

    # Fine municipal blueprint coordinate grid (subtly warping near the lower-right fracture)
    for gx in range(12, W, 24):
        pts = []
        for gy in range(0, H + 12, 12):
            dist_fract = math.hypot((gx - 352) * 0.8, (gy - 196) * 1.1)
            warp = math.sin(gy * 0.045 + gx * 0.02) * max(0.0, 1.0 - dist_fract / 135.0) * 6.5
            pts.append((gx + warp, gy))
        draw.line(pts, fill=(92, 152, 164, 34), width=1)

    for gy in range(12, H, 24):
        pts = []
        for gx in range(0, W + 12, 12):
            dist_fract = math.hypot((gx - 352) * 0.8, (gy - 196) * 1.1)
            warp = math.cos(gx * 0.04 + gy * 0.02) * max(0.0, 1.0 - dist_fract / 135.0) * 5.0
            pts.append((gx, gy + warp))
        draw.line(pts, fill=(92, 152, 164, 34), width=1)

    # Dark subterranean water/ink seepage creeping from bottom-right & beneath B-301
    seep_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(seep_layer)
    sd.polygon(
        [(235, H), (268, 224), (314, 198), (344, 174), (386, 184), (422, 156), (470, 162), (W, 134), (W, H)],
        fill=(6, 12, 17, 175),
    )
    sd.ellipse([295, 166, 442, 268], fill=(18, 13, 16, 130))
    seep_layer = seep_layer.filter(ImageFilter.GaussianBlur(9))
    img = Image.alpha_composite(img.convert("RGBA"), seep_layer).convert("RGB")
    draw = ImageDraw.Draw(img, "RGBA")

    # Architectural floorplan of Sub-Level 2 (clean upper bureaucratic wing)
    # Outer blueprint frame (centered right-of-icons)
    bx0, by0, bx1, by1 = 152, 34, 474, 246
    draw.rectangle([bx0, by0, bx1, by1], outline=(126, 182, 190, 150), width=1)
    draw.rectangle([bx0 + 4, by0 + 4, bx1 - 4, by1 - 4], outline=(104, 158, 166, 95), width=1)

    # Sector B corridor & rooms
    # Corridor spine
    draw.rectangle([176, 62, 448, 146], outline=(154, 206, 212, 175), width=2)
    draw.rectangle([182, 68, 442, 140], outline=(108, 164, 172, 110), width=1)
    # Partition walls: B-300, B-301 (bricked/hatched), B-302 (Workstation)
    draw.line([(264, 62), (264, 146)], fill=(154, 206, 212, 170), width=2)
    draw.line([(354, 62), (354, 146)], fill=(154, 206, 212, 170), width=2)
    # Door arcs
    draw.arc([246, 126, 282, 162], 180, 270, fill=(140, 192, 198, 135), width=1)
    draw.arc([336, 126, 372, 162], 180, 270, fill=(140, 192, 198, 135), width=1)

    # B-301 bricked-over diagonal hatching
    for hx in range(268, 354, 8):
        draw.line([(hx, 68), (hx - 24, 140)], fill=(122, 102, 98, 95), width=1)

    # Workstation 302 desk schematic & pneumatic tube conduit ring
    draw.rectangle([386, 86, 424, 118], outline=(176, 220, 224, 185), width=1)
    draw.ellipse([416, 112, 434, 130], outline=(190, 226, 226, 190), width=1)
    draw.ellipse([420, 116, 430, 126], outline=(190, 226, 226, 140), width=1)

    # Lower subterranean drainage conduit #79 schematic
    draw.line([(176, 176), (448, 176)], fill=(116, 168, 176, 120), width=1)
    draw.line([(176, 212), (448, 212)], fill=(116, 168, 176, 120), width=1)
    # Conduit manhole rings
    for cx in (224, 310, 396):
        draw.ellipse([cx - 14, 180, cx + 14, 208], outline=(136, 186, 194, 145), width=1)
        draw.ellipse([cx - 9, 185, cx + 9, 203], outline=(112, 162, 170, 110), width=1)
        draw.line([(cx - 18, 194), (cx + 18, 194)], fill=(104, 152, 160, 90), width=1)
        draw.line([(cx, 176), (cx, 212)], fill=(104, 152, 160, 90), width=1)

    # Subtle structural fracture fissure cracking upward from Conduit 79 into B-301 / B-302
    crack_main = [
        (348, 246), (344, 224), (355, 206), (347, 188),
        (360, 168), (352, 150), (366, 134), (362, 118), (374, 102)
    ]
    draw.line(crack_main, fill=(14, 9, 12, 230), width=3)
    draw.line([(x + 1, y) for x, y in crack_main], fill=(138, 74, 66, 145), width=1)

    # Hairline secondary branches from the fissure
    branches = [
        [(355, 206), (376, 198), (394, 202), (412, 192)],
        [(347, 188), (326, 182), (308, 186)],
        [(360, 168), (386, 162), (404, 152)],
        [(352, 150), (332, 140), (318, 126)],
    ]
    for br in branches:
        draw.line(br, fill=(14, 10, 13, 195), width=2)
        draw.line([(x, y - 1) for x, y in br], fill=(128, 72, 66, 110), width=1)

    # Blueprint stamps & registration marks
    draw_pixel_text(draw, 162, 43, "SECTOR B / SUB-LEVEL 2", (152, 204, 208, 180), scale=1)
    draw_pixel_text(draw, 192, 76, "B-300", (134, 184, 190, 150), scale=1)
    draw_pixel_text(draw, 282, 76, "B-301 SEALED", (166, 134, 126, 165), scale=1)
    draw_pixel_text(draw, 366, 76, "302", (184, 224, 224, 200), scale=1)
    draw_pixel_text(draw, 164, 226, "DRAIN CONDUIT 79 / REV 2580", (126, 174, 180, 145), scale=1)

    # Darken left icon margin gently for crisp icon text readability
    left_mask = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    lmd = ImageDraw.Draw(left_mask)
    for x in range(138):
        alpha = int(105 * (1 - x / 138.0))
        lmd.line([(x, 0), (x, H)], fill=(7, 15, 19, alpha))
    img = Image.alpha_composite(img.convert("RGBA"), left_mask).convert("RGB")

    palette_s2 = [
        "#070e12", "#0c181e", "#12242c", "#19333d", "#224652",
        "#2e5c69", "#427784", "#659aa6", "#96c4cc", "#c2e0e2",
        "#1a1214", "#362022", "#5c3332", "#8a4d46",
    ]
    return bayer_dither_palette(img, palette_s2, spread=28.0)


def build_s3a_wallpaper() -> Image.Image:
    """S3-A: Clinical guilt, ink-stained institutional decay, dark cyan-slate & oxidized crimson/amber."""
    img = make_radial_vignette((11, 17, 22), (33, 47, 54), W * 0.62, H * 0.48)
    draw = ImageDraw.Draw(img, "RGBA")

    # Oxidized crimson & amber lateral aura behind the central ruined archival seal
    aura = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ad = ImageDraw.Draw(aura)
    ad.ellipse([214, 34, 448, 252], fill=(108, 34, 40, 120))
    ad.ellipse([256, 68, 412, 218], fill=(158, 92, 54, 72))
    ad.ellipse([180, 140, 340, 285], fill=(14, 24, 30, 150))
    aura = aura.filter(ImageFilter.GaussianBlur(18))
    img = Image.alpha_composite(img.convert("RGBA"), aura).convert("RGB")
    draw = ImageDraw.Draw(img, "RGBA")

    # Subtle vertical damp/ink rain streaks across the institutional background
    for i in range(42):
        sx = 136 + (i * 19) % 368
        sy0 = (i * 37) % 120
        sy1 = sy0 + 70 + (i * 23) % 150
        col = (14, 12, 16, 85) if i % 3 else (96, 36, 40, 58)
        draw.line([(sx, sy0), (sx, min(H, sy1))], fill=col, width=1 + (i % 2))

    cx, cy = 332, 142

    # Concentric clinical calibration & archival seal rings (cracked / corroded)
    for r, col, w in [
        (98, (108, 134, 142, 90), 1),
        (88, (146, 82, 74, 125), 2),
        (72, (186, 142, 98, 110), 1),
        (54, (132, 54, 58, 135), 2),
    ]:
        draw.ellipse([cx - r, cy - r, cx + r, cy + r], outline=col, width=w)

    # Radial clinical tick marks around outer seal
    for deg in range(0, 360, 10):
        rad = math.radians(deg)
        r0 = 88 if deg % 30 == 0 else 92
        r1 = 102
        draw.line(
            [(cx + math.cos(rad) * r0, cy + math.sin(rad) * r0), (cx + math.cos(rad) * r1, cy + math.sin(rad) * r1)],
            fill=(164, 134, 110, 115 if deg % 30 == 0 else 65),
            width=1,
        )

    # Fractured neoclassical bureau portico inside the seal (sinking into dark ink)
    draw.polygon([(cx - 42, cy - 16), (cx, cy - 42), (cx + 42, cy - 16)], outline=(188, 158, 126, 155), width=2)
    for px in (-32, -16, 0, 16, 32):
        # Columns broken/eroded at the base
        bottom_y = cy + 28 + (px % 7)
        draw.line([(cx + px, cy - 12), (cx + px, bottom_y)], fill=(166, 142, 120, 135), width=3)
    draw.line([(cx - 46, cy + 34), (cx + 46, cy + 34)], fill=(170, 134, 104, 145), width=2)

    # Heavy black-crimson ink blotch bleeding over the lower half of the seal
    ink = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    inkd = ImageDraw.Draw(ink)
    inkd.ellipse([cx - 56, cy - 22, cx + 56, cy + 28], fill=(16, 9, 13, 215))
    inkd.ellipse([cx - 38, cy + 12, cx + 44, cy + 64], fill=(22, 10, 14, 195))
    for dx, w_drip, h_drip in [(-36, 5, 95), (-18, 7, 122), (4, 6, 110), (24, 8, 132), (44, 4, 82)]:
        inkd.rectangle([cx + dx, cy + 16, cx + dx + w_drip, min(H, cy + 16 + h_drip)], fill=(15, 8, 11, 200))
    ink = ink.filter(ImageFilter.GaussianBlur(2.5))
    img = Image.alpha_composite(img.convert("RGBA"), ink).convert("RGB")
    draw = ImageDraw.Draw(img, "RGBA")

    # Understated, shadowed half-lidded ocular aperture emerging inside the ink-stained seal center
    lid_top = [
        (cx - 42, cy + 3), (cx - 26, cy - 8), (cx - 10, cy - 13),
        (cx, cy - 14), (cx + 10, cy - 13), (cx + 26, cy - 8), (cx + 42, cy + 3)
    ]
    lid_bot = [
        (cx - 42, cy + 3), (cx - 24, cy + 12), (cx - 10, cy + 15),
        (cx, cy + 16), (cx + 10, cy + 15), (cx + 24, cy + 12), (cx + 42, cy + 3)
    ]
    draw.polygon(lid_top + list(reversed(lid_bot)), fill=(26, 12, 17, 240))
    # Oxidized amber-crimson iris
    draw.ellipse([cx - 14, cy - 12, cx + 14, cy + 14], fill=(122, 46, 44, 228), outline=(196, 134, 92, 165))
    draw.ellipse([cx - 8, cy - 6, cx + 8, cy + 8], fill=(56, 18, 22, 240))
    # Narrow vertical pupil + faint cold catchlight
    draw.ellipse([cx - 3, cy - 8, cx + 3, cy + 10], fill=(9, 5, 8, 255))
    draw.rectangle([cx - 6, cy - 5, cx - 4, cy - 3], fill=(214, 198, 178, 190))
    # Heavy shadowed upper eyelid crease
    draw.line(lid_top, fill=(138, 62, 60, 185), width=2)
    draw.line([(x, y - 3) for x, y in lid_top[1:-1]], fill=(14, 8, 12, 210), width=2)
    draw.line(lid_bot, fill=(96, 44, 48, 140), width=1)

    # Redaction bars slashing cleanly across the archival plate
    draw.rectangle([196, 52, 286, 62], fill=(11, 9, 12, 230))
    draw.rectangle([374, 214, 468, 225], fill=(11, 9, 12, 230))
    draw_pixel_text(draw, 196, 38, "CASE 83-302A / AUDIT SUSPENDED", (176, 148, 120, 165), scale=1)
    draw_pixel_text(draw, 356, 232, "RECORD CONSISTENCY", (166, 94, 86, 155), scale=1)

    # Darken left icon column for crisp readability
    left_mask = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    lmd = ImageDraw.Draw(left_mask)
    for x in range(142):
        alpha = int(125 * (1 - x / 142.0))
        lmd.line([(x, 0), (x, H)], fill=(8, 12, 16, alpha))
    img = Image.alpha_composite(img.convert("RGBA"), left_mask).convert("RGB")

    palette_s3a = [
        "#090d11", "#101820", "#192630", "#263944", "#3b525c", "#5b737b",
        "#1c0c10", "#38141a", "#5c2028", "#873138", "#b34e49",
        "#7d563c", "#b38356", "#d4b28a", "#e4d5c0",
    ]
    return bayer_dither_palette(img, palette_s3a, spread=32.0)


def build_s4a_wallpaper() -> Image.Image:
    """S4-A: Bleak dark-red 1-bit / ink-bound terminal stillness for the 23:00 loop sentence."""
    img = make_radial_vignette((8, 2, 4), (44, 10, 16), W * 0.60, H * 0.48)
    draw = ImageDraw.Draw(img, "RGBA")

    # Stark monolithic 1-bit framing bars & ink bleed bands
    for y in range(0, H, 4):
        if (y // 4) % 9 == 0:
            draw.line([(136, y), (W - 22, y)], fill=(72, 16, 26, 70), width=1)

    # Outer sentence terminal border (right-centered away from desktop icons)
    x0, y0, x1, y1 = 158, 26, 476, 254
    draw.rectangle([x0, y0, x1, y1], outline=(146, 30, 46, 220), width=2)
    draw.rectangle([x0 + 5, y0 + 5, x1 - 5, y1 - 5], outline=(92, 18, 28, 180), width=1)

    # Heavy black-crimson ink-drip curtain from top bar
    for i in range(28):
        dx = x0 + 8 + i * 11
        drip_h = 10 + ((i * 37) % 34)
        draw.rectangle([dx, y0 + 6, dx + 6, y0 + 6 + drip_h], fill=(12, 3, 5, 225))

    # Central mechanical split-flip clock monolith frozen at 23:00
    mx0, my0, mx1, my1 = 212, 82, 422, 174
    draw.rectangle([mx0, my0, mx1, my1], fill=(14, 3, 6, 240), outline=(176, 40, 56, 230), width=2)
    # 4 flip-digit housing plates
    digit_boxes = [(224, 94, 264, 162), (270, 94, 310, 162), (324, 94, 364, 162), (370, 94, 410, 162)]
    for bx0, by0, bx1, by1 in digit_boxes:
        draw.rectangle([bx0, by0, bx1, by1], fill=(26, 6, 10, 245), outline=(124, 26, 40, 210), width=1)

    # Large stark 23:00 numerals
    draw_pixel_text(draw, 232, 104, "2", (204, 58, 70, 245), scale=8)
    draw_pixel_text(draw, 278, 104, "3", (204, 58, 70, 245), scale=8)
    # Colon dots
    draw.rectangle([314, 114, 320, 120], fill=(186, 48, 60, 240))
    draw.rectangle([314, 136, 320, 142], fill=(186, 48, 60, 240))
    draw_pixel_text(draw, 332, 104, "0", (204, 58, 70, 245), scale=8)
    draw_pixel_text(draw, 378, 104, "0", (204, 58, 70, 245), scale=8)

    # Split-flap mechanical horizontal seam cutting right through the digits
    draw.line([(mx0 + 2, 128), (mx1 - 2, 128)], fill=(8, 2, 4, 255), width=3)

    # Stark redaction bars above and below the clock (the sentence of ink)
    draw.rectangle([186, 54, 318, 66], fill=(136, 28, 42, 235))
    draw.rectangle([188, 56, 316, 64], fill=(8, 2, 4, 255))
    draw.rectangle([326, 54, 448, 66], fill=(136, 28, 42, 235))
    draw.rectangle([328, 56, 446, 64], fill=(8, 2, 4, 255))

    draw.rectangle([186, 192, 448, 206], fill=(166, 36, 50, 240))
    draw.rectangle([189, 195, 445, 203], fill=(8, 2, 4, 255))
    draw.rectangle([218, 214, 416, 224], fill=(124, 26, 38, 220))
    draw.rectangle([220, 216, 414, 222], fill=(8, 2, 4, 255))

    # Crisp terminal stamps
    draw_pixel_text(draw, 192, 40, "PENITENT 83-302A / SENTENCE OF INK", (196, 52, 66, 230), scale=1)
    draw_pixel_text(draw, 252, 234, "NIGHT 1096 / LOOP LOCKED", (196, 52, 66, 235), scale=1)

    # Strict 1-bit / 2-bit dark-crimson palette (4 tones only -> razor-sharp 1-bit dither)
    palette_s4a = [
        "#080204",
        "#21060b",
        "#5e111d",
        "#b52d3c",
    ]
    return bayer_dither_palette(img, palette_s4a, spread=48.0)


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    specs = [
        ("wallpaper_s2.png", build_s2_wallpaper),
        ("wallpaper_s3a.png", build_s3a_wallpaper),
        ("wallpaper_s4a.png", build_s4a_wallpaper),
    ]
    for filename, builder in specs:
        target = OUT_DIR / filename
        art = builder()
        art.save(target, format="PNG", optimize=True)
        print(f"Wrote {target} ({art.size[0]}x{art.size[1]})")


if __name__ == "__main__":
    main()
