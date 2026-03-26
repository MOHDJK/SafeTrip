import { useState, useEffect } from "react";
import { useLocation } from "@/hooks/useLocation";
import { fetchNearbyPlaces, NearbyPlace } from "@/services/overpassService";
import MapView from "@/components/MapView";
import PageTransition from "@/components/PageTransition";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Search, UtensilsCrossed, Landmark, Pill, Hospital, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

const categories = [
  { key: "food", label: "Food", icon: UtensilsCrossed },
  { key: "culture", label: "Culture", icon: Landmark },
  { key: "pharmacy", label: "Pharmacy", icon: Pill },
  { key: "hospitals", label: "Hospital", icon: Hospital },
];

const Explore = () => {
  const location = useLocation(false);
  const [selectedCategory, setSelectedCategory] = useState("food");
  const [places, setPlaces] = useState<NearbyPlace[]>([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (location.latitude && location.longitude) {
      fetchNearbyPlaces(location.latitude, location.longitude, selectedCategory).then(setPlaces);
    }
  }, [location.latitude, location.longitude, selectedCategory]);

  const filtered = search
    ? places.filter(p => p.name.toLowerCase().includes(search.toLowerCase()))
    : places;

  return (
    <PageTransition>
      <div className="pb-28 px-4 pt-6 max-w-lg mx-auto space-y-5">
        <h1 className="text-2xl font-bold text-foreground">Explore</h1>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search places..." className="pl-10 rounded-xl h-11 glass-card border-0" value={search} onChange={e => setSearch(e.target.value)} />
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
          {categories.map(cat => (
            <motion.button
              key={cat.key}
              whileTap={{ scale: 0.93 }}
              onClick={() => setSelectedCategory(cat.key)}
              className={cn(
                "flex items-center gap-1.5 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-medium transition-all duration-200",
                selectedCategory === cat.key ? "bg-primary text-primary-foreground shadow-md shadow-primary/25" : "glass-card text-foreground hover:shadow-md"
              )}
            >
              <cat.icon className="h-3.5 w-3.5" />
              {cat.label}
            </motion.button>
          ))}
        </div>

        {location.latitude && location.longitude && (
          <MapView lat={location.latitude} lng={location.longitude} places={filtered} className="h-48" />
        )}

        <div className="space-y-2.5">
          {filtered.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">No places found. Try a different category.</p>
          ) : (
            filtered.map((place, i) => (
              <motion.div
                key={place.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 * i }}
              >
                <Card className="glass-card rounded-2xl hover:shadow-xl transition-shadow duration-300">
                  <CardContent className="flex items-center gap-3 p-3.5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                      <MapPin className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium text-sm text-foreground">{place.name}</p>
                      <p className="text-xs text-muted-foreground capitalize">{place.type}</p>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))
          )}
        </div>
      </div>
    </PageTransition>
  );
};

export default Explore;
