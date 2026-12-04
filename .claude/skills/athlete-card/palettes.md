# Palette library

Every palette also takes `ink` (near-black, e.g. `#07080D`) and `paper`
(usually `#F4F1EA`). Check the contrast of every pick: `ink` on `highlight`
and white on `base` must both reach 4.5:1.

| Name                        | base    | accentA | accentB | highlight | Feel                          |
| --------------------------- | ------- | ------- | ------- | --------- | ----------------------------- |
| Neon Print (Dakotah, taken) | #0B1026 | #00E5FF | #FF2BD6 | #F5FF3B   | Classic CMYK comic            |
| Sunset Riot                 | #1E0B2E | #FF6B1A | #FF3D7F | #FFD84D   | Warm, golden-hour heat        |
| Lime Voltage                | #111411 | #C6FF00 | #2D6BFF | #F2F2F2   | Electric, sneaker-drop energy |
| Ice Burn                    | #061A23 | #7FF6FF | #FF5A4E | #FFF4D6   | Cold steel with a coral flash |
| Grape Soda                  | #160B33 | #9B5CFF | #3DFFB8 | #FFB38A   | Playful, candy-shop pop       |
| Fire Engine                 | #140A0A | #FF2E2E | #6AD5FF | #FFC400   | Bold, game-day red            |
| Matcha Pop                  | #0D1F17 | #A8E063 | #FF4FA3 | #FFF3D6   | Fresh, unexpected, fashion-y  |
| Cobalt Clay                 | #0A1440 | #2F5BFF | #FF7A45 | #F2D49B   | Retro trading-card warmth     |

Contrast check (WCAG relative luminance):

```python
def lum(hex_):
    c = [int(hex_[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    c = [x / 12.92 if x <= 0.03928 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]

def ratio(a, b):
    hi, lo = sorted((lum(a), lum(b)), reverse=True)
    return (hi + 0.05) / (lo + 0.05)

print(ratio('#07080D', '#FFD84D'), ratio('#FFFFFF', '#1E0B2E'))
```
