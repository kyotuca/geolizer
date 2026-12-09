import type { Continent } from "../types/geoguessr";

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