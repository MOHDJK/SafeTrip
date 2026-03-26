import { useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { motion } from "framer-motion";
import { Locate, Phone, Navigation } from "lucide-react";

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

const userIcon = new L.Icon({
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

interface NearbyPlace {
  id: string;
  name: string;
  lat: number;
  lon: number;
  type: string;
  phone?: string;
}

interface MapViewProps {
  lat: number;
  lng: number;
  places?: NearbyPlace[];
  className?: string;
}

const RecenterMap = ({ lat, lng }: { lat: number; lng: number }) => {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lng], map.getZoom());
  }, [lat, lng, map]);
  return null;
};

const LocateButton = ({ lat, lng }: { lat: number; lng: number }) => {
  const map = useMap();
  return (
    <motion.button
      whileTap={{ scale: 0.85 }}
      onClick={() => map.flyTo([lat, lng], 16, { duration: 0.8 })}
      className="absolute bottom-3 right-3 z-[1000] h-10 w-10 rounded-xl glass-card flex items-center justify-center shadow-lg"
    >
      <Locate className="h-4 w-4 text-primary" />
    </motion.button>
  );
};

const MapView = ({ lat, lng, places = [], className = "" }: MapViewProps) => {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className={`relative overflow-hidden rounded-2xl shadow-lg ${className}`}
    >
      <div className="absolute top-3 left-3 z-[1000] glass-card rounded-xl px-3 py-2 text-xs">
        <p className="font-semibold text-foreground">📍 Your Location</p>
        <p className="text-muted-foreground">{lat.toFixed(4)}, {lng.toFixed(4)}</p>
      </div>

      <MapContainer
        center={[lat, lng]}
        zoom={14}
        className={`h-64 w-full ${className}`}
        style={{ zIndex: 0 }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <RecenterMap lat={lat} lng={lng} />
        <LocateButton lat={lat} lng={lng} />
        <Marker position={[lat, lng]} icon={userIcon}>
          <Popup>You are here</Popup>
        </Marker>
        {places.map((place) => (
          <Marker key={place.id} position={[place.lat, place.lon]}>
            <Popup>
              <div className="min-w-[160px]">
                <strong className="block text-sm">{place.name}</strong>
                <span className="text-xs capitalize text-gray-500">{place.type}</span>
                <div className="flex gap-2 mt-2">
                  {place.phone && (
                    <a
                      href={`tel:${place.phone}`}
                      className="inline-flex items-center gap-1 text-xs text-blue-600 font-medium"
                    >
                      📞 Call
                    </a>
                  )}
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lon}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-blue-600 font-medium"
                  >
                    🧭 Directions
                  </a>
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </motion.div>
  );
};

export default MapView;
