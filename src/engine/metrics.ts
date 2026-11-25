import type { EnrichedRound, KpiMetrics } from "../types/geoguessr";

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