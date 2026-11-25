import { atom, computed } from "nanostores";
import type { EnrichedRound, FilterState, GameType, MoveMode, RawRound, TabId } from "../types/geoguessr";
import { applyFilter, createDefaultFilters } from "../engine/filter";
import { computeKpiMetrics } from "../engine/metrics";
import { parseGuessesJson } from "../engine/parser";

export const $enrichedRounds = atom<readonly EnrichedRound[]>([]);
export const $filters = atom<FilterState>(createDefaultFilters());

export const $filteredRounds = computed([$enrichedRounds, $filters],
    (rounds, filters) => applyFilter(rounds, filters));

export const $metrics = computed([$filteredRounds, $enrichedRounds],
    (filtered, enriched) => computeKpiMetrics(filtered, enriched.length))

export function loadRounds(enrichedRounds: readonly EnrichedRound[]) {
    $enrichedRounds.set(enrichedRounds);
    $filters.set(createDefaultFilters());
}

export function resetFilters() {
    $filters.set(createDefaultFilters());
}

export function patchFilters(partial: Partial<FilterState>) {
    $filters.set({
        ...$filters.get(),
        ...partial
    });
}

export function toggleMoveMode(mode: MoveMode) {

    const set = new Set($filters.get().moveModes);
    if (set.has(mode)) {
        set.delete(mode)
    } else {
        set.add(mode)
    }
    patchFilters({ moveModes: set })
}

export function toggleGameType(gameType: GameType) {
    const set = new Set($filters.get().gameTypes);
    if (set.has(gameType)) {
        set.delete(gameType)
    } else {
        set.add(gameType)
    }
    patchFilters({ gameTypes: set })
}

export async function loadDemoData() {
    const res = await fetch("/demo-guesses.json");
    if (!(res).ok) throw new Error("Missing demo json");
    const { rounds } = parseGuessesJson(await res.text());
    loadRounds(rounds);
}


export const $activeTab = atom<TabId>("distributions");