import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus, MapPin, Calendar, Image as ImageIcon, Compass, RefreshCw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { motion, AnimatePresence, useMotionValue, useTransform } from "framer-motion";
import { Skeleton } from "@/components/ui/skeleton";
import PageTransition from "@/components/PageTransition";
import TripDetails from "@/components/trips/TripDetails";
import SwipeableCard from "@/components/trips/SwipeableCard";

interface Trip {
  id: string;
  destination: string;
  start_date: string | null;
  end_date: string | null;
  budget: number | null;
  cover_image: string | null;
  created_at: string;
  user_id: string;
}

const TripPlanner = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null);
  const [showNewTrip, setShowNewTrip] = useState(false);
  const [editingTrip, setEditingTrip] = useState<Trip | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [form, setForm] = useState({ destination: "", start_date: "", end_date: "", budget: "", notes: "" });

  // Pull-to-refresh
  const pullY = useMotionValue(0);
  const pullOpacity = useTransform(pullY, [0, 80], [0, 1]);
  const pullRotation = useTransform(pullY, [0, 80], [0, 360]);

  const fetchTrips = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data } = await (supabase as any).from("trips").select("*").eq("user_id", user.id).order("created_at", { ascending: false });
    setTrips(data || []);
    setLoading(false);
  }, [user]);

  const handlePullRefresh = async () => {
    setRefreshing(true);
    await fetchTrips();
    setRefreshing(false);
    toast({ title: "Refreshed!" });
  };

  useEffect(() => { fetchTrips(); }, [fetchTrips]);

  const resetForm = () => {
    setForm({ destination: "", start_date: "", end_date: "", budget: "", notes: "" });
    setCoverFile(null);
    setCoverPreview(null);
  };

  const openEdit = (trip: Trip) => {
    setEditingTrip(trip);
    setForm({
      destination: trip.destination,
      start_date: trip.start_date || "",
      end_date: trip.end_date || "",
      budget: trip.budget?.toString() || "",
      notes: "",
    });
    setCoverPreview(trip.cover_image || null);
    setShowNewTrip(true);
  };

  const openNew = () => {
    setEditingTrip(null);
    resetForm();
    setShowNewTrip(true);
  };

  const handleCoverChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setCoverFile(file);
      setCoverPreview(URL.createObjectURL(file));
    }
  };

  const uploadCover = async (): Promise<string | null> => {
    if (!coverFile || !user) return null;
    const ext = coverFile.name.split(".").pop();
    const path = `${user.id}/${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("trip-images").upload(path, coverFile);
    if (error) { toast({ title: "Upload failed", description: error.message, variant: "destructive" }); return null; }
    const { data } = supabase.storage.from("trip-images").getPublicUrl(path);
    return data.publicUrl;
  };

  const saveTrip = async () => {
    if (!user || !form.destination) return;
    setSaving(true);
    let cover_image = editingTrip?.cover_image || null;
    if (coverFile) {
      const url = await uploadCover();
      if (url) cover_image = url;
    }

    if (editingTrip) {
      await (supabase as any).from("trips").update({
        destination: form.destination,
        start_date: form.start_date || null,
        end_date: form.end_date || null,
        budget: Number(form.budget) || 0,
        cover_image,
      }).eq("id", editingTrip.id);
      toast({ title: "Trip updated!" });
    } else {
      await (supabase as any).from("trips").insert({
        user_id: user.id,
        destination: form.destination,
        start_date: form.start_date || null,
        end_date: form.end_date || null,
        budget: Number(form.budget) || 0,
        cover_image,
      });
      toast({ title: "Trip created!" });
    }

    setSaving(false);
    setShowNewTrip(false);
    resetForm();
    setEditingTrip(null);
    fetchTrips();
  };

  const deleteTrip = async (id: string) => {
    await (supabase as any).from("trips").delete().eq("id", id);
    toast({ title: "Trip deleted" });
    fetchTrips();
  };

  const getStatusBadge = (trip: Trip) => {
    if (!trip.start_date) return { label: "Draft", color: "bg-muted text-muted-foreground" };
    const now = new Date();
    const start = new Date(trip.start_date);
    const end = trip.end_date ? new Date(trip.end_date) : null;
    if (end && now > end) return { label: "Completed", color: "bg-success/15 text-success" };
    if (now >= start && (!end || now <= end)) return { label: "Active", color: "bg-primary/15 text-primary" };
    return { label: "Upcoming", color: "bg-warning/15 text-warning" };
  };

  if (selectedTrip) {
    return <TripDetails trip={selectedTrip} onBack={() => { setSelectedTrip(null); fetchTrips(); }} />;
  }

  return (
    <PageTransition>
      <div className="pb-28 px-4 pt-6 max-w-lg mx-auto space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-foreground">My Trips</h1>
          <motion.button
            whileTap={{ scale: 0.85, rotate: 180 }}
            onClick={handlePullRefresh}
            disabled={refreshing}
            className="h-10 w-10 rounded-xl glass-card flex items-center justify-center"
          >
            <RefreshCw className={`h-4 w-4 text-muted-foreground ${refreshing ? "animate-spin" : ""}`} />
          </motion.button>
        </div>

        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="rounded-2xl overflow-hidden">
                <Skeleton className="h-36 w-full" />
                <div className="p-4 space-y-2 glass-card">
                  <Skeleton className="h-5 w-2/3" />
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-4 w-1/3" />
                </div>
              </div>
            ))}
          </div>
        ) : trips.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-16"
          >
            <motion.div
              animate={{ y: [0, -8, 0] }}
              transition={{ repeat: Infinity, duration: 2.5, ease: "easeInOut" }}
              className="mx-auto mb-4"
            >
              <div className="h-20 w-20 mx-auto rounded-3xl bg-primary/10 flex items-center justify-center">
                <Compass className="h-10 w-10 text-primary/50" />
              </div>
            </motion.div>
            <h3 className="text-lg font-semibold text-foreground mb-1">No trips yet</h3>
            <p className="text-sm text-muted-foreground mb-6 max-w-[250px] mx-auto">
              Start planning your next adventure by creating your first trip!
            </p>
            <Button onClick={openNew} className="rounded-xl px-6">
              <Plus className="h-4 w-4 mr-2" /> Create First Trip
            </Button>
          </motion.div>
        ) : (
          <div className="space-y-4">
            {/* Swipe hint */}
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-xs text-muted-foreground text-center"
            >
              ← Swipe to edit or delete →
            </motion.p>
            <AnimatePresence>
              {trips.map((trip, i) => {
                const status = getStatusBadge(trip);
                return (
                  <motion.div
                    key={trip.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -200 }}
                    transition={{ delay: i * 0.05 }}
                  >
                    <SwipeableCard
                      onEdit={() => openEdit(trip)}
                      onDelete={() => deleteTrip(trip.id)}
                      onClick={() => setSelectedTrip(trip)}
                    >
                      <Card className="glass-card rounded-2xl overflow-hidden group">
                        {/* Cover image */}
                        <div className="relative h-36 bg-muted overflow-hidden">
                          {trip.cover_image ? (
                            <img
                              src={trip.cover_image}
                              alt={trip.destination}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                              loading="lazy"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/10 to-primary/5">
                              <MapPin className="h-10 w-10 text-primary/30" />
                            </div>
                          )}
                          {/* Status badge */}
                          <span className={`absolute top-3 left-3 px-2.5 py-1 rounded-full text-xs font-semibold ${status.color} backdrop-blur-sm`}>
                            {status.label}
                          </span>
                        </div>
                        {/* Info */}
                        <CardContent className="p-4">
                          <h3 className="font-bold text-foreground text-lg flex items-center gap-2">
                            <MapPin className="h-4 w-4 text-primary" />
                            {trip.destination}
                          </h3>
                          {trip.start_date && (
                            <p className="text-sm text-muted-foreground flex items-center gap-1.5 mt-1">
                              <Calendar className="h-3.5 w-3.5" />
                              {format(new Date(trip.start_date), "MMM d")}
                              {trip.end_date && ` — ${format(new Date(trip.end_date), "MMM d, yyyy")}`}
                            </p>
                          )}
                          {trip.budget ? (
                            <p className="text-sm text-success font-semibold mt-1">Budget: ₹{Number(trip.budget).toLocaleString("en-IN")}</p>
                          ) : null}
                        </CardContent>
                      </Card>
                    </SwipeableCard>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}

        {/* FAB */}
        <motion.button
          whileTap={{ scale: 0.9 }}
          whileHover={{ scale: 1.05 }}
          onClick={openNew}
          className="fixed bottom-24 right-5 z-40 h-14 w-14 rounded-full bg-primary text-primary-foreground shadow-xl flex items-center justify-center shadow-primary/30"
        >
          <Plus className="h-6 w-6" />
        </motion.button>

        {/* Create / Edit dialog */}
        <Dialog open={showNewTrip} onOpenChange={(o) => { if (!o) { setShowNewTrip(false); setEditingTrip(null); resetForm(); } else setShowNewTrip(true); }}>
          <DialogContent className="glass-card rounded-2xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingTrip ? "Edit Trip" : "New Trip"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              {/* Cover preview */}
              <div>
                <Label>Cover Photo</Label>
                <label className="mt-1.5 flex h-32 cursor-pointer items-center justify-center rounded-xl border-2 border-dashed border-border hover:border-primary/50 transition-colors overflow-hidden">
                  {coverPreview ? (
                    <img src={coverPreview} alt="Cover" className="w-full h-full object-cover" />
                  ) : (
                    <div className="flex flex-col items-center text-muted-foreground">
                      <ImageIcon className="h-8 w-8 mb-1" />
                      <span className="text-xs">Tap to upload</span>
                    </div>
                  )}
                  <input type="file" accept="image/*" className="hidden" onChange={handleCoverChange} />
                </label>
              </div>
              <div>
                <Label>Destination</Label>
                <Input value={form.destination} onChange={e => setForm(p => ({ ...p, destination: e.target.value }))} placeholder="Goa, India" className="rounded-xl mt-1.5" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Start Date</Label>
                  <Input type="date" value={form.start_date} onChange={e => setForm(p => ({ ...p, start_date: e.target.value }))} className="rounded-xl mt-1.5" />
                </div>
                <div>
                  <Label>End Date</Label>
                  <Input type="date" value={form.end_date} onChange={e => setForm(p => ({ ...p, end_date: e.target.value }))} className="rounded-xl mt-1.5" />
                </div>
              </div>
              <div>
                <Label>Budget (₹)</Label>
                <Input type="number" value={form.budget} onChange={e => setForm(p => ({ ...p, budget: e.target.value }))} placeholder="25000" className="rounded-xl mt-1.5" />
              </div>
              <Button onClick={saveTrip} disabled={saving || !form.destination} className="w-full rounded-xl h-12 text-base">
                {saving ? "Saving..." : editingTrip ? "Update Trip" : "Create Trip"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </PageTransition>
  );
};

export default TripPlanner;
