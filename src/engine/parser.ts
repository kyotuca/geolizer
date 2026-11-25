import type { EnrichedRound, ParseResult, RawRound } from "../types/geoguessr";
import { bearingDeg, bearingToSector, decodeMoveMode, haversineKm, countryToContinent } from "./geo";
import { detectMonoCountryMaps, assignSessions } from "./sessions";

const isFiniteNumber = (v: unknown): v is number =>
  typeof v === "number" && Number.isFinite(v);

const isNullableString = (v: unknown): v is string | null =>
  v === null || typeof v === "string";

/** Type guard a runtime: garantisce che un oggetto `unknown` rispetti RawRound */
export function isRawRound(value: unknown): value is RawRound {
  if (typeof value !== "object" || value === null) return false;
  const r = value as Record<string, unknown>;

  return (
    isFiniteNumber(r.guessLat) &&
    isFiniteNumber(r.guessLng) &&
    isFiniteNumber(r.roundLat) &&
    isFiniteNumber(r.roundLng) &&
    isFiniteNumber(r.roundScore) &&
    isFiniteNumber(r.movementRestrictions) &&
    isNullableString(r.guessCountryCode) &&
    isNullableString(r.roundCountryCode) &&
    typeof r.gameId === "string" &&
    typeof r.finishedAt === "string" &&
    typeof r.gameType === "string" &&
    typeof r.mapSlug === "string" &&
    (r.mapName === undefined || isNullableString(r.mapName))
  );
}


export function parseGuessesJson(jsonText: string): ParseResult {
  const parsed: unknown = JSON.parse(jsonText);

  if (!Array.isArray(parsed)) {
    throw new Error("JSON file must contain an array of rounds");
  }

  const validRaw: RawRound[] = [];
  let skippedCount = 0;

  for (const item of parsed) {
    if (isRawRound(item)) {
      validRaw.push(item);
    } else {
      skippedCount++;
    }
  }

  const monoCountryMaps = detectMonoCountryMaps(validRaw);

  const rounds: EnrichedRound[] = assignSessions(validRaw
    .map((r) => {
      const roundCC = r.roundCountryCode?.toLowerCase() ?? null;
      const guessCC = r.guessCountryCode?.toLowerCase() ?? null;
      const isTimeout = r.guessLat === 0 && r.guessLng === 0 && r.roundScore === 0;
      const timestampMs = Date.parse(r.finishedAt);
      const trimmed = r.mapName?.trim();

      const dist = isTimeout
        ? 0
        : haversineKm(r.roundLat, r.roundLng, r.guessLat, r.guessLng);
      const bearing = isTimeout
        ? 0
        : bearingDeg(r.roundLat, r.roundLng, r.guessLat, r.guessLng);

      return {
        ...r,
        roundCountryCode: roundCC,
        guessCountryCode: guessCC,
        timestampMs: Number.isNaN(timestampMs) ? 0 : timestampMs,
        dateIso: r.finishedAt.slice(0, 10),
        moveMode: decodeMoveMode(r.movementRestrictions),
        distanceKm: dist,
        errorBearingDeg: bearing,
        errorSector: bearingToSector(bearing),
        isCorrectCountry: roundCC !== null && roundCC === guessCC,
        isFiveK: r.roundScore === 5000,
        isTimeout,
        isMonoCountryMap: monoCountryMaps.has(r.mapSlug),
        mapName: trimmed ? trimmed : r.mapSlug,
        continent: countryToContinent(roundCC),
      };
    })
    .sort((a, b) => a.timestampMs - b.timestampMs));

  return { rounds, skippedCount, monoCountryMaps };
}
