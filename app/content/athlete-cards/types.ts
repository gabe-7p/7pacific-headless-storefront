/**
 * The typed shape behind every athlete trading card (see `index.ts`). The card
 * is sport-agnostic: every signed creator gets one, and only HYROX-sponsored
 * athletes carry the optional `race` block.
 */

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
  /** Combine-style numbers on the card back — two to four of them. */
  stats:
    | [CardStat, CardStat]
    | [CardStat, CardStat, CardStat]
    | [CardStat, CardStat, CardStat, CardStat];
  /** Short chips on the card back: "Focus: Speed + Explosion". */
  facts: Array<string>;
  /** HYROX-sponsored athletes only; rendered only when present. */
  race?: { division: string; event: string; finishTime?: string; targetTime?: string };
  art: AthleteCardArt;
  /** The head-and-shoulders photo on the card back. */
  portrait?: CardAsset;
  /**
   * A still of the card front, shown while the 3D scene loads and wherever
   * WebGL is unavailable. Decorative: the stage's label and description name
   * the card. Optional so a new card works before it's exported.
   */
  still?: CardAsset;
};
