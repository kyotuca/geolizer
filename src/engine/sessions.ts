import type { RawRound } from "../types/geoguessr";

// Detect maps where >= 90% of rounds is in the same country
export function detectMonoCountryMaps(rounds: readonly RawRound[]): Set<string> {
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


export function assignSessions<T extends { timestampMs: number }>(sortedRounds: readonly T[]): (T & { sessionId: number; roundInSession: number })[] {
    const SESSION_GAP_MS = 45 * 60 * 1000;
    if (sortedRounds.length === 0) {
        return []
    }
    let sessionId = 1;
    let roundInSession = 0;
    let prevTimestampMs: number | null = null;
    const result: (T & { sessionId: number; roundInSession: number })[] = [];

    for (const round of sortedRounds) {
        if (prevTimestampMs !== null &&
            round.timestampMs > 0 &&
            round.timestampMs - prevTimestampMs > SESSION_GAP_MS) {
            sessionId++;
            roundInSession = 1;
        } else {
            roundInSession++;
        }
        if (round.timestampMs > 0) {
            prevTimestampMs = round.timestampMs

        }
        result.push({ ...round, sessionId, roundInSession })
    }
    return result;
}