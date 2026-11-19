import { MovementFlag, type CompassSector, type MoveMode } from "../types/geoguessr";

const EARTH_RADIUS_KM = 6371.0088;
const DEG_TO_RAD = Math.PI / 180;
const SECTORS: readonly CompassSector[] = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"];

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
