import type { CompassSector, Continent, EnrichedRound } from "../types/geoguessr";
import { bearingToSector, SECTORS } from "./geo";
import { quantileSorted } from "./metrics";

export interface DirectionalBias {
    labels: readonly CompassSector[];
    counts: number[];
    totalUsed: number;
    dominantSector: CompassSector | null;
    dominantPctg: number | null;
    biasStrength: number | null;
    meanSector: CompassSector | null;
}

export interface ContinentStats {
    continent: Continent;
    count: number;
    avgScore: number;
    accuracyPctg: number | null;
    medianDistanceKm: number | null;
}

export interface BucketStat {
    label: string;
    count: number;
    avgScore: number | null;
    accuracyPctg: number | null;
}

interface BucketAcc {
    label: string;
    count: number;
    scoreSum: number;
    validCountries: number;
    correctCountries: number;
}

function maxIndex(a: readonly number[]): number {
    let m = a[0];
    let idx = 0;
    for (let i = 1; i < a.length; i++) {
        if (a[i] > m) {
            m = a[i];
            idx = i;
        }
    }
    return idx;
}

function accumulatorToBucket(acc: BucketAcc)
    : BucketStat {
    const avgScore = acc.count > 0 ? acc.scoreSum / acc.count : null;
    const accuracyPctg = acc.validCountries > 0 ? (acc.correctCountries / acc.validCountries) * 100 : null;
    return { label: acc.label, count: acc.count, avgScore, accuracyPctg };
}

function addRoundToAcc(acc: BucketAcc, r: EnrichedRound) {
    acc.count += 1;
    acc.scoreSum += r.roundScore;
    if (r.roundCountryCode !== null) {
        acc.validCountries += 1;
    }
    if (r.isCorrectCountry) {
        acc.correctCountries += 1;
    }
}

function createBucketAcc(label: string): BucketAcc {
    return { label, count: 0, scoreSum: 0, validCountries: 0, correctCountries: 0 };
}

export function computeDirectionalBias(rounds: readonly EnrichedRound[], options: { sameCountryOnly: boolean, countryCode: string | null })
    : DirectionalBias {
    // N, NE, E, SE, S, SW, W, NW
    const counts = new Array<number>(8).fill(0);
    let totalUsed = 0;
    let sumSin = 0;
    let sumCos = 0;
    let dominantSector: CompassSector | null = null;
    let dominantPctg: number | null = null;
    let biasStrength: number | null = null;
    let meanSector: CompassSector | null = null;

    for (const r of rounds) {
        if (
            r.isTimeout ||
            r.distanceKm < 0.05 ||
            (options.sameCountryOnly && !r.isCorrectCountry) ||
            (options.countryCode !== null && options.countryCode !== r.roundCountryCode)
        ) {
            continue
        }

        const idx = Math.round(r.errorBearingDeg / 45) % 8;
        counts[idx] += 1;

        const rad = (r.errorBearingDeg * Math.PI) / 180;
        sumSin += Math.sin(rad);
        sumCos += Math.cos(rad);
        totalUsed += 1;
    }

    if (totalUsed > 0) {
        const maxIdx = maxIndex(counts);
        dominantSector = SECTORS[maxIdx];
        dominantPctg = (counts[maxIdx] / totalUsed) * 100;
        biasStrength = Math.hypot(sumSin, sumCos) / totalUsed;
        const meanDeg = ((Math.atan2(sumSin, sumCos) * 180) / Math.PI + 360) % 360;
        meanSector = bearingToSector(meanDeg);
    }
    return {
        labels: SECTORS,
        counts,
        totalUsed,
        dominantSector,
        dominantPctg,
        biasStrength,
        meanSector,
    };
}

export function computeContinentStats(rounds: readonly EnrichedRound[]): ContinentStats[] {
    const stats = new Map<Continent, { count: number, scoreSum: number; validCountries: number; distances: number[]; correctCountries: number; }>();
    for (const r of rounds) {
        let acc = stats.get(r.continent);
        if (acc === undefined) {
            acc = { count: 0, scoreSum: 0, validCountries: 0, distances: [], correctCountries: 0 };
            stats.set(r.continent, acc);
        }
        acc.count += 1;
        acc.scoreSum += r.roundScore;
        if (r.roundCountryCode !== null) {
            acc.validCountries += 1;
        }
        if (!r.isTimeout) {
            acc.distances.push(r.distanceKm);
        }
        if (r.isCorrectCountry) {
            acc.correctCountries += 1;
        }
    }
    let res = [...stats.entries()].map(([continent, acc]) => {
        const avgScore = acc.scoreSum / acc.count;
        const accuracyPctg = acc.validCountries > 0 ? (acc.correctCountries / acc.validCountries) * 100 : null;
        acc.distances.sort((a, b) => a - b);
        const medianDistanceKm = quantileSorted(acc.distances, 0.5);
        return {
            continent,
            count: acc.count,
            avgScore,
            accuracyPctg,
            medianDistanceKm,
        }
    });
    res.sort((a, b) => b.count - a.count);
    return res;
}

export function computeTimeHabits(rounds: readonly EnrichedRound[]): { byHour: BucketStat[]; byWeekday: BucketStat[] } {
    const HOURS = Array.from({ length: 24 }, (_, h) => (
        createBucketAcc(String(h).padStart(2, "0"))
    ));
    const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(createBucketAcc);

    for (const r of rounds) {
        if (r.timestampMs === 0) continue;
        const d = new Date(r.timestampMs);
        const hourIdx = d.getHours();
        const dayIdx = (d.getDay() + 6) % 7;
        addRoundToAcc(HOURS[hourIdx], r);
        addRoundToAcc(WEEKDAYS[dayIdx], r);
    }

    return {
        byHour: HOURS.map(accumulatorToBucket),
        byWeekday: WEEKDAYS.map(accumulatorToBucket),
    }
}

export function computeSessionFatigue(rounds: readonly EnrichedRound[]): BucketStat[] {
    const roundsRanges = ["1-5", "6-10", "11-20", "21-35", "36+"].map(createBucketAcc);
    for (const r of rounds) {
        let idx;
        if (r.roundInSession <= 5) {
            idx = 0;
        } else if (r.roundInSession <= 10) {
            idx = 1;
        } else if (r.roundInSession <= 20) {
            idx = 2;
        } else if (r.roundInSession <= 35) {
            idx = 3;
        } else {
            idx = 4;
        }
        addRoundToAcc(roundsRanges[idx], r);
    }
    return roundsRanges.map(accumulatorToBucket);
}