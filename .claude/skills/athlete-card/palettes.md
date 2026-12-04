# Palette library

Every card is one series: same comic print, same layout, same slab. The
palette is what makes a card belong to its athlete. Every palette is
colorful, clean and badass: saturated accents on a deep ground, crisp
edges, no muddy, pastel or washed-out mixes, the energy of a premium
trading card rather than a corporate chart.

Every palette also takes `ink` `#07080D` and `paper` `#F4F1EA`.

## What each role paints (Dakotah's card as the reference)

The name plate is the largest flat color on the front, so `highlight` is
what people remember a card by. Spread highlights across the library, and
don't let them all drift to yellow.

| Role        | Dakotah   | Where it shows                                                                                                                                                |
| ----------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `base`      | `#0B1026` | the card back's ground, the comic background's ground and its dark center, the art's night sky                                                                |
| `accentA`   | `#00E5FF` | the front's number tag (outline and number), the specialty line, the back's series line, stat borders and labels, the halftone dots, rim light on the athlete |
| `accentB`   | `#FF2BD6` | the quote box's offset shadow, the portrait frame's fill, the halftone sweep and speed lines in the art                                                       |
| `highlight` | `#F5FF3B` | the name plate, the quote box, the portrait frame's outline, the back's rule and section titles, the label's grade-slot title                                 |
| `ink`       | `#07080D` | outlines and text on the plate, quote box and label                                                                                                           |
| `paper`     | `#F4F1EA` | the slab label's ground                                                                                                                                       |
| (derived)   | `#2F1440` | the back's diagonal rays: `base` mixed 14.8% toward `accentB`                                                                                                 |
| (derived)   | `#080A12` | the stat cells and the front's number tag: `base` mixed 80% toward `ink`                                                                                      |
| (derived)   | `#908099` | the back's footer line: `base` lifted halfway to white, then mixed 9% toward `accentB`                                                                        |

The code derives these three in `app/components/athlete-card/inks.ts`; a
palette only states its six roles.

## Contrast (all four must reach 4.5:1)

- `ink` on `highlight`: the name and the quote
- white on `base`: names and stat values on the back
- `accentA` on `base`: stat labels and the series line
- `accentA` on `ink`: the specialty line inside the name plate

```python
def lum(hex_):
    c = [int(hex_[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    c = [x / 12.92 if x <= 0.03928 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]

def ratio(a, b):
    hi, lo = sorted((lum(a), lum(b)), reverse=True)
    return (hi + 0.05) / (lo + 0.05)

INK = '#07080D'
base, accent_a, highlight = '#1E0B2E', '#FF6B1A', '#FFD84D'
for name, pair in {
    'ink/highlight': (INK, highlight),
    'white/base': ('#FFFFFF', base),
    'accentA/base': (accent_a, base),
    'accentA/ink': (accent_a, INK),
}.items():
    print(name, round(ratio(*pair), 1))
```

## The library

Every row passes all four checks.

| Name              | base    | accentA | accentB | highlight | Feel                                  |
| ----------------- | ------- | ------- | ------- | --------- | ------------------------------------- |
| Neon Print        | #0B1026 | #00E5FF | #FF2BD6 | #F5FF3B   | Classic CMYK comic (Dakotah)          |
| Sunset Riot       | #1E0B2E | #FF6B1A | #FF3D7F | #FFD84D   | Warm heat, orange and hot pink        |
| Lime Voltage      | #111411 | #C6FF00 | #2D6BFF | #F2F2F2   | Electric, sneaker-drop energy         |
| Ice Burn          | #061A23 | #7FF6FF | #FF5A4E | #FFF4D6   | Cold steel with a coral flash         |
| Grape Soda        | #160B33 | #9B5CFF | #3DFFB8 | #FFB38A   | Candy-shop pop                        |
| Fire Engine       | #140A0A | #FF2E2E | #6AD5FF | #FFC400   | Bold, game-day red                    |
| Matcha Pop        | #0D1F17 | #A8E063 | #FF4FA3 | #FFF3D6   | Fresh, unexpected, fashion-forward    |
| Cobalt Clay       | #0A1440 | #5B8CFF | #FF7A45 | #F2D49B   | Retro trading-card warmth             |
| Gold Rush         | #0D0B05 | #FFC83D | #3D7BFF | #F5F7FF   | Championship gold on black            |
| Jade Strike       | #031712 | #00E39A | #FF3B5C | #FFD6E0   | Jade and red, pink plate              |
| Solar Flare       | #1A0A00 | #FFB000 | #00C2FF | #9DF3FF   | Amber heat, ice-blue plate            |
| Ultraviolet       | #0C0420 | #B18CFF | #FF8A00 | #E9FF70   | Violet and orange, acid plate         |
| Tangerine Circuit | #04181A | #FF8A1F | #00E0C6 | #F7F7F2   | 80s tangerine and teal, white plate   |
| Blood Orange      | #0E0B1A | #FF5F1F | #7A5CFF | #C9B8FF   | Orange on violet, lilac plate         |
| Bubblegum Steel   | #10141A | #FF6FCF | #00D1B2 | #B8FFF0   | Pink and teal on gunmetal, mint plate |
| Crown             | #0A0826 | #FFD23F | #E0245E | #F4F6FF   | Royal: gold and crimson on deep blue  |
| Acid Rain         | #0A0F14 | #D4FF3A | #FF3DA5 | #FF9BD2   | Acid lime, hot-pink plate             |
| Mint Riot         | #0B1220 | #5CFFC8 | #FF6A3D | #FFE0EC   | Mint and blaze orange                 |
| Electric Indigo   | #07051F | #6E9BFF | #FF4FD8 | #C8FF3D   | Indigo night, lime plate              |
| Arcade            | #0A0A0A | #00FF85 | #FFE600 | #FF6FAE   | Arcade green and yellow, pink plate   |
| Stag Gold         | #1C0812 | #FFB81C | #2EC4FF | #FFB8C6   | Maroon and gold, rose plate (Cam)     |

To make a new palette from team or school colors: push the team's main
color until it's saturated enough to pass `accentA` on `base`. Make `base`
the same hue or the opposite one, darkened to about 8% lightness. Pick
`accentB` on the other side of the color wheel (one warm, one cool), and a
light `highlight` that isn't yellow if the library already leans yellow.
Run the four checks, then add it to this table.
