import Chart from "chart.js/auto";
import { applyChartTheme, palette, withAlpha } from "./chartTheme";
import type { DirectionalBias } from "../engine/habits";

export interface HabitsCanvases {
    radar: HTMLCanvasElement;
    continent: HTMLCanvasElement;
    hour: HTMLCanvasElement;
    weekday: HTMLCanvasElement;
    fatigue: HTMLCanvasElement;
}

export class HabitsCharts {
    private readonly radarCv: HTMLCanvasElement;
    private readonly continentCv: HTMLCanvasElement;
    private readonly hourCv: HTMLCanvasElement;
    private readonly weekdayCv: HTMLCanvasElement;
    private readonly fatigueCv: HTMLCanvasElement;
    radarChart: Chart<"radar"> | null = null;
    continentChart: Chart<"bar"> | null = null;
    hourChart: Chart<"bar", (number | null)[]> | null = null;
    weekdayChart: Chart<"bar", (number | null)[]> | null = null;
    fatigueChart: Chart<"line", (number | null)[]> | null = null;

    constructor(charts: HabitsCanvases) {
        this.radarCv = charts.radar;
        this.continentCv = charts.continent;
        this.hourCv = charts.hour;
        this.weekdayCv = charts.weekday;
        this.fatigueCv = charts.fatigue;
        applyChartTheme();
    }

    public updateCompassRadar(bias: DirectionalBias) {
        if (this.radarChart !== null) {
            this.radarChart.data.labels = [...bias.labels];
            this.radarChart.data.datasets[0].data = bias.counts;
            this.radarChart.update("none");
        } else {
            this.radarChart = new Chart(this.radarCv, {
                type: "radar",
                data: {
                    labels: [...bias.labels],
                    datasets: [
                        {
                            label: "Errors",
                            data: bias.counts,
                            borderColor: palette.mauve.hex,
                            backgroundColor: withAlpha(palette.mauve.hex, 0.2),
                            pointBackgroundColor: palette.mauve.hex,
                            borderWidth: 2
                        }
                    ]
                },
                options: {
                    plugins: {
                        legend: {
                            display: false
                        }
                    },
                    scales: {
                        r: {
                            beginAtZero: true,
                            angleLines: {
                                color: palette.surface0.hex
                            },
                            grid: {
                                color: palette.surface0.hex
                            },
                            ticks: {
                                display: false
                            },
                            pointLabels: {
                                color: palette.text.hex
                            }
                        }
                    }
                }
            })
        }
    }

}