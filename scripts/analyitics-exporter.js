// ==UserScript==
// @name         GeoGuessr Analytics JSON Exporter
// @namespace    https://www.geoguessr.com/
// @version      1.1.0
// @description  Export all GeoGuessr Analytics from IndexedDB as Json, resolves real map names
// @match        https://www.geoguessr.com/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(() => {
  "use strict";

  const DB_NAME = "gg-guess-history";
  const STORE_NAME = "games";
  const BTN_ID = "gg-analytics-export-btn";
  const MAP_CACHE_KEY = "gg_analytics_map_names_v1";
  const BATCH_SIZE = 25;
  const SINGLE_FETCH_CONCURRENCY = 5;

  const ANALYTICS_PATH_RE = /^\/(?:[a-z]{2}\/)?analytics(?:\/|$)/i;
  const HEX_ID_RE = /^[0-9a-f]{24}$/i;

  function loadMapCache() {
    try {
      const raw = localStorage.getItem(MAP_CACHE_KEY);
      if (!raw) return new Map();
      const parsed = JSON.parse(raw);
      return new Map(Object.entries(parsed));
    } catch {
      return new Map();
    }
  }

  function saveMapCache(map) {
    try {
      localStorage.setItem(MAP_CACHE_KEY, JSON.stringify(Object.fromEntries(map)));
    } catch {
      // Ignore quota error from localStore
    }
  }

  function openExistingDb() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME);

      req.onupgradeneeded = (event) => {
        if (event.oldVersion === 0) {
          req.transaction?.abort();
        }
      };

      req.onsuccess = () => resolve(req.result);
      req.onerror = () => {
        if (req.error?.name === "AbortError") {
          reject(new Error("Cache still not ready, await the loading of analyitics"));
          return;
        }
        reject(req.error ?? new Error("Impossible to open IndexedDB."));
      };
    });
  }

  async function readAllGames() {
    const db = await openExistingDb();
    try {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        throw new Error(`Store "${STORE_NAME}" not found in Database.`);
      }

      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readonly");
        const req = tx.objectStore(STORE_NAME).getAll();
        req.onsuccess = () => resolve(req.result ?? []);
        req.onerror = () => reject(req.error);
      });
    } finally {
      db.close();
    }
  }

  async function fetchMapsBatch(ids) {
    const res = await fetch("/api/maps/ids", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids }),
    });
    if (!res.ok) return [];
    const payload = await res.json();
    return Array.isArray(payload) ? payload : [];
  }

  async function fetchSingleMap(slug) {
    try {
      const res = await fetch(`/api/maps/${encodeURIComponent(slug)}`, {
        credentials: "include",
      });
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  }

  async function resolveMapNames(uniqueSlugs, onProgress) {
    const cache = loadMapCache();
    const missing = uniqueSlugs.filter((s) => s && !cache.has(s));

    if (missing.length === 0) return cache;

    const hexIds = missing.filter((s) => HEX_ID_RE.test(s));
    const namedSlugs = missing.filter((s) => !HEX_ID_RE.test(s));

    let done = 0;
    const total = missing.length;
    const bumpProgress = (n) => {
      done = Math.min(total, done + n);
      onProgress?.(done, total);
    };

    // 1) Block resolution for hexadecimal map IDs (community maps / duels)
    const unresolvedHex = [];
    for (let i = 0; i < hexIds.length; i += BATCH_SIZE) {
      const chunk = hexIds.slice(i, i + BATCH_SIZE);
      const foundInChunk = new Set();

      try {
        const maps = await fetchMapsBatch(chunk);
        for (const m of maps) {
          if (!m || typeof m.name !== "string") continue;
          if (m.id) {
            cache.set(m.id, m.name);
            foundInChunk.add(m.id);
          }
          if (m.slug) {
            cache.set(m.slug, m.name);
            foundInChunk.add(m.slug);
          }
        }
      } catch {
        // If the batch fails, try the fallback
      }

      for (const id of chunk) {
        if (!foundInChunk.has(id)) unresolvedHex.push(id);
      }
      bumpProgress(chunk.length - (chunk.length - foundInChunk.size));
    }

    // 2) Single resolution with limited concurrency for official slugs and fallback
    const singleQueue = [...namedSlugs, ...unresolvedHex];
    let cursor = 0;

    async function worker() {
      while (cursor < singleQueue.length) {
        const slug = singleQueue[cursor++];
        const m = await fetchSingleMap(slug);
        if (m && typeof m.name === "string") {
          cache.set(slug, m.name);
        }
        bumpProgress(1);
      }
    }

    const workers = Array.from(
      { length: Math.min(SINGLE_FETCH_CONCURRENCY, singleQueue.length) },
      () => worker()
    );
    await Promise.all(workers);

    saveMapCache(cache);
    return cache;
  }

  function downloadJson(data, filename) {
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function createButton() {
    const btn = document.createElement("button");
    btn.id = BTN_ID;
    btn.type = "button";
    btn.textContent = "Export Analytics JSON";

    Object.assign(btn.style, {
      position: "fixed",
      left: "20px",
      bottom: "20px",
      zIndex: "9",
      padding: "10px 16px",
      borderRadius: "10px",
      border: "1px solid #45475a",
      backgroundColor: "#1e1e2e",
      color: "#cba6f7",
      fontFamily: "system-ui, -apple-system, sans-serif",
      fontSize: "13px",
      fontWeight: "600",
      cursor: "pointer",
      boxShadow: "0 8px 24px rgba(17, 17, 27, 0.55)",
      transition: "border-color 0.15s ease, transform 0.15s ease, opacity 0.15s ease",
    });

    btn.addEventListener("mouseenter", () => {
      if (!btn.disabled) btn.style.borderColor = "#cba6f7";
    });
    btn.addEventListener("mouseleave", () => {
      btn.style.borderColor = "#45475a";
    });

    btn.addEventListener("click", async () => {
      const defaultLabel = "Export Analytics JSON";
      btn.disabled = true;
      btn.style.opacity = "0.75";
      btn.textContent = "Reading cache...";

      try {
        const games = await readAllGames();
        if (games.length === 0) {
          throw new Error("0 matches found (check if you are incognito).");
        }

        const uniqueSlugs = [...new Set(games.map((g) => g.mapSlug).filter(Boolean))];
        const mapNames = await resolveMapNames(uniqueSlugs, (done, total) => {
          btn.textContent = `Resolve map (${done}/${total})...`;
        });

        const rounds = games.flatMap((g) =>
          (g.rounds ?? []).map((r) => ({
            ...r,
            gameId: g.gameId,
            finishedAt: g.finishedAt,
            gameType: g.gameType,
            mapSlug: g.mapSlug,
            mapName: mapNames.get(g.mapSlug) ?? null,
            movementRestrictions: g.movementRestrictions,
          }))
        );

        if (rounds.length === 0) {
          throw new Error("0 guess founds.");
        }

        downloadJson(rounds, "geoguessr_analytics_guesses.json");
        btn.style.color = "#a6e3a1";
        btn.textContent = `Esportate ${rounds.length} guess (${mapNames.size} mappe)`;
      } catch (err) {
        console.error("[GeoGuessr Exporter]", err);
        btn.style.color = "#f38ba8";
        btn.textContent = err instanceof Error ? err.message : "Exporting error";
      } finally {
        btn.style.opacity = "1";
        setTimeout(() => {
          btn.disabled = false;
          btn.style.color = "#cba6f7";
          btn.textContent = defaultLabel;
        }, 3500);
      }
    });

    return btn;
  }

  function syncButtonVisibility() {
    const isAnalytics = ANALYTICS_PATH_RE.test(location.pathname);
    const existing = document.getElementById(BTN_ID);

    if (isAnalytics && !existing && document.body) {
      document.body.appendChild(createButton());
    } else if (!isAnalytics && existing) {
      existing.remove();
    }
  }

  const origPushState = history.pushState;
  history.pushState = function (...args) {
    const res = origPushState.apply(this, args);
    syncButtonVisibility();
    return res;
  };

  const origReplaceState = history.replaceState;
  history.replaceState = function (...args) {
    const res = origReplaceState.apply(this, args);
    syncButtonVisibility();
    return res;
  };

  window.addEventListener("popstate", syncButtonVisibility);
  syncButtonVisibility();
})();
