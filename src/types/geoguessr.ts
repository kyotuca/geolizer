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

export type CompassSector = "N" | "NE" | "E" | "SE" | "S" | "SW" | "W" | "NW";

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
  mapName?: string | null;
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
  continent: Continent;
  sessionId: number;
  roundInSession: number;
  mapName: string
}

export interface ParseResult {
  rounds: EnrichedRound[];
  skippedCount: number;
  monoCountryMaps: ReadonlySet<string>;
}

export type Continent = "Europe" | "Asia" | "North America" | "South America" | "Africa" | "Oceania" | "Antarctica" | "Other";

export interface FilterState {
  dateFrom: string | null;
  dateTo: string | null;
  moveModes: ReadonlySet<MoveMode>;
  gameTypes: ReadonlySet<GameType>;
  mapSlug: string | null;
  excludeMonoCountryMaps: boolean;
}

export interface KpiMetrics {
  // rounds and games
  totalRounds: number;
  filteredRounds: number;
  filteredPctg: number;
  gamesCount: number;
  // scoring
  avgScore: number | null;
  medianScore: number | null;
  //nations
  countryAccuracyPctg: number | null;
  maxCountryStreak: number;
  validCountryCount: number;
  correctCountryCount: number;
  //distances
  medianDistanceKm: number | null;
  distanceP10Km: number | null;
  distanceP90Km: number | null;
  // 5k
  fiveKCount: number;
  nearFiveKCount: number;
  // blunders and consistency
  blunderCount: number;
  blunderRatePctg: number | null;
  scoreIqr: number | null;
}

export type TabId = "distributions" | "habits" | "countries" | "map"