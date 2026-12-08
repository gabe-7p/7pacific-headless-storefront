/**
 * The typed shape behind every athlete trading card (see `index.ts`). The card
 * is sport-agnostic: every signed creator gets one, and only HYROX-sponsored
 * athletes carry the optional `race` block.
 */

import type { FilesImage } from '~/lib/shopifyFiles';

/** One label/value readout: the slab's highlight slot, a card-back stat. */
type CardStat = { label: string; value: string };

/** A raster the card renders, with its intrinsic pixel size. */
export type CardAsset = { src: string; width: number; height: number };

/**
 * Moves the athlete layer down the card by this share of its height (0.07 =
 * 7%), e.g. to clear the face from the series tag. Optional; 0 by default.
 */
type AthleteShift = { athleteShift?: number };

/**
 * How the card front is drawn. Either way the front is a stack of layers at
 * slightly different depths (background, athlete, FX, type), so the art has
 * parallax as the card turns. The type layer and the foil mask are generated
 * from this config unless the designer supplies them.
 * - `placeholder`: a generated stand-in until art exists (no assets needed).
 * - `procedural`: one photo cutout; the scene gives it the comic treatment
 *   (posterize, halftone, ink edges) over a generated comic background.
 * - `designed`: the designer's finished layers, used as-is.
 */
type AthleteCardArt =
  | { mode: 'placeholder' }
  | ({ mode: 'procedural'; cutout: CardAsset } & AthleteShift)
  | ({
      mode: 'designed';
      layers: { background: CardAsset; athlete: CardAsset; fx?: CardAsset; type?: CardAsset };
      foilMask?: CardAsset;
    } & AthleteShift);

/**
 * The card's print colors, one of the named palettes in `palettes.ts` (the
 * library and the rules for picking one: .claude/skills/athlete-card/palettes.md).
 * The textures derive the rest from these six; white stays white on every card.
 */
export type CardPalette = {
  /** The dark ground: the card back, the generated art's night. */
  base: string;
  /** Outlines, and text on `highlight` and `paper`. */
  ink: string;
  /** The main pop: the front's number tag, stat borders and labels, halftone dots. */
  accentA: string;
  /** The second pop: the quote's offset shadow, the portrait's ground, the back's rays. */
  accentB: string;
  /** The name plate and quote box, light enough for `ink` text. */
  highlight: string;
  /** The slab label's ground. */
  paper: string;
};

export type AthleteCardContent = {
  /** The name printed on the card and label, e.g. "Dakotah". */
  displayName: string;
  /** The Instagram username printed on the card, without the `@`. */
  handle: string;
  /** Number within the series, zero-padded: "001". */
  cardNumber: string;
  /** e.g. "Athlete Creator". */
  role: string;
  /** e.g. "Explosive Power · Plyometrics". */
  specialty: string;
  /** e.g. "2x All-Conference". */
  credential: string;
  /** The card back's scouting report. */
  bio: string;
  quote: string;
  /** The one number in the slab label's grade slot: VERT 38", BENCH 315, a HYROX time. */
  highlight: CardStat;
  /** The card back's title over `stats`; "Combine Numbers" when omitted. */
  statsTitle?: string;
  /** Combine-style numbers on the card back — two to four of them. */
  stats:
    | [CardStat, CardStat]
    | [CardStat, CardStat, CardStat]
    | [CardStat, CardStat, CardStat, CardStat];
  /** Short chips on the card back: "Focus: Speed + Explosion". */
  facts: Array<string>;
  /** HYROX-sponsored athletes only; rendered only when present. */
  race?: { division: string; event: string; finishTime?: string; targetTime?: string };
  palette: CardPalette;
  art: AthleteCardArt;
  /** The head-and-shoulders photo on the card back. */
  portrait?: CardAsset;
  /**
   * The front's AI-generated art flattened into one image (background,
   * athlete and FX, the 1440 × 2016 front composite): what a shared link to
   * the signing page previews. Omit only while the card has no generated
   * art; the signing's hero is shared instead.
   */
  shareArt?: FilesImage;
};
