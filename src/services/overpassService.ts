export interface NearbyPlace {
  id: string;
  name: string;
  lat: number;
  lon: number;
  type: string;
  phone?: string;
}

const categoryMap: Record<string, string> = {
  hospitals: '["amenity"="hospital"]',
  police: '["amenity"="police"]',
  pharmacy: '["amenity"="pharmacy"]',
  restaurants: '["amenity"="restaurant"]',
  hotels: '["tourism"="hotel"]',
  transport: '["amenity"="bus_station"]',
  food: '["amenity"="restaurant"]',
  culture: '["tourism"="museum"]',
  fuel: '["amenity"="fuel"]',
};

export const fetchNearbyPlaces = async (
  lat: number,
  lon: number,
  category: string,
  radius = 3000
): Promise<NearbyPlace[]> => {
  const filter = categoryMap[category.toLowerCase()] || '["amenity"="hospital"]';
  const query = `[out:json][timeout:10];node${filter}(around:${radius},${lat},${lon});out body 20;`;

  try {
    const res = await fetch("https://overpass-api.de/api/interpreter", {
      method: "POST",
      body: `data=${encodeURIComponent(query)}`,
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
    });
    const data = await res.json();
    return (data.elements || []).map((el: any) => ({
      id: String(el.id),
      name: el.tags?.name || el.tags?.amenity || el.tags?.tourism || "Unknown",
      lat: el.lat,
      lon: el.lon,
      type: category,
      phone: el.tags?.phone || el.tags?.["contact:phone"] || undefined,
    }));
  } catch {
    return [];
  }
};
