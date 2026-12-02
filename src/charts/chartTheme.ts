import { flavors } from "@catppuccin/palette";
import { Chart } from "chart.js/auto";

export const palette = flavors.mocha.colors;
let initialized = false;

export function withAlpha(hex: string, alpha: number) {
    return `${hex}${Math.round(alpha * 255).toString(16).padStart(2, "0")}`;
}

export function applyChartTheme() {
    if (initialized) return;
    Chart.defaults.color = palette.subtext0.hex;
    Chart.defaults.borderColor = palette.surface0.hex;
    Chart.defaults.font.family = '"Atkinson Hyperlegible Next", sans-serif';
    Chart.defaults.plugins.tooltip.backgroundColor = palette.crust.hex;
    Chart.defaults.plugins.tooltip.borderColor = palette.surface1.hex;
    Chart.defaults.plugins.tooltip.borderWidth = 1;
    Chart.defaults.plugins.tooltip.titleColor = palette.text.hex;
    Chart.defaults.plugins.tooltip.bodyColor = palette.subtext1.hex;
    Chart.defaults.maintainAspectRatio = false;

    initialized = true;
}