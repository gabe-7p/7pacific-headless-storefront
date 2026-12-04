/**
 * The typed shape behind every athlete trading card (see `index.ts`). The card
 * is sport-agnostic: every signed creator gets one, and only HYROX-sponsored
 * athletes carry the optional `race` block.
 */

/** One label/value readout: the slab's highlight slot, a card-back stat. */
type CardStat = { label: string; value: string };

/** A raster the card renders, with its intrinsic pixel size. */
type CardAsset = { src: string; width: number; height: number };

/**
 * How the card front is drawn.
 * - `placeholder`: a generated stand-in until art exists (no assets needed).
 * - `procedural`: a plain photo cutout the scene gives the comic treatment.
 * - `designed`: the designer's finished layers, used as-is.
 */
type AthleteCardArt =
  | { mode: 'placeholder' }
  | { mode: 'procedural'; cutout: CardAsset }
  | {
      mode: 'designed';
      layers: { background: CardAsset; athlete: CardAsset; fx?: CardAsset; type?: CardAsset };
      foilMask?: CardAsset;
    };

export type AthleteCardContent = {
  /** Printed name, e.g. "Dakotah Riemer". */
  displayName: string;
  /** The Instagram username printed on the card, without the `@`. */
  handle: string;
  /** Roster number, zero-padded: "007". */
  cardNumber: string;
  /** e.g. "Athlete Creator". */
  role: string;
  /** e.g. "Explosive Power · Plyometrics". */
  specialty: string;
  /** e.g. "2x All-Conference". */
  credential: string;
  bio: string;
  quote: string;
  /** The one number in the slab label's grade slot: VERT 38", BENCH 315, a HYROX time. */
  highlight: CardStat;
  /** Combine-style numbers on the card back — two to four of them. */
  stats:
    | [CardStat, CardStat]
    | [CardStat, CardStat, CardStat]
    | [CardStat, CardStat, CardStat, CardStat];
  /** Short chips on the card back: focus, signature move. */
  facts: Array<string>;
  /** HYROX-sponsored athletes only; rendered only when present. */
  race?: { division: string; event: string; finishTime?: string; targetTime?: string };
  art: AthleteCardArt;
  /**
   * A still of the card, shown while the 3D scene loads and wherever WebGL is
   * unavailable. Optional so a new card works before its still is exported.
   */
  still?: CardAsset & { alt: string };
};
