import type { EnrichedRound, ParseResult, RawRound } from "../types/geoguessr";
import { bearingDeg, bearingToSector, decodeMoveMode, haversineKm } from "./geo";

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
    typeof r.mapSlug === "string"
  );
}

/** Rileva le mappe in cui >90% dei round cade nella stessa nazione (es. mappe training BR/JP) */
function detectMonoCountryMaps(rounds: readonly RawRound[]): Set<string> {
  const byMap = new Map<string, Map<string, number>>();

  for (const r of rounds) {
    if (!r.roundCountryCode) continue;
    let counts = byMap.get(r.mapSlug);
    if (!counts) {
      counts = new Map();
      byMap.set(r.mapSlug, counts);
    }
    const cc = r.roundCountryCode.toLowerCase();
    counts.set(cc, (counts.get(cc) ?? 0) + 1);
  }

  const monoMaps = new Set<string>();
  for (const [slug, counts] of byMap) {
    let total = 0;
    let max = 0;
    for (const n of counts.values()) {
      total += n;
      if (n > max) max = n;
    }
    if (total >= 10 && max / total >= 0.9) {
      monoMaps.add(slug);
    }
  }
  return monoMaps;
}

export function parseGuessesJson(jsonText: string): ParseResult {
  const parsed: unknown = JSON.parse(jsonText);

  if (!Array.isArray(parsed)) {
    throw new Error("Il file JSON deve contenere un array di round.");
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

  const rounds: EnrichedRound[] = validRaw
    .map((r): EnrichedRound => {
      const roundCC = r.roundCountryCode?.toLowerCase() ?? null;
      const guessCC = r.guessCountryCode?.toLowerCase() ?? null;
      const isTimeout = r.guessLat === 0 && r.guessLng === 0 && r.roundScore === 0;
      const timestampMs = Date.parse(r.finishedAt);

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
      };
    })
    .sort((a, b) => a.timestampMs - b.timestampMs);

  return { rounds, skippedCount, monoCountryMaps };
}
