import type { EnrichedRound, FilterState } from "../types/geoguessr";

export function createDefaultFilters(): FilterState {
    return {
        dateFrom: null,
        dateTo: null,
        moveModes: new Set(),
        gameTypes: new Set(),
        mapSlug: null,
        excludeMonoCountryMaps: false
    }
}

function matchesFilter(round: EnrichedRound, filter: FilterState): boolean {
    if (filter.dateFrom !== null && round.dateIso < filter.dateFrom) return false;
    if (filter.dateTo !== null && round.dateIso < filter.dateTo) return false;
    if (filter.moveModes.size > 0 && !filter.moveModes.has(round.moveMode)) return false;
    if (filter.gameTypes.size > 0 && !filter.gameTypes.has(round.gameType)) return false;
    if (filter.mapSlug !== null && round.mapSlug !== filter.mapSlug) return false;
    if (filter.excludeMonoCountryMaps && round.isMonoCountryMap) return false;
    return true;
}

export function applyFilter(rounds: readonly EnrichedRound[], filter: FilterState): EnrichedRound[] {
    return rounds.filter((r) => matchesFilter(r, filter));
}