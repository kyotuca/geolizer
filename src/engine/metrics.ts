import type { EnrichedRound, KpiMetrics } from "../types/geoguessr";

export interface CategoryStat {
    label: string;
    count: number;
    avgScore: number;
    accuracyPctg: number | null
}

export interface ScoreHistogram {
    labels: string[],
    counts: number[]
}

export interface DistanceDistribution {
    labels: string[];
    counts: number[];
    percentiles: {
        p10: number | null;
        p25: number | null;
        p50: number | null;
        p75: number | null;
        p90: number | null
    }
}

export interface RollingTrend {
    labels: string[];
    avgScores: number[];
    accuracyPctgs: (number | null)[]
}


export function mean(values: readonly number[]): number | null {
    if (values.length === 0) {
        return null;
    } else {
        return values.reduce((sum, val) => sum + val, 0) / values.length;
    }
}

export function quantileSorted(sorted: readonly number[], p: number): number | null {
    if (sorted.length === 0) return null
    else if (sorted.length === 1) return sorted[0]
    else {
        let pos = p * (sorted.length - 1);
        let lo = Math.floor(pos);
        let hi = Math.ceil(pos);
        const weight = pos - lo;
        return sorted[lo] + (sorted[hi] - sorted[lo]) * weight;
    }
}

export function computeKpiMetrics(filtered: readonly EnrichedRound[], totalRounds: number): KpiMetrics {
    const games: Set<string> = new Set();
    const scores: number[] = [];
    const distances: number[] = [];
    let validCountryCount: number = 0;
    let correctCountryCount: number = 0;
    let maxCountryStreak: number = 0;
    let currStreak: number = 0;
    let fiveKCount: number = 0;
    let nearFiveKCount: number = 0;
    let blunderCount: number = 0;


    for (const round of filtered) {
        games.add(round.gameId);
        scores.push(round.roundScore);
        if (!round.isTimeout) {
            distances.push(round.distanceKm);
        }
        if (round.roundCountryCode !== null) {
            validCountryCount += 1;
            if (round.isCorrectCountry) {
                currStreak += 1;
                correctCountryCount += 1;
                maxCountryStreak = Math.max(currStreak, maxCountryStreak);
            } else {
                currStreak = 0
            }
        }
        if (round.isFiveK) fiveKCount += 1;
        if (round.roundScore >= 4900 && round.roundScore < 5000) nearFiveKCount += 1;
        if (round.roundScore < 1000) blunderCount += 1
    }

    scores.sort((a, b) => a - b);
    distances.sort((a, b) => a - b);
    let q1Score = quantileSorted(scores, 0.25);
    let q3Score = quantileSorted(scores, 0.75);
    let scoreIqr: number | null = null;
    if (q1Score !== null && q3Score !== null) {
        scoreIqr = q3Score - q1Score
    }

    return {
        totalRounds,
        filteredRounds: filtered.length,
        filteredPctg: totalRounds > 0 ? (filtered.length / totalRounds) * 100 : 0,
        gamesCount: games.size,

        avgScore: mean(scores),
        medianScore: quantileSorted(scores, 0.5),

        countryAccuracyPctg: validCountryCount > 0 ? (correctCountryCount / validCountryCount) * 100 : null,
        maxCountryStreak,
        validCountryCount,
        correctCountryCount,

        medianDistanceKm: quantileSorted(distances, 0.5),
        distanceP10Km: quantileSorted(distances, 0.1),
        distanceP90Km: quantileSorted(distances, 0.9),

        fiveKCount,
        nearFiveKCount,

        blunderCount,
        blunderRatePctg: filtered.length > 0 ? (blunderCount / filtered.length) * 100 : null,
        scoreIqr,
    }


}

export function computeScoreHistogram(rounds: readonly EnrichedRound[]): ScoreHistogram {
    const labels: string[] = [];
    const counts: number[] = new Array<number>(21).fill(0);
    for (let i = 0; i < 20; i++) {
        labels.push(`${i * 250}-${i * 250 + 249}`);
    }
    labels.push("5K");
    for (const rnd of rounds) {
        if (rnd.isFiveK) counts[20] += 1;
        else {
            const idx = Math.min(19, Math.max(0, Math.floor(rnd.roundScore / 250)));
            counts[idx] += 1;
        }
    }
    return { labels, counts };
}

export function computeDistanceDistribution
    (rounds: readonly EnrichedRound[])
    : DistanceDistribution {
    const labels: string[] = ["<1 km", "1-5 km", "5-25 km", "25-100 km",
        "100-500 km", "500-2k km", "2k-5k km", ">5k km"];
    const thresholds = [1, 5, 25, 100, 500, 2000, 5000];
    const counts: number[] = new Array<number>(8).fill(0);
    const distances: number[] = [];
    for (const rnd of rounds) {
        if (rnd.isTimeout) continue;
        distances.push(rnd.distanceKm);
        const found = thresholds.findIndex((val) => val > rnd.distanceKm);
        const idx = found === -1 ? 7 : found;
        counts[idx] += 1;
    }
    distances.sort((a, b) => a - b);
    return {
        labels,
        counts,
        percentiles: {
            p10: quantileSorted(distances, 0.1),
            p25: quantileSorted(distances, 0.25),
            p50: quantileSorted(distances, 0.5),
            p75: quantileSorted(distances, 0.75),
            p90: quantileSorted(distances, 0.9),
        }
    }
}

export function computeRollingTrend(rounds: readonly EnrichedRound[], windowSize: number): RollingTrend {
    const MAX_POINTS = 250;
    if (rounds.length === 0 || windowSize <= 0) {
        return { labels: [], avgScores: [], accuracyPctgs: [] };
    }
    const realWindow = Math.min(windowSize, rounds.length);
    let labels: string[] = [];
    let avgScores: number[] = [];
    let accuracyPctgs: (number | null)[] = [];
    let scoreSum = 0;
    let validCountries = 0;
    let correctCountries = 0;
    for (let i = 0; i < rounds.length; i++) {
        const rnd = rounds[i];
        if (rnd.roundCountryCode !== null) validCountries += 1;
        if (rnd.isCorrectCountry) correctCountries += 1;
        scoreSum += rounds[i].roundScore;
        if (i >= realWindow) {
            const oldRnd = rounds[i - realWindow];
            if (oldRnd.roundCountryCode !== null) validCountries -= 1;
            if (oldRnd.isCorrectCountry) correctCountries -= 1;
            scoreSum -= oldRnd.roundScore;
        }
        if (i >= realWindow - 1) {
            labels.push(rounds[i].dateIso);
            avgScores.push(scoreSum / realWindow);
            accuracyPctgs.push(validCountries > 0 ? (correctCountries / validCountries) * 100 : null)
        }
    }
    if (labels.length <= MAX_POINTS) {
        return { labels, avgScores, accuracyPctgs };
    } else {
        const step = Math.ceil(labels.length / 250);
        let filteredLabels: string[] = [];
        let filteredAvgScores: number[] = [];
        let filteredAccuracyPctgs: (number | null)[] = []
        let k;
        let i = 0
        for (k = 0; k < labels.length; k += step) {
            filteredLabels[i] = labels[k];
            filteredAvgScores[i] = avgScores[k];
            filteredAccuracyPctgs[i] = accuracyPctgs[k];
            i += 1;
        }
        let finalRoundIdx = labels.length - 1;
        if (k - step < finalRoundIdx) {
            filteredLabels[i] = labels[finalRoundIdx];
            filteredAvgScores[i] = avgScores[finalRoundIdx];
            filteredAccuracyPctgs[i] = accuracyPctgs[finalRoundIdx];
        }
        return { labels: filteredLabels, avgScores: filteredAvgScores, accuracyPctgs: filteredAccuracyPctgs }
    }
}

export function computeCategoryComparison(rounds: readonly EnrichedRound[], getKey: (r: EnrichedRound) => string)
    : CategoryStat[] {
    const groups = new Map<string, { count: number; scoreSum: number; validCountries: number; correctCountries: number }>();
    for (const rnd of rounds) {
        const key = getKey(rnd);
        let acc = groups.get(key);
        if (acc === undefined) {
            acc = { count: 0, scoreSum: 0, validCountries: 0, correctCountries: 0 }
            groups.set(key, acc);
        }
        acc.count += 1;
        acc.scoreSum += rnd.roundScore;
        if (rnd.roundCountryCode !== null) {
            acc.validCountries += 1;
        }
        if (rnd.isCorrectCountry) {
            acc.correctCountries += 1;
        }
    }
    let res = [...groups.entries()].map(([label, acc]) => {
        const avgScore = acc.scoreSum / acc.count;
        const accuracyPctg = acc.validCountries > 0 ? (acc.correctCountries / acc.validCountries) * 100 : null;
        return { label, count: acc.count, avgScore, accuracyPctg };
    });
    res.sort((a, b) => b.count - a.count);
    return res;
}