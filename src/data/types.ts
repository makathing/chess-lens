/** Shapes from the Chess.com Published-Data API (only the fields we use). */
export interface RawSide {
  username: string;
  rating: number;
  result: string;
  "@id"?: string;
}
export interface RawGame {
  url: string;
  pgn?: string;
  fen?: string;
  time_control: string;
  time_class: "daily" | "rapid" | "blitz" | "bullet" | string;
  rules: string;
  rated?: boolean;
  end_time: number;
  eco?: string;
  initial_setup?: string;
  accuracies?: { white: number; black: number };
  white: RawSide;
  black: RawSide;
}
export interface RawProfile {
  username: string;
  name?: string;
  avatar?: string;
  country?: string;
  joined?: number;
  title?: string;
  url?: string;
}
export interface RatingStat {
  last?: { rating: number; date: number };
  best?: { rating: number; date: number; game?: string };
  record?: { win: number; loss: number; draw: number };
}
export type RawStats = Partial<Record<"chess_blitz" | "chess_rapid" | "chess_bullet" | "chess_daily", RatingStat>>;

export type Color = "w" | "b";
export type Outcome = "W" | "D" | "L";
export type TimeClass = "bullet" | "blitz" | "rapid" | "daily";
/** A time class, or "all" for every standard game. */
export type TcFilter = TimeClass | "all";

/** One game from the player's point of view. */
export interface Game {
  id: string;
  url: string;
  end: number; // unix seconds
  tc: TimeClass;
  base: number; // starting clock, seconds (0 for daily)
  inc: number;
  rated: boolean;
  standard: boolean; // normal chess from the normal start position
  color: Color;
  myRating: number; // rating after the game, as Chess.com reports it
  oppRating: number;
  oppName: string;
  outcome: Outcome;
  /** How it ended: for a win the opponent's result code (resigned, checkmated…), otherwise ours. */
  how: string;
  opening: string; // from the ECO URL, e.g. "Vienna Game"
  pgn: string;
  fen: string; // final position
  accuracy?: number;
}

/** What a replay of the moves tells us. Squares are folded to the player's side (their back rank is rank 1). */
export interface GameFacts {
  plies: number;
  sans: string[];
  clocks: number[]; // seconds left after each ply, [] if the PGN has none
  myDest: number[]; // square index (0 = a8 … 63 = h1, player-relative) of each of the player's moves
  lostAt: number[]; // where the player's pieces were captured
  pieceMoves: Record<PieceType, number>;
  pieceLost: Record<Exclude<PieceType, "k">, number>;
  castle: "K" | "Q" | null;
  castleMove: number | null;
  promotions: number;
  /** Material balance in pawns from the player's side, after each of the player's full moves (index = move number). */
  material: number[];
  matedAt: number | null; // player's king square when they were checkmated
  mateGivenAt: number | null; // opponent's king square when the player mated them
  minClockShare: number | null; // lowest clock the player reached, as a share of the starting time
}
export type PieceType = "p" | "n" | "b" | "r" | "q" | "k";

export type GameX = Game & { f: GameFacts };

export interface LoadProgress {
  monthsDone: number;
  monthsTotal: number;
  month: string; // "2022-11"
  games: number;
  recentFens: string[];
  monthCounts: { month: string; n: number | null }[];
  /** Profile picture URL, known as soon as the profile loads. */
  avatar?: string;
}
