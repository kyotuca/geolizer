import {
  Canvas,
  CircleMarker,
  LatLngBounds,
  LayerGroup,
  LeafletMap,
  Polyline,
  TileLayer,
} from "leaflet";
import "leaflet/styles.css";
import { countryLabel } from "../engine/geo";
import type { EnrichedRound } from "../types/geoguessr";
import { palette } from "./chartTheme";

export type MapFilterMode = "all" | "wrong_country" | "five_k" | "blunder";

export type BasemapId =
  | "esri-dark"
  | "esri-street"
  | "esri-satellite"
  | "carto-dark"
  | "carto-voyager"
  | "carto-positron";

export interface MapRenderOptions {
  showLines: boolean;
  limit: number;
}

export interface MapRenderSummary {
  shown: number;
  total: number;
}

interface BasemapConfig {
  url: string;
  attribution: string;
  maxZoom: number;
  subdomains?: string;
  isCarto?: boolean;
}

const BASEMAPS: Record<BasemapId, BasemapConfig> = {
  "esri-dark": {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",
    attribution: "Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ",
    maxZoom: 16,
  },
  "esri-street": {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
    attribution: "Tiles &copy; Esri",
    maxZoom: 18,
  },
  "esri-satellite": {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attribution: "Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics",
    maxZoom: 18,
  },
  "carto-dark": {
    url: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions" target="_blank" rel="noopener noreferrer">CARTO</a>',
    maxZoom: 19,
    subdomains: "abcd",
    isCarto: true,
  },
  "carto-voyager": {
    url: "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png",
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions" target="_blank" rel="noopener noreferrer">CARTO</a>',
    maxZoom: 19,
    subdomains: "abcd",
    isCarto: true,
  },
  "carto-positron": {
    url: "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png",
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions" target="_blank" rel="noopener noreferrer">CARTO</a>',
    maxZoom: 19,
    subdomains: "abcd",
    isCarto: true,
  },
};

export function isCartoBasemap(id: BasemapId): boolean {
  return BASEMAPS[id].isCarto === true;
}

function roundColor(r: EnrichedRound): string {
  if (r.isFiveK) return palette.green.hex;
  if (r.roundScore < 1000) return palette.red.hex;
  if (!r.isCorrectCountry) return palette.peach.hex;
  return palette.blue.hex;
}

function formatDistance(r: EnrichedRound): string {
  if (r.isTimeout) return "Timeout";
  return r.distanceKm < 10
    ? `${r.distanceKm.toFixed(1)} km`
    : `${Math.round(r.distanceKm)} km`;
}

function buildPopupElement(r: EnrichedRound): HTMLElement {
  const root = document.createElement("div");
  root.className = "flex flex-col gap-1.5 text-xs min-w-44";

  const title = document.createElement("div");
  title.className = "font-bold text-sm text-ctp-text";
  const actualLabel = r.roundCountryCode ? countryLabel(r.roundCountryCode) : "Unknown";
  if (!r.isCorrectCountry && r.guessCountryCode && !r.isTimeout) {
    title.textContent = `${actualLabel} → ${countryLabel(r.guessCountryCode)}`;
  } else {
    title.textContent = actualLabel;
  }

  const statsRow = document.createElement("div");
  statsRow.className = "font-mono tabular-nums text-ctp-subtext1";
  statsRow.textContent = `${r.roundScore} pts · ${formatDistance(r)}`;

  const metaRow = document.createElement("div");
  metaRow.className = "text-ctp-subtext0";
  metaRow.textContent = `${r.dateIso} · ${r.moveMode} · ${r.gameType}`;

  const mapRow = document.createElement("div");
  mapRow.className = "text-ctp-overlay2 truncate";
  mapRow.textContent = r.mapName;

  const link = document.createElement("a");
  link.href = `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${r.roundLat},${r.roundLng}`;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.className =
    "mt-1 inline-flex items-center gap-1 text-ctp-mauve font-semibold hover:underline";
  link.textContent = "Open in Google Street View ↗";

  root.append(title, statsRow, metaRow, mapRow, link);
  return root;
}

export class GuessMapView {
  private readonly container: HTMLElement;
  private map: LeafletMap | null = null;
  private canvasRenderer: Canvas | null = null;
  private tileLayer: TileLayer | null = null;
  private vectorsGroup: LayerGroup | null = null;
  private currentBasemap: BasemapId = "esri-dark";
  private cartoKey = "";
  private lastVisibleRounds: readonly EnrichedRound[] = [];

  constructor(container: HTMLElement) {
    this.container = container;
  }

  private ensureInit() {
    if (this.map !== null) return;

    this.canvasRenderer = new Canvas({ padding: 0.5 });
    this.map = new LeafletMap(this.container, {
      center: [20, 0],
      zoom: 2,
      minZoom: 2,
      maxZoom: 18,
      worldCopyJump: true,
      renderer: this.canvasRenderer,
    });
    this.vectorsGroup = new LayerGroup().addTo(this.map);
    this.applyBasemap();
  }

  private applyBasemap() {
    if (this.map === null) return;

    if (this.tileLayer !== null) {
      this.tileLayer.remove();
      this.tileLayer = null;
    }

    const cfg = BASEMAPS[this.currentBasemap];
    const trimmedKey = this.cartoKey.trim();
    const url =
      cfg.isCarto && trimmedKey !== ""
        ? `${cfg.url}?key=${encodeURIComponent(trimmedKey)}`
        : cfg.url;

    this.tileLayer = new TileLayer(url, {
      attribution: cfg.attribution,
      maxZoom: cfg.maxZoom,
      ...(cfg.subdomains ? { subdomains: cfg.subdomains } : {}),
    }).addTo(this.map);
  }

  public setBasemap(id: BasemapId, cartoKey = "") {
    this.currentBasemap = id;
    this.cartoKey = cartoKey;
    if (this.map !== null) {
      this.applyBasemap();
    }
  }

  public invalidateSize() {
    this.map?.invalidateSize();
  }

  public renderRounds(
    rounds: readonly EnrichedRound[],
    options: MapRenderOptions,
  ): MapRenderSummary {
    this.ensureInit();
    if (this.vectorsGroup === null || this.canvasRenderer === null) {
      return { shown: 0, total: rounds.length };
    }

    this.vectorsGroup.clearLayers();

    const visible =
      options.limit > 0 && rounds.length > options.limit
        ? rounds.slice(-options.limit)
        : rounds;
    this.lastVisibleRounds = visible;

    const renderer = this.canvasRenderer;

    for (const r of visible) {
      const color = roundColor(r);

      if (options.showLines && !r.isTimeout) {
        new Polyline(
          [
            [r.guessLat, r.guessLng],
            [r.roundLat, r.roundLng],
          ],
          {
            renderer,
            color,
            weight: 1.2,
            opacity: 0.45,
            interactive: false,
          },
        ).addTo(this.vectorsGroup);

        new CircleMarker([r.guessLat, r.guessLng], {
          renderer,
          radius: 2.5,
          color: palette.overlay2.hex,
          fillColor: palette.overlay2.hex,
          fillOpacity: 0.7,
          weight: 0,
          interactive: false,
        }).addTo(this.vectorsGroup);
      }

      new CircleMarker([r.roundLat, r.roundLng], {
        renderer,
        radius: r.isFiveK ? 5.5 : 4.5,
        color,
        fillColor: color,
        fillOpacity: 0.85,
        weight: 1,
      })
        .bindPopup(() => buildPopupElement(r))
        .addTo(this.vectorsGroup);
    }

    return { shown: visible.length, total: rounds.length };
  }

  public fitToVisible() {
    if (this.map === null || this.lastVisibleRounds.length === 0) return;

    const bounds = new LatLngBounds();
    for (const r of this.lastVisibleRounds) {
      bounds.extend([r.roundLat, r.roundLng]);
    }
    if (bounds.isValid()) {
      this.map.fitBounds(bounds, { padding: [30, 30], maxZoom: 8 });
    }
  }
}
