import {
  MovementFlag,
  type CompassSector,
  type Continent,
  type MoveMode,
} from "../types/geoguessr";

const EARTH_RADIUS_KM = 6371.0088;
const DEG_TO_RAD = Math.PI / 180;
const regionNames = new Intl.DisplayNames(['en'], { type: 'region' });
export const SECTORS: readonly CompassSector[] = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];

/** Sferical distance calculator (haversine)*/
export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const dLat = (lat2 - lat1) * DEG_TO_RAD;
  const dLng = (lng2 - lng1) * DEG_TO_RAD;
  const rLat1 = lat1 * DEG_TO_RAD;
  const rLat2 = lat2 * DEG_TO_RAD;

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rLat1) * Math.cos(rLat2) * Math.sin(dLng / 2) ** 2;

  return 2 * EARTH_RADIUS_KM * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** Azimut in degrees [0, 360) from point 1 (location) towrards point 2 (guess) */
export function bearingDeg(
  fromLat: number,
  fromLng: number,
  toLat: number,
  toLng: number
): number {
  const lat1 = fromLat * DEG_TO_RAD;
  const lat2 = toLat * DEG_TO_RAD;
  const dLng = (toLng - fromLng) * DEG_TO_RAD;

  const y = Math.sin(dLng) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);

  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

export function bearingToSector(deg: number): CompassSector {
  const idx = Math.round(deg / 45) % 8;
  return SECTORS[idx];
}

export function decodeMoveMode(mask: number): MoveMode {
  if (mask === MovementFlag.None) return "Move";
  const isNmpz =
    (mask & MovementFlag.ForbidMoving) !== 0 &&
    (mask & MovementFlag.ForbidZooming) !== 0 &&
    (mask & MovementFlag.ForbidRotating) !== 0;
  if (isNmpz) return "NMPZ";
  if ((mask & MovementFlag.ForbidMoving) !== 0) return "NoMove";
  return "Other";
}

// ISO-3166-1 alpha-2 (+ "xk" for Kosovo) -> Continent lookup table.
// Transcontinental convention: ru, cy -> Europe; tr, kz, ge, am, az -> Asia.
const COUNTRY_TO_CONTINENT: Readonly<Record<string, Continent>> = {
  // Europe
  ad: "Europe", al: "Europe", at: "Europe", ax: "Europe", ba: "Europe",
  be: "Europe", bg: "Europe", by: "Europe", ch: "Europe", cy: "Europe",
  cz: "Europe", de: "Europe", dk: "Europe", ee: "Europe", es: "Europe",
  fi: "Europe", fo: "Europe", fr: "Europe", gb: "Europe", gg: "Europe",
  gi: "Europe", gr: "Europe", hr: "Europe", hu: "Europe", ie: "Europe",
  im: "Europe", is: "Europe", it: "Europe", je: "Europe", li: "Europe",
  lt: "Europe", lu: "Europe", lv: "Europe", mc: "Europe", md: "Europe",
  me: "Europe", mk: "Europe", mt: "Europe", nl: "Europe", no: "Europe",
  pl: "Europe", pt: "Europe", ro: "Europe", rs: "Europe", ru: "Europe",
  se: "Europe", si: "Europe", sj: "Europe", sk: "Europe", sm: "Europe",
  ua: "Europe", va: "Europe", xk: "Europe",

  // Asia
  ae: "Asia", af: "Asia", am: "Asia", az: "Asia", bd: "Asia",
  bh: "Asia", bn: "Asia", bt: "Asia", cc: "Asia", cn: "Asia",
  cx: "Asia", ge: "Asia", hk: "Asia", id: "Asia", il: "Asia",
  in: "Asia", io: "Asia", iq: "Asia", ir: "Asia", jo: "Asia",
  jp: "Asia", kg: "Asia", kh: "Asia", kp: "Asia", kr: "Asia",
  kw: "Asia", kz: "Asia", la: "Asia", lb: "Asia", lk: "Asia",
  mm: "Asia", mn: "Asia", mo: "Asia", mv: "Asia", my: "Asia",
  np: "Asia", om: "Asia", ph: "Asia", pk: "Asia", ps: "Asia",
  qa: "Asia", sa: "Asia", sg: "Asia", sy: "Asia", th: "Asia",
  tj: "Asia", tl: "Asia", tm: "Asia", tr: "Asia", tw: "Asia",
  uz: "Asia", vn: "Asia", ye: "Asia",

  // North America
  ag: "North America", ai: "North America", aw: "North America",
  bb: "North America", bl: "North America", bm: "North America",
  bq: "North America", bs: "North America", bz: "North America",
  ca: "North America", cr: "North America", cu: "North America",
  cw: "North America", dm: "North America", do: "North America",
  gd: "North America", gl: "North America", gp: "North America",
  gt: "North America", hn: "North America", ht: "North America",
  jm: "North America", kn: "North America", ky: "North America",
  lc: "North America", mf: "North America", mq: "North America",
  ms: "North America", mx: "North America", ni: "North America",
  pa: "North America", pm: "North America", pr: "North America",
  sv: "North America", sx: "North America", tc: "North America",
  tt: "North America", us: "North America", vc: "North America",
  vg: "North America", vi: "North America",

  // South America
  ar: "South America", bo: "South America", br: "South America",
  cl: "South America", co: "South America", ec: "South America",
  fk: "South America", gf: "South America", gy: "South America",
  pe: "South America", py: "South America", sr: "South America",
  uy: "South America", ve: "South America",

  // Africa
  ao: "Africa", bf: "Africa", bi: "Africa", bj: "Africa", bw: "Africa",
  cd: "Africa", cf: "Africa", cg: "Africa", ci: "Africa", cm: "Africa",
  cv: "Africa", dj: "Africa", dz: "Africa", eg: "Africa", eh: "Africa",
  er: "Africa", et: "Africa", ga: "Africa", gh: "Africa", gm: "Africa",
  gn: "Africa", gq: "Africa", gw: "Africa", ke: "Africa", km: "Africa",
  lr: "Africa", ls: "Africa", ly: "Africa", ma: "Africa", mg: "Africa",
  ml: "Africa", mr: "Africa", mu: "Africa", mw: "Africa", mz: "Africa",
  na: "Africa", ne: "Africa", ng: "Africa", re: "Africa", rw: "Africa",
  sc: "Africa", sd: "Africa", sh: "Africa", sl: "Africa", sn: "Africa",
  so: "Africa", ss: "Africa", st: "Africa", sz: "Africa", td: "Africa",
  tg: "Africa", tn: "Africa", tz: "Africa", ug: "Africa", yt: "Africa",
  za: "Africa", zm: "Africa", zw: "Africa",

  // Oceania
  as: "Oceania", au: "Oceania", ck: "Oceania", fj: "Oceania", fm: "Oceania",
  gu: "Oceania", ki: "Oceania", mh: "Oceania", mp: "Oceania", nc: "Oceania",
  nf: "Oceania", nr: "Oceania", nu: "Oceania", nz: "Oceania", pf: "Oceania",
  pg: "Oceania", pn: "Oceania", pw: "Oceania", sb: "Oceania", tk: "Oceania",
  to: "Oceania", tv: "Oceania", um: "Oceania", vu: "Oceania", wf: "Oceania",
  ws: "Oceania",

  // Antarctica
  aq: "Antarctica", bv: "Antarctica", gs: "Antarctica", hm: "Antarctica",
  tf: "Antarctica",
};

export function countryToContinent(code: string | null): Continent {
  if (!code) return "Other";
  return COUNTRY_TO_CONTINENT[code.toLowerCase()] ?? "Other";
}

export function countryCodeToName(code: string | null): string {
  if (!code) return "Other";
  try {
    return regionNames.of(code.trim().toUpperCase()) ?? code;
  } catch {
    return code;
  }
}

export function countryLabel(cc: string) {
  try {
    return `${regionNames.of(cc.trim().toUpperCase()) ?? cc.toUpperCase()}`;
  } catch {
    return cc.toUpperCase();
  }
}