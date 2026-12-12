import { Chart } from "chart.js/auto";
import type { CountryStat, MixupStat, QuadrantId, QuadrantMetric, QuadrantThresholds } from "../engine/countries";
import { applyChartTheme, palette } from "./chartTheme";

export interface CountryCanvases {
  quadrant: HTMLCanvasElement,
  mixups: HTMLCanvasElement
}

export interface QuadrantPoint {
  x: number;
  y: number;
  stat: CountryStat
}

const QUADRANT_SERIES: readonly { id: QuadrantId; label: string; color: string }[] = [
  { id: "strength", label: "Strengths", color: palette.green.hex },
  { id: "priority", label: "Study Priority", color: palette.red.hex },
  { id: "rare_gem", label: "Rare Gems", color: palette.blue.hex },
  { id: "low_priority", label: "Low Priority", color: palette.overlay1.hex },
];


export class CountriesCharts {
  private readonly quadrantCv: HTMLCanvasElement;
  private readonly mixupsCv: HTMLCanvasElement;
  private quadrants: Chart<"scatter", QuadrantPoint[]> | null = null;
  private mixups: Chart<"bar"> | null = null;
  private currentThresholds: QuadrantThresholds | null = null;
  private currentMetrics: QuadrantMetric = "recall";
  private currentMixups: readonly MixupStat[] = [];


  constructor(charts: CountryCanvases) {
    this.quadrantCv = charts.quadrant;
    this.mixupsCv = charts.mixups;
    applyChartTheme();
  }
}
