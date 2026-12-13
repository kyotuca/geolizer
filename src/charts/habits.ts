import { Chart } from "chart.js/auto";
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
    private radarChart: Chart<"radar"> | null = null;
    private continentChart: Chart<"bar"> | null = null;
    private hourChart: Chart<"bar" | "line", (number | null)[]> | null = null;
    private weekdayChart: Chart<"bar" | "line", (number | null)[]> | null = null;
    private fatigueChart: Chart<"line", (number | null)[]> | null = null;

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

    private upsertHourlyChart(chart: Chart<"bar" | "line", (number | null)[]> | null, canvas: HTMLCanvasElement, buckets: readonly BucketStat[]): Chart<"bar" | "line", (number | null)[]> {
        if (chart !== null) {
            chart.data.labels = buckets.map(b => b.label);
            chart.data.datasets[0].data = buckets.map(b => b.avgScore);
            chart.data.datasets[1].data = buckets.map(b => b.count);
            chart.update("none");
            return chart;
        } else {
            return new Chart<"bar" | "line", (number | null)[]>(canvas, {
                type: "bar",
                data: {
                    labels: buckets.map(b => b.label),
                    datasets: [
                        {
                            type: "line",
                            label: "Average Score",
                            data: buckets.map(b => b.avgScore),
                            borderColor: palette.blue.hex,
                            backgroundColor: withAlpha(palette.blue.hex, 0.15),
                            borderWidth: 2,
                            tension: 0.3,
                            spanGaps: true,
                            pointRadius: 3,
                            yAxisID: "yScore",
                            order: 0
                        },
                        {
                            type: "bar",
                            label: "Count",
                            data: buckets.map(b => b.count),
                            borderColor: palette.overlay0.hex,
                            backgroundColor: withAlpha(palette.overlay0.hex, 0.3),
                            borderRadius: 4,
                            yAxisID: "yCount",
                            order: 1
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
                    },
                    interaction: {
                        mode: "index",
                        intersect: false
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

    public updateSessionFatigue(buckets: readonly BucketStat[]) {
        if (this.fatigueChart !== null) {
            this.fatigueChart.data.labels = buckets.map(b => `${b.label} (${b.count})`);
            this.fatigueChart.data.datasets[0].data = buckets.map(b => b.avgScore);
            this.fatigueChart.data.datasets[1].data = buckets.map(b => b.accuracyPctg);
            this.fatigueChart.update("none");
        } else {
            this.fatigueChart = new Chart(this.fatigueCv, {
                type: "line",
                data: {
                    labels: buckets.map(b => `${b.label} (${b.count})`),
                    datasets: [
                        {
                            label: "Average Score",
                            data: buckets.map(b => b.avgScore),
                            borderColor: palette.blue.hex,
                            backgroundColor: withAlpha(palette.blue.hex, 0.2),
                            fill: true,
                            tension: 0.3,
                            yAxisID: "yScore",
                            spanGaps: true,
                        },
                        {
                            label: "Accuracy Percentage",
                            data: buckets.map(b => b.accuracyPctg),
                            borderColor: palette.peach.hex,
                            backgroundColor: withAlpha(palette.peach.hex, 0.6),
                            tension: 0.3,
                            borderDash: [5, 5],
                            yAxisID: "yAcc",
                            spanGaps: true,
                        }
                    ],
                },
                options: {
                    plugins: {
                        legend: {
                            display: true
                        }
                    },
                    scales: {
                        yScore: {
                            type: "linear",
                            beginAtZero: true,
                            max: 5000,
                            position: "left",
                        },
                        yAcc: {
                            type: "linear",
                            beginAtZero: true,
                            max: 100,
                            grid: { drawOnChartArea: false },
                            position: "right",
                        }
                    },
                    interaction: {
                        mode: "index",
                        intersect: false
                    }
                }

            })
        }
    }

}
