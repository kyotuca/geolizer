import { Chart, type Plugin } from "chart.js/auto";
import { classifyQuadrant } from "../engine/countries";
import type { CountryStat, MixupStat, QuadrantId, QuadrantMetric, QuadrantThresholds } from "../engine/countries";
import { applyChartTheme, palette, withAlpha } from "./chartTheme";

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
  private selectedCode: string | null = null;
  private currentMixups: readonly MixupStat[] = [];
  private readonly onSelectCountry?: (code: string) => void;


  constructor(charts: CountryCanvases, onSelectCountry?: (code: string) => void) {
    this.quadrantCv = charts.quadrant;
    this.mixupsCv = charts.mixups;
    this.onSelectCountry = onSelectCountry;
    applyChartTheme();
  }

  private createQuadrantPlugin(): Plugin<"scatter"> {
    return {
      id: "quadrantBackground",
      beforeDraw: (chart) => {
        const { ctx, chartArea, scales } = chart;
        if (!chartArea || this.currentThresholds === null) return;

        const mx = this.currentThresholds.medianCount;
        const my =
          this.currentMetrics === "recall"
            ? this.currentThresholds.medianRecall
            : this.currentThresholds.medianScore;
        if (mx === null || my === null) return;

        const { left, right, top, bottom } = chartArea;
        const px = Math.min(Math.max(scales.x.getPixelForValue(mx), left), right);
        const py = Math.min(Math.max(scales.y.getPixelForValue(my), top), bottom);

        ctx.save();

        ctx.fillStyle = withAlpha(palette.green.hex, 0.07);
        ctx.fillRect(px, top, right - px, py - top);

        ctx.fillStyle = withAlpha(palette.red.hex, 0.09);
        ctx.fillRect(px, py, right - px, bottom - py);

        ctx.fillStyle = withAlpha(palette.blue.hex, 0.06);
        ctx.fillRect(left, top, px - left, py - top);

        ctx.fillStyle = withAlpha(palette.overlay0.hex, 0.05);
        ctx.fillRect(left, py, px - left, bottom - py);

        ctx.strokeStyle = palette.overlay1.hex;
        ctx.lineWidth = 1;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(px, top);
        ctx.lineTo(px, bottom);
        ctx.moveTo(left, py);
        ctx.lineTo(right, py);
        ctx.stroke();

        ctx.restore();
      },
    };
  }

  public updateQuadrant(
    stats: readonly CountryStat[],
    thresholds: QuadrantThresholds,
    metric: QuadrantMetric,
    selectedCode: string | null = null
  ) {
    this.currentThresholds = thresholds;
    this.currentMetrics = metric;
    this.selectedCode = selectedCode;

    const buckets: Record<QuadrantId, QuadrantPoint[]> = {
      strength: [],
      priority: [],
      rare_gem: [],
      low_priority: [],
    };

    for (const s of stats) {
      const q = classifyQuadrant(s, thresholds, metric);
      if (q === null) continue;
      buckets[q].push({
        x: s.count,
        y: metric === "recall" ? s.recallPctg : s.avgScore,
        stat: s,
      });
    }

    const yMax = metric === "recall" ? 100 : 5000;
    const yTitle = metric === "recall" ? "Recall (%)" : "Avg Score";

    if (this.quadrants !== null) {
      QUADRANT_SERIES.forEach((series, i) => {
        this.quadrants!.data.datasets[i].data = buckets[series.id];
      });
      const yScale = this.quadrants.options.scales?.y;
      if (yScale !== undefined) {
        yScale.max = yMax;
        if ("title" in yScale && yScale.title) {
          yScale.title.text = yTitle;
        }
      }
      this.quadrants.update("none");
      return;
    }

    this.quadrants = new Chart<"scatter", QuadrantPoint[]>(this.quadrantCv, {
      type: "scatter",
      data: {
        datasets: QUADRANT_SERIES.map((series) => ({
          label: series.label,
          data: buckets[series.id],
          backgroundColor: withAlpha(series.color, 0.85),
          borderColor: series.color,
          pointBorderColor: (ctx) => {
            const point = ctx.raw as QuadrantPoint | undefined;
            return point?.stat.code === this.selectedCode ? palette.text.hex : series.color;
          },
          pointBorderWidth: (ctx) => {
            const point = ctx.raw as QuadrantPoint | undefined;
            return point?.stat.code === this.selectedCode ? 2.5 : 1;
          },
          pointRadius: (ctx) => {
            const point = ctx.raw as QuadrantPoint | undefined;
            return point?.stat.code === this.selectedCode ? 8 : 5;
          },
          pointHoverRadius: 8,
        })),
      },
      options: {
        onClick: (_event, elements, chart) => {
          if (elements.length === 0) return;
          const { datasetIndex, index } = elements[0];
          const point = chart.data.datasets[datasetIndex]?.data[index] as QuadrantPoint | undefined;
          if (point) {
            this.onSelectCountry?.(point.stat.code);
          }
        },
        onHover: (_event, elements, chart) => {
          chart.canvas.style.cursor = elements.length > 0 ? "pointer" : "default";
        },
        plugins: {
          legend: {
            display: true,
            position: "top",
            labels: {
              usePointStyle: true,
              boxWidth: 8,
            },
          },
          tooltip: {
            callbacks: {
              title: (items) => {
                const point = items[0]?.raw as QuadrantPoint | undefined;
                if (!point) return "";
                return `${point.stat.name} (${point.stat.code.toUpperCase()})`;
              },
              label: (ctx) => {
                const s = (ctx.raw as QuadrantPoint | undefined)?.stat;
                if (!s) return "";
                const precision = s.precisionPctg !== null ? `${s.precisionPctg.toFixed(1)}%` : "—";
                return [
                  `Rounds: ${s.count}`,
                  `Recall: ${s.recallPctg.toFixed(1)}%`,
                  `Avg Score: ${Math.round(s.avgScore)}`,
                  `Precision: ${precision}`,
                ];
              },
            },
          },
        },
        scales: {
          x: {
            type: "linear",
            beginAtZero: true,
            grace: "5%",
            title: {
              display: true,
              text: "Rounds",
            },
            ticks: {
              precision: 0,
            },
          },
          y: {
            type: "linear",
            min: 0,
            max: yMax,
            title: {
              display: true,
              text: yTitle,
            },
          },
        },
      },
      plugins: [this.createQuadrantPlugin()],
    });
  }

  public updateMixups(mixups: readonly MixupStat[]) {
    this.currentMixups = mixups;

    const labels = mixups.map((m) => `${m.actualName} → ${m.guessedName}`);
    const counts = mixups.map((m) => m.count);

    if (this.mixups !== null) {
      this.mixups.data.labels = labels;
      this.mixups.data.datasets[0].data = counts;
      this.mixups.update("none");
      return;
    }

    this.mixups = new Chart(this.mixupsCv, {
      type: "bar",
      data: {
        labels,
        datasets: [
          {
            label: "Mistakes",
            data: counts,
            borderColor: palette.peach.hex,
            backgroundColor: withAlpha(palette.peach.hex, 0.8),
            borderRadius: 4,
          },
        ],
      },
      options: {
        indexAxis: "y",
        onClick: (_event, elements) => {
          if (elements.length === 0) return;
          const m = this.currentMixups[elements[0].index];
          if (m) {
            this.onSelectCountry?.(m.actualCode);
          }
        },
        onHover: (_event, elements, chart) => {
          chart.canvas.style.cursor = elements.length > 0 ? "pointer" : "default";
        },
        plugins: {
          legend: {
            display: false,
          },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const m = this.currentMixups[ctx.dataIndex];
                if (!m) return "";
                return [
                  `Mistakes: ${m.count}`,
                  `Avg points lost: ${Math.round(m.avgPointsLost)}`,
                  `Avg score: ${Math.round(m.avgScore)}`,
                ];
              },
            },
          },
        },
        scales: {
          x: {
            beginAtZero: true,
            ticks: {
              precision: 0,
            },
            title: {
              display: true,
              text: "Mistakes",
            },
          },
          y: {
            ticks: {
              autoSkip: false,
            },
          },
        },
      },
    });
  }
}

