import Chart from "chart.js/auto";
import { applyChartTheme, palette, withAlpha } from "./chartTheme";
import type { BucketStat, ContinentStats, DirectionalBias } from "../engine/habits";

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

    public updateContinentChart(stats: readonly ContinentStats[]) {
        if (this.continentChart !== null) {
            this.continentChart.data.labels = stats.map(s => `${s.continent} (${s.count})`);
            this.continentChart.data.datasets[0].data = stats.map(s => s.avgScore);
            this.continentChart.update("none");
        } else {
            this.continentChart = new Chart(this.continentCv, {
                type: "bar",
                data: {
                    labels: stats.map(s => `${s.continent} (${s.count})`),
                    datasets: [
                        {
                            label: "Average Score",
                            data: stats.map(s => s.avgScore),
                            borderColor: palette.blue.hex,
                            backgroundColor: withAlpha(palette.blue.hex, 0.8),
                            borderRadius: 4
                        }
                    ]
                },
                options: {
                    indexAxis: "y",
                    plugins: {
                        legend: {
                            display: false
                        }
                    },
                    scales: {
                        x: {
                            beginAtZero: true,
                            max: 5000
                        }
                    }
                }
            })
        }
    }

    upsertHourlyChart(chart: Chart<"bar", (number | null)[]> | null, canvas: HTMLCanvasElement, buckets: readonly BucketStat[]): Chart<"bar", (number | null)[]> {
        if (chart !== null) {
            chart.data.labels = buckets.map(b => b.label);
            chart.data.datasets[0].data = buckets.map(b => b.avgScore);
            chart.data.datasets[1].data = buckets.map(b => b.count);
            chart.update("none");
            return chart;
        } else {
            return new Chart(canvas, {
                type: "bar",
                data: {
                    labels: buckets.map(b => b.label),
                    datasets: [
                        {
                            label: "Average Score",
                            data: buckets.map(b => b.avgScore),
                            borderColor: palette.blue.hex,
                            backgroundColor: withAlpha(palette.blue.hex, 0.8),
                            borderRadius: 4,
                            yAxisID: "yScore"
                        },
                        {
                            label: "Count",
                            data: buckets.map(b => b.count),
                            borderColor: palette.overlay0.hex,
                            backgroundColor: withAlpha(palette.overlay0.hex, 0.8),
                            borderRadius: 4,
                            yAxisID: "yCount"
                        }
                    ]
                },
                options: {
                    plugins: {
                        legend: {
                            display: true
                        }
                    },
                    scales: {
                        yScore: {
                            beginAtZero: true,
                            max: 5000,
                            position: "left"
                        },
                        yCount: {
                            beginAtZero: true,
                            grid: { drawOnChartArea: false },
                            position: "right"
                        },
                    }
                }
            })
        }
    }

    public updateHourlyChart(buckets: readonly BucketStat[]) {
        this.hourChart = this.upsertHourlyChart(this.hourChart, this.hourCv, buckets);
    }

    public updateWeekdayChart(buckets: readonly BucketStat[]) {
        this.weekdayChart = this.upsertHourlyChart(this.weekdayChart, this.weekdayCv, buckets);
    }

}