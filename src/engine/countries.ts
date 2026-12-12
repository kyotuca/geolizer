import type { Continent, EnrichedRound } from "../types/geoguessr";
import { countryCodeToName, countryLabel, countryToContinent } from "./geo";
import { quantileSorted } from "./metrics";

export interface ConfusionEntry {
    code: string;
    name: string;
    count: number;
}

export interface CountryStat {
    code: string;
    name: string;
    continent: Continent;
    count: number;
    avgScore: number;
    recallPctg: number;
    precisionPctg: number | null;
    internalMedianKm: number | null;
    topFalseNegatives: ConfusionEntry[];
    topFalsePositives: ConfusionEntry[];
}

export interface MixupStat {
    actualCode: string;
    actualName: string;
    guessedCode: string;
    guessedName: string;
    count: number;
    avgScore: number;
    avgPointsLost: number;
}

export interface QuadrantThresholds {
    minRounds: number;
    medianCount: number | null;
    medianRecall: number | null;
    medianScore: number | null;
}

export type QuadrantId = 'strength' | 'priority' | 'rare_gem' | 'low_priority';
export type QuadrantMetric = 'score' | 'recall';

interface CountryAcc {
    count: number;
    scoreSum: number;
    truePositive: number;
    falsePositive: number;
    internalDistances: number[];
    confusedWith: Map<string, number>;
    mistakenFor: Map<string, number>
}

interface MixupAcc {
    actualCode: string,
    guessCode: string,
    count: number,
    scoreSum: number
}

function getOrCreateCountryAcc(map: Map<string, CountryAcc>, code: string): CountryAcc {
    const existing = map.get(code);
    if (existing !== undefined) {
        return existing;
    } else {
        let newAcc = {
            count: 0,
            scoreSum: 0,
            truePositive: 0,
            falsePositive: 0,
            internalDistances: [],
            confusedWith: new Map(),
            mistakenFor: new Map()
        };
        map.set(code, newAcc);
        return newAcc;
    }
}

function topConfusion(map: Map<string, number>, limit: number): ConfusionEntry[] {
    return Array.from(map.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, limit)
        .map(([code, count]) => { return { code, name: countryLabel(code), count } });
}

function incrementMap(map: Map<string, number>, key: string) {
    let increment = map.get(key) ?? 0;
    map.set(key, increment + 1);
}

export function computeCountryStats(rounds: readonly EnrichedRound[]): CountryStat[] {
    const countryMap: Map<string, CountryAcc> = new Map();
    const countryStats: CountryStat[] = [];
    for (const r of rounds) {
        const actual = r.roundCountryCode;
        const guess = r.guessCountryCode;
        if (actual !== null) {
            const accumulator = getOrCreateCountryAcc(countryMap, actual);
            accumulator.count += 1;
            accumulator.scoreSum += r.roundScore;
            if (r.isCorrectCountry) {
                accumulator.truePositive += 1;
                if (!r.isTimeout) accumulator.internalDistances.push(r.distanceKm);
            } else if (guess !== null && !r.isTimeout) {
                incrementMap(accumulator.confusedWith, guess);
            }
        }
        if (actual !== null && guess !== null && !r.isCorrectCountry && !r.isTimeout) {
            const accumulator = getOrCreateCountryAcc(countryMap, guess);
            accumulator.falsePositive += 1;
            incrementMap(accumulator.mistakenFor, actual);
        }
    }
    for (const [code, acc] of countryMap) {
        if (acc.count === 0) {
            continue;
        }
        acc.internalDistances.sort((a, b) => a - b);
        countryStats.push({
            code,
            count: acc.count,
            internalMedianKm: quantileSorted(acc.internalDistances, 0.5),
            avgScore: acc.scoreSum / acc.count,
            recallPctg: (acc.truePositive / acc.count) * 100,
            precisionPctg: acc.truePositive + acc.falsePositive > 0 ?
                (acc.truePositive / (acc.truePositive + acc.falsePositive)) * 100 : null,
            name: countryLabel(code),
            continent: countryToContinent(code),
            topFalseNegatives: topConfusion(acc.confusedWith, 5),
            topFalsePositives: topConfusion(acc.mistakenFor, 5)
        })
    }
    return countryStats.sort((a, b) => b.count - a.count)
}

export function computeTopMixups(rounds: readonly EnrichedRound[], limit: number = 15): MixupStat[] {
    const mixupMap: Map<string, MixupAcc> = new Map();
    const mixupStats: MixupStat[] = [];
    for (const r of rounds) {
        const actual = r.roundCountryCode;
        const guess = r.guessCountryCode;
        if (actual !== null && guess !== null && !r.isCorrectCountry && !r.isTimeout) {
            const key = `${actual}>${guess}`
            let acc = mixupMap.get(key);
            if (acc === undefined) {
                acc = {
                    actualCode: actual,
                    guessCode: guess,
                    count: 0,
                    scoreSum: 0
                }
                mixupMap.set(key, acc);
            }
            acc.count += 1;
            acc.scoreSum += r.roundScore;
        }
    }
    for (const val of mixupMap.values()) {
        const actualCode = val.actualCode;
        const actualName = countryLabel(actualCode);
        const guessedCode = val.guessCode;
        const guessedName = countryLabel(guessedCode);
        const count = val.count;
        const avgScore = val.scoreSum / val.count;
        const avgPointsLost = 5000 - avgScore;
        mixupStats.push({
            actualCode,
            actualName,
            guessedCode,
            guessedName,
            count,
            avgScore,
            avgPointsLost,
        })
    }

    return mixupStats.sort((a, b) =>
        b.count - a.count
        || b.avgPointsLost - a.avgPointsLost
        || a.actualCode.localeCompare(b.actualCode)
        || a.guessedCode.localeCompare(b.guessedCode)
    ).slice(0, Math.max(0, limit))
}

export function computeQuadrantThresholds(stats: readonly CountryStat[], minRounds: number = 5): QuadrantThresholds {
    const eligible = stats.filter((s) => s.count >= minRounds);
    if (eligible.length === 0) {
        return {
            minRounds,
            medianCount: null,
            medianRecall: null,
            medianScore: null
        };
    }

    const counts = eligible.map((s) => s.count).sort((a, b) => a - b);
    const recalls = eligible.map((s) => s.recallPctg).sort((a, b) => a - b);
    const scores = eligible.map((s) => s.avgScore).sort((a, b) => a - b);

    return {
        minRounds,
        medianCount: quantileSorted(counts, 0.5),
        medianRecall: quantileSorted(recalls, 0.5),
        medianScore: quantileSorted(scores, 0.5),
    };
}

export function classifyQuadrant(stat: CountryStat,
    thresholds: QuadrantThresholds,
    metric: QuadrantMetric): QuadrantId | null {
    const yThreshold = metric === 'recall' ? thresholds.medianRecall : thresholds.medianScore;
    if (
        stat.count < thresholds.minRounds
        || thresholds.medianCount === null
        || yThreshold === null
    ) return null;

    const yValue = metric === 'recall' ? stat.recallPctg : stat.avgScore;
    const highFreq = stat.count >= thresholds.medianCount;
    const highPerf = yValue >= yThreshold;
    if (highFreq && highPerf) { return 'strength' }
    if (highFreq && !highPerf) { return 'priority' }
    if (!highFreq && highPerf) { return 'rare_gem' }
    return 'low_priority'
}
