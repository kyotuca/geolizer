export type KnownGameType =
  | "Classic"
  | "RankedDuel"
  | "UnrankedDuel"
  | "DailyChallenge"
  | "Challenge"
  | "Worldex";

export type GameType = KnownGameType | (string & {});

// Works as a bitmask: 0 = Move, 1 = ForbidMoving, 2 = ForbidZooming, 4 = ForbidRotating
export const MovementFlag = {
  None: 0,
  ForbidMoving: 1,
  ForbidZooming: 2,
  ForbidRotating: 4,
} as const;

export type MoveMode = "Move" | "NoMove" | "NMPZ" | "Other";

export type CompassSector = "N" | "NE" | "E" | "SE" | "S" | "SO" | "O" | "NO";

export interface RawRound {
  guessLat: number;
  guessLng: number;
  roundLat: number;
  roundLng: number;
  guessCountryCode: string | null;
  roundCountryCode: string | null;
  roundScore: number;
  gameId: string;
  finishedAt: string;
  gameType: GameType;
  mapSlug: string;
  movementRestrictions: number;
}

export interface EnrichedRound extends RawRound {
  timestampMs: number;
  dateIso: string;
  moveMode: MoveMode;
  distanceKm: number;
  errorBearingDeg: number;
  errorSector: CompassSector;
  isCorrectCountry: boolean;
  isFiveK: boolean;
  isTimeout: boolean;
  isMonoCountryMap: boolean;
}

export interface ParseResult {
  rounds: EnrichedRound[];
  skippedCount: number;
  monoCountryMaps: ReadonlySet<string>;
}
