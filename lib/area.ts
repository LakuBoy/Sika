// The area a map would show, worked out without downloading one (low-data mode).
export interface Area {
  south: number;
  west: number;
  north: number;
  east: number;
  center: [number, number];
}

// Web map arithmetic: at zoom z the world is 256 * 2^z pixels wide.
export function boundsAround([lat, lng]: [number, number], zoom: number, width: number, height: number): Area {
  const perPixel = 360 / (256 * 2 ** zoom);
  const dLng = (width / 2) * perPixel;
  const dLat = (height / 2) * perPixel * Math.cos((lat * Math.PI) / 180);
  return { south: lat - dLat, north: lat + dLat, west: lng - dLng, east: lng + dLng, center: [lat, lng] };
}

// The zoom at which a map this wide would show the area.
export const zoomFor = ({ west, east }: { west: number; east: number }, width: number) =>
  Math.round(Math.log2((width * 360) / (256 * (east - west))));

interface Target {
  center: [number, number];
  zoom?: number;
  bbox?: number[] | null; // south, north, west, east
}

// A search result may be one building or a whole district. The area stays between what the map
// would show at zoom 16 and at zoom 14, so the list is never empty or "too large".
export function boundsForView({ center, zoom = 15, bbox }: Target, width: number, height: number): Area {
  if (!bbox) return boundsAround(center, zoom, width, height);
  const [south, north, west, east] = bbox;
  const middle: [number, number] = [(south + north) / 2, (west + east) / 2];
  const least = boundsAround(middle, 16, width, height);
  const most = boundsAround(middle, 14, width, height);
  return {
    south: Math.max(Math.min(south, least.south), most.south),
    north: Math.min(Math.max(north, least.north), most.north),
    west: Math.max(Math.min(west, least.west), most.west),
    east: Math.min(Math.max(east, least.east), most.east),
    center: middle,
  };
}
