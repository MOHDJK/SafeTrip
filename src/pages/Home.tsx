import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useLocation } from "@/hooks/useLocation";
import { fetchNearbyPlaces, NearbyPlace } from "@/services/overpassService";
import MapView from "@/components/MapView";
import PageTransition from "@/components/PageTransition";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import {
  Search, MapPin, Cloud, Hospital, Shield, Pill, UtensilsCrossed, Fuel,
  Play, Share2, Phone, Navigation, Calendar, ArrowRight
} from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Skeleton } from "@/components/ui/skeleton";

const categories = [
  { key: "all", label: "All", icon: MapPin },
  { key: "hospitals", label: "Hospitals", icon: Hospital },
  { key: "police", label: "Police", icon: Shield },
  { key: "pharmacy", label: "Pharmacy", icon: Pill },
  { key: "fuel", label: "Fuel", icon: Fuel },
  { key: "restaurants", label: "Food", icon: UtensilsCrossed },
];

interface ActiveTrip {
  id: string;
  destination: string;
  start_date: string | null;
  end_date: string | null;
  cover_image: string | null;
}

const Home = () => {
  const { user } = useAuth();
  const location = useLocation(true);
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [places, setPlaces] = useState<NearbyPlace[]>([]);
  const [search, setSearch] = useState("");
  const [activeTrip, setActiveTrip] = useState<ActiveTrip | null>(null);
  const [loadingTrip, setLoadingTrip] = useState(true);
  const [weather, setWeather] = useState<{ temp: string; desc: string } | null>(null);

  useEffect(() => {
    if (location.latitude && location.longitude) {
      const cat = selectedCategory === "all" ? "hospitals" : selectedCategory;
      fetchNearbyPlaces(location.latitude, location.longitude, cat).then(setPlaces);
    }
  }, [location.latitude, location.longitude, selectedCategory]);

  // Fetch active trip
  useEffect(() => {
    const fetchActiveTrip = async () => {
      if (!user) return;
      const now = new Date().toISOString().split("T")[0];
      const { data } = await (supabase as any)
        .from("trips")
        .select("id, destination, start_date, end_date, cover_image")
        .eq("user_id", user.id)
        .lte("start_date", now)
        .or(`end_date.gte.${now},end_date.is.null`)
        .order("start_date", { ascending: false })
        .limit(1);
      setActiveTrip(data?.[0] || null);
      setLoadingTrip(false);
    };
    fetchActiveTrip();
  }, [user]);

  // Simple weather from Open-Meteo (free, no API key)
  useEffect(() => {
    if (!location.latitude || !location.longitude) return;
    fetch(`https://api.open-meteo.com/v1/forecast?latitude=${location.latitude}&longitude=${location.longitude}&current_weather=true`)
      .then(r => r.json())
      .then(d => {
        if (d.current_weather) {
          const code = d.current_weather.weathercode;
          const desc = code <= 3 ? "Clear" : code <= 48 ? "Cloudy" : code <= 67 ? "Rainy" : code <= 77 ? "Snowy" : "Stormy";
          setWeather({ temp: `${Math.round(d.current_weather.temperature)}°C`, desc });
        }
      })
      .catch(() => {});
  }, [location.latitude, location.longitude]);

  const displayName = user?.user_metadata?.display_name || user?.email?.split("@")[0] || "Traveler";

  const quickActions = [
    { icon: Play, label: "Start Trip", color: "bg-primary/10 text-primary", onClick: () => navigate("/trips") },
    { icon: Share2, label: "Share Location", color: "bg-success/10 text-success", onClick: () => handleShareLocation() },
    { icon: Phone, label: "Nearby Help", color: "bg-destructive/10 text-destructive", onClick: () => { setSelectedCategory("police"); } },
    { icon: Navigation, label: "Explore", color: "bg-warning/10 text-warning", onClick: () => navigate("/explore") },
  ];

  const handleShareLocation = async () => {
    if (!location.latitude || !location.longitude) return;
    const text = `📍 My location: https://www.google.com/maps?q=${location.latitude},${location.longitude}`;
    if (navigator.share) {
      await navigator.share({ title: "My Location", text });
    } else {
      await navigator.clipboard.writeText(text);
    }
  };

  const isNight = () => {
    const hour = new Date().getHours();
    return hour < 6 || hour >= 20;
  };

  return (
    <PageTransition>
      <div className="pb-28 px-4 pt-6 max-w-lg mx-auto space-y-5">
        {/* Header */}
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }}>
          <h1 className="text-2xl font-bold text-foreground">Hello, {displayName} 👋</h1>
          <p className="text-sm text-muted-foreground">{format(new Date(), "EEEE, MMMM d, yyyy")}</p>
        </motion.div>

        {/* Search */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search cities or places..."
            className="pl-10 rounded-xl h-11 glass-card border-0"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </motion.div>

        {/* Night Safety Alert */}
        {isNight() && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <Card className="rounded-2xl border-warning/30 bg-warning/5">
              <CardContent className="flex items-center gap-3 p-3.5">
                <div className="h-10 w-10 rounded-xl bg-warning/15 flex items-center justify-center shrink-0">
                  <Shield className="h-5 w-5 text-warning" />
                </div>
                <div>
                  <p className="font-semibold text-sm text-foreground">Night Mode Active</p>
                  <p className="text-xs text-muted-foreground">Stay alert. Share your location with trusted contacts.</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Active Trip Widget */}
        {loadingTrip ? (
          <Skeleton className="h-24 rounded-2xl" />
        ) : activeTrip ? (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 }}>
            <Card
              className="glass-card rounded-2xl overflow-hidden cursor-pointer active:scale-[0.98] transition-transform"
              onClick={() => navigate("/trips")}
            >
              <CardContent className="p-0">
                <div className="flex items-center gap-3 p-4">
                  <div className="h-14 w-14 rounded-xl overflow-hidden shrink-0 bg-primary/10 flex items-center justify-center">
                    {activeTrip.cover_image ? (
                      <img src={activeTrip.cover_image} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <MapPin className="h-6 w-6 text-primary" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-primary/15 text-primary">ACTIVE</span>
                    </div>
                    <p className="font-bold text-foreground mt-0.5 truncate">{activeTrip.destination}</p>
                    {activeTrip.start_date && (
                      <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                        <Calendar className="h-3 w-3" />
                        {format(new Date(activeTrip.start_date), "MMM d")}
                        {activeTrip.end_date && ` — ${format(new Date(activeTrip.end_date), "MMM d")}`}
                      </p>
                    )}
                  </div>
                  <ArrowRight className="h-5 w-5 text-muted-foreground shrink-0" />
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ) : null}

        {/* Quick Actions */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <div className="grid grid-cols-4 gap-2">
            {quickActions.map((action, i) => (
              <motion.button
                key={action.label}
                whileTap={{ scale: 0.9 }}
                onClick={action.onClick}
                className="flex flex-col items-center gap-1.5 p-3 rounded-2xl glass-card hover:shadow-md transition-shadow"
              >
                <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${action.color}`}>
                  <action.icon className="h-5 w-5" />
                </div>
                <span className="text-[10px] font-medium text-foreground leading-tight text-center">{action.label}</span>
              </motion.button>
            ))}
          </div>
        </motion.div>

        {/* Weather */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
          <Card className="glass-card rounded-2xl overflow-hidden">
            <CardContent className="flex items-center gap-4 p-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                <Cloud className="h-7 w-7 text-primary" />
              </div>
              <div>
                <p className="font-semibold text-foreground">
                  {weather ? `${weather.temp} — ${weather.desc}` : "Loading weather..."}
                </p>
                <p className="text-xs text-muted-foreground">
                  {location.latitude ? `${location.latitude.toFixed(2)}, ${location.longitude?.toFixed(2)}` : "Detecting location..."}
                </p>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Category chips */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
          {categories.map((cat) => (
            <motion.button
              key={cat.key}
              whileTap={{ scale: 0.93 }}
              onClick={() => setSelectedCategory(cat.key)}
              className={cn(
                "flex items-center gap-1.5 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-medium transition-all duration-200",
                selectedCategory === cat.key
                  ? "bg-primary text-primary-foreground shadow-md shadow-primary/25"
                  : "glass-card text-foreground hover:shadow-md"
              )}
            >
              <cat.icon className="h-3.5 w-3.5" />
              {cat.label}
            </motion.button>
          ))}
        </motion.div>

        {/* Map */}
        {location.latitude && location.longitude ? (
          <MapView lat={location.latitude} lng={location.longitude} places={places} />
        ) : (
          <Card className="glass-card rounded-2xl">
            <CardContent className="p-8 text-center text-muted-foreground">
              {location.loading ? (
                <motion.div animate={{ opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1.5 }}>
                  Getting your location...
                </motion.div>
              ) : (
                location.error || "Location unavailable"
              )}
            </CardContent>
          </Card>
        )}

        {/* Around You */}
        <div>
          <h2 className="text-lg font-semibold text-foreground mb-3">Around You</h2>
          {places.length === 0 ? (
            <p className="text-sm text-muted-foreground">No places found nearby. Try a different category.</p>
          ) : (
            <div className="space-y-2.5">
              {places.slice(0, 6).map((place, i) => (
                <motion.div
                  key={place.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.05 * i }}
                >
                  <Card className="glass-card rounded-2xl hover:shadow-xl transition-shadow duration-300 cursor-pointer active:scale-[0.98]"
                    onClick={() => {
                      if (place.type === "police" || place.type === "hospitals") {
                        window.open(`https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lon}`, "_blank");
                      }
                    }}
                  >
                    <CardContent className="flex items-center gap-3 p-3.5">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                        <MapPin className="h-5 w-5 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm text-foreground truncate">{place.name}</p>
                        <p className="text-xs text-muted-foreground capitalize">{place.type}</p>
                      </div>
                      {(place.type === "police" || place.type === "hospitals") && (
                        <Navigation className="h-4 w-4 text-primary shrink-0" />
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </PageTransition>
  );
};

export default Home;
