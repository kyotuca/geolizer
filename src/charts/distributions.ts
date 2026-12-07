import { Chart } from "chart.js/auto";
import { applyChartTheme, palette, withAlpha } from "./chartTheme";
import type { CategoryStat, DistanceDistribution, RollingTrend, ScoreHistogram } from "../engine/metrics";

export interface ChartCanvases {
    score: HTMLCanvasElement;
    dist: HTMLCanvasElement;
    trend: HTMLCanvasElement;
    move: HTMLCanvasElement;
    game: HTMLCanvasElement;
}

export class DistributionsCharts {
    private readonly scoreCv: HTMLCanvasElement;
    private readonly distCv: HTMLCanvasElement;
    private readonly trendCv: HTMLCanvasElement;
    private readonly moveCv: HTMLCanvasElement;
    private readonly gameCv: HTMLCanvasElement;
    scoreChart: Chart<"bar"> | null = null;
    distChart: Chart<"bar"> | null = null;
    trendChart: Chart<"line", (number | null)[]> | null = null;
    moveChart: Chart<"bar", (number | null)[]> | null = null;
    gameChart: Chart<"bar", (number | null)[]> | null = null;

    constructor(charts: ChartCanvases) {
        this.scoreCv = charts.score;
        this.distCv = charts.dist;
        this.trendCv = charts.trend;
        this.moveCv = charts.move;
        this.gameCv = charts.game;
        applyChartTheme();
    }

    public updateScoreHistogram(hist: ScoreHistogram) {
        if (this.scoreChart !== null) {
            this.scoreChart.data.labels = hist.labels;
            this.scoreChart.data.datasets[0].data = hist.counts;
            this.scoreChart.update("none");
        } else {

            const colorArray = Array.from({ length: 21 }, (_, i) => {
                if (i < 4) {
                    return withAlpha(palette.red.hex, 0.75);
                } else if (i === 20) {
                    return withAlpha(palette.green.hex, 0.85);
                } else {
                    return withAlpha(palette.blue.hex, 0.75);
                }
            });
            this.scoreChart = new Chart(this.scoreCv, {
                type: 'bar',
                data: {
                    labels: hist.labels,
                    datasets: [{
                        label: 'Scores',
                        data: hist.counts,
                        backgroundColor: colorArray,
                    }]
                },
                options: {
                    plugins: {
                        legend: {
                            display: false,
                        }
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                        }
                    },
                }
            })
        }
    }

    public updateDistanceDistribution(dist: DistanceDistribution) {
        if (this.distChart !== null) {
            this.distChart.data.labels = dist.labels;
            this.distChart.data.datasets[0].data = dist.counts;
            this.distChart.update("none");
        } else {
            this.distChart = new Chart(this.distCv, {
                type: 'bar',
                data: {
                    labels: dist.labels,
                    datasets: [{
                        label: 'Distance',
                        data: dist.counts,
                        backgroundColor: withAlpha(palette.blue.hex, 0.75),
                        borderRadius: 4
                    }]
                },
                options: {
                    plugins: {
                        legend: {
                            display: false,
                        }
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                        }
                    },
                }
            })
        }
    }

    public updateRollingTrend(trend: RollingTrend) {
        if (this.trendChart !== null) {
            this.trendChart.data.labels = trend.labels;
            this.trendChart.data.datasets[0].data = trend.avgScores;
            this.trendChart.data.datasets[1].data = trend.accuracyPctgs;
            this.trendChart.update("none");
        } else {
            this.trendChart = new Chart(this.trendCv, {
                type: 'line',
                data: {
                    labels: trend.labels,
                    datasets: [
                        {
                            label: 'Average Score',
                            yAxisID: "yScore",
                            backgroundColor: withAlpha(palette.mauve.hex, 0.15),
                            borderColor: palette.mauve.hex,
                            fill: true,
                            tension: 0.3,
                            pointRadius: 0,
                            borderWidth: 2,
                            data: trend.avgScores,
                        },
                        {
                            label: 'Accuracy Percentage',
                            yAxisID: "yAcc",
                            backgroundColor: palette.teal.hex,
                            borderColor: palette.teal.hex,
                            borderDash: [5, 5],
                            tension: 0.3,
                            pointRadius: 0,
                            borderWidth: 2,
                            spanGaps: true,
                            data: trend.accuracyPctgs,
                        }
                    ]
                },
                options: {
                    interaction: {
                        mode: 'index',
                        intersect: false,
                    },
                    scales: {
                        x: {
                            ticks: { maxTicksLimit: 8 }
                        },
                        yScore: {
                            type: "linear",
                            position: "left",
                            beginAtZero: true,
                            max: 5000,
                        },
                        yAcc: {
                            type: "linear",
                            beginAtZero: true,
                            position: "right",
                            max: 100,
                            grid: {
                                drawOnChartArea: false,
                            },
                        },
                    }
                }
            })
        }
    }

    private upsertCategoryChart(chart: Chart<"bar", (number | null)[]> | null, canvas: HTMLCanvasElement, stats: readonly CategoryStat[])
        : Chart<"bar", (number | null)[]> {
        const labels = stats.map((s) => {
            return `${s.label} (${s.count})`
        });
        const scores = stats.map((s) => s.avgScore);
        const accuracies = stats.map((s) => s.accuracyPctg);
        if (chart !== null) {
            chart.data.labels = labels;
            chart.data.datasets[0].data = scores;
            chart.data.datasets[1].data = accuracies;
            chart.update("none");
            return chart;
        } else {
            return new Chart(canvas, {
                type: 'bar',
                data: {
                    labels: labels,
                    datasets: [
                        {
                            label: 'Average Score',
                            yAxisID: "yScore",
                            backgroundColor: withAlpha(palette.blue.hex, 0.8),
                            borderRadius: 4,
                            data: scores,
                        },
                        {
                            label: 'Accuracy Percentage',
                            yAxisID: "yAcc",
                            backgroundColor: withAlpha(palette.teal.hex, 0.8),
                            borderRadius: 4,
                            data: accuracies,
                        }
                    ]
                },
                options: {
                    interaction: {
                        mode: 'index',
                        intersect: false,
                    },
                    scales: {
                        x: {
                            ticks: { maxTicksLimit: 8 }
                        },
                        yScore: {
                            type: "linear",
                            position: "left",
                            beginAtZero: true,
                            max: 5000,
                        },
                        yAcc: {
                            type: "linear",
                            beginAtZero: true,
                            position: "right",
                            max: 100,
                            grid: {
                                drawOnChartArea: false,
                            },
                        },
                    }
                }
            })
        }
    }

    public updateMoveComparison(stats: readonly CategoryStat[]) {
        this.moveChart = this.upsertCategoryChart(this.moveChart, this.moveCv, stats);
    }

    public updateGameComparison(stats: readonly CategoryStat[]) {
        this.gameChart = this.upsertCategoryChart(this.gameChart, this.gameCv, stats);
    }

}