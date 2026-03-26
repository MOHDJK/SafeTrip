import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Plus, CheckCircle, Circle, MapPin, Calendar, Wallet, Trash2, Edit2, Image as ImageIcon, FileText, Shield, Camera, Locate } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format, differenceInDays } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import PageTransition from "@/components/PageTransition";
import PhotoLightbox from "./PhotoLightbox";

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

interface TripDetailsProps {
  trip: Trip;
  onBack: () => void;
}

const TripDetails = ({ trip, onBack }: TripDetailsProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [stops, setStops] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [photos, setPhotos] = useState<any[]>([]);
  const [notes, setNotes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [showAddStop, setShowAddStop] = useState(false);
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [showAddNote, setShowAddNote] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [newStop, setNewStop] = useState({ name: "", date: "", notes: "" });
  const [editingStop, setEditingStop] = useState<any>(null);
  const [newExpense, setNewExpense] = useState({ description: "", amount: "", category: "food" });
  const [editingExpense, setEditingExpense] = useState<any>(null);
  const [newNote, setNewNote] = useState({ title: "", content: "" });

  // Photo lightbox
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  const fetchAll = async () => {
    setLoading(true);
    const [stopsRes, expensesRes, photosRes, notesRes] = await Promise.all([
      (supabase as any).from("trip_stops").select("*").eq("trip_id", trip.id).order("date"),
      (supabase as any).from("trip_expenses").select("*").eq("trip_id", trip.id).order("created_at"),
      (supabase as any).from("trip_photos").select("*").eq("trip_id", trip.id).order("created_at", { ascending: false }),
      (supabase as any).from("trip_notes").select("*").eq("trip_id", trip.id).order("created_at", { ascending: false }),
    ]);
    setStops(stopsRes.data || []);
    setExpenses(expensesRes.data || []);
    setPhotos(photosRes.data || []);
    setNotes(notesRes.data || []);
    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, [trip.id]);

  const totalSpent = expenses.reduce((s: number, e: any) => s + Number(e.amount), 0);
  const completedStops = stops.filter((s: any) => s.completed).length;
  const formatINR = (amount: number) => `₹${amount.toLocaleString("en-IN")}`;
  const budgetPercent = trip.budget ? Math.min((totalSpent / Number(trip.budget)) * 100, 100) : 0;

  const toggleStop = async (stop: any) => {
    await (supabase as any).from("trip_stops").update({ completed: !stop.completed }).eq("id", stop.id);
    fetchAll();
  };

  const openEditStop = (stop: any) => {
    setEditingStop(stop);
    setNewStop({ name: stop.name, date: stop.date || "", notes: stop.notes || "" });
    setShowAddStop(true);
  };

  const saveStop = async () => {
    if (!user || !newStop.name) return;
    if (editingStop) {
      await (supabase as any).from("trip_stops").update({
        name: newStop.name, date: newStop.date || null, notes: newStop.notes,
      }).eq("id", editingStop.id);
    } else {
      await (supabase as any).from("trip_stops").insert({
        trip_id: trip.id, user_id: user.id,
        name: newStop.name, date: newStop.date || null, notes: newStop.notes,
      });
    }
    setNewStop({ name: "", date: "", notes: "" });
    setEditingStop(null);
    setShowAddStop(false);
    fetchAll();
  };

  const deleteStop = async (id: string) => {
    await (supabase as any).from("trip_stops").delete().eq("id", id);
    fetchAll();
  };

  const openEditExpense = (exp: any) => {
    setEditingExpense(exp);
    setNewExpense({ description: exp.description, amount: String(exp.amount), category: exp.category || "food" });
    setShowAddExpense(true);
  };

  const saveExpense = async () => {
    if (!user || !newExpense.description) return;
    if (editingExpense) {
      await (supabase as any).from("trip_expenses").update({
        description: newExpense.description, amount: Number(newExpense.amount) || 0, category: newExpense.category,
      }).eq("id", editingExpense.id);
    } else {
      await (supabase as any).from("trip_expenses").insert({
        trip_id: trip.id, user_id: user.id,
        description: newExpense.description, amount: Number(newExpense.amount) || 0, category: newExpense.category,
      });
    }
    setNewExpense({ description: "", amount: "", category: "food" });
    setEditingExpense(null);
    setShowAddExpense(false);
    fetchAll();
  };

  const deleteExpense = async (id: string) => {
    await (supabase as any).from("trip_expenses").delete().eq("id", id);
    fetchAll();
  };

  const addNote = async () => {
    if (!user || !newNote.title) return;
    await (supabase as any).from("trip_notes").insert({
      trip_id: trip.id, user_id: user.id,
      title: newNote.title, content: newNote.content,
    });
    setNewNote({ title: "", content: "" });
    setShowAddNote(false);
    fetchAll();
  };

  const deleteNote = async (id: string) => {
    await (supabase as any).from("trip_notes").delete().eq("id", id);
    fetchAll();
  };

  // Multi-photo upload
  const uploadPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0 || !user) return;
    setUploading(true);
    let uploaded = 0;

    for (const file of Array.from(files)) {
      const ext = file.name.split(".").pop();
      const path = `${user.id}/${trip.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error } = await supabase.storage.from("trip-images").upload(path, file);
      if (error) continue;
      const { data } = supabase.storage.from("trip-images").getPublicUrl(path);
      await (supabase as any).from("trip_photos").insert({
        trip_id: trip.id, user_id: user.id, url: data.publicUrl,
      });
      uploaded++;
    }

    setUploading(false);
    toast({ title: `${uploaded} photo${uploaded !== 1 ? "s" : ""} uploaded!` });
    fetchAll();
  };

  const deletePhoto = async (photo: any) => {
    await (supabase as any).from("trip_photos").delete().eq("id", photo.id);
    fetchAll();
  };

  return (
    <PageTransition>
      <div className="pb-28 px-4 pt-4 max-w-lg mx-auto space-y-4">
        {/* Header */}
        <div className="flex items-center gap-3">
          <motion.button whileTap={{ scale: 0.85 }} onClick={onBack} className="h-10 w-10 rounded-xl glass-card flex items-center justify-center shrink-0">
            <ArrowLeft className="h-5 w-5" />
          </motion.button>
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-foreground truncate">{trip.destination}</h1>
            {trip.start_date && (
              <p className="text-xs text-muted-foreground">
                {format(new Date(trip.start_date), "MMM d")}
                {trip.end_date && ` — ${format(new Date(trip.end_date), "MMM d, yyyy")}`}
                {trip.end_date && trip.start_date && ` · ${differenceInDays(new Date(trip.end_date), new Date(trip.start_date))} days`}
              </p>
            )}
          </div>
        </div>

        {/* Cover */}
        {trip.cover_image && (
          <div className="rounded-2xl overflow-hidden h-40">
            <img src={trip.cover_image} alt={trip.destination} className="w-full h-full object-cover" loading="lazy" />
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3">
          <Card className="glass-card rounded-2xl">
            <CardContent className="p-3 flex items-center gap-2">
              <div className="h-9 w-9 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                <CheckCircle className="h-4 w-4 text-primary" />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">Stops</p>
                <p className="font-bold text-foreground">{completedStops}/{stops.length}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="glass-card rounded-2xl">
            <CardContent className="p-3">
              <div className="flex items-center gap-2">
                <div className="h-9 w-9 rounded-xl bg-success/10 flex items-center justify-center shrink-0">
                  <Wallet className="h-4 w-4 text-success" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">Spent</p>
                  <p className="font-bold text-foreground text-sm">{formatINR(totalSpent)}<span className="text-muted-foreground font-normal text-xs">/{formatINR(Number(trip.budget || 0))}</span></p>
                </div>
              </div>
              {trip.budget && (
                <div className="mt-2 h-1.5 rounded-full bg-muted overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${budgetPercent}%` }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                    className={`h-full rounded-full ${budgetPercent > 90 ? "bg-destructive" : budgetPercent > 70 ? "bg-warning" : "bg-success"}`}
                  />
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="overview" className="w-full">
          <TabsList className="w-full glass-card rounded-xl h-11">
            <TabsTrigger value="overview" className="rounded-lg flex-1 text-xs">Overview</TabsTrigger>
            <TabsTrigger value="photos" className="rounded-lg flex-1 text-xs">Photos</TabsTrigger>
            <TabsTrigger value="notes" className="rounded-lg flex-1 text-xs">Notes</TabsTrigger>
            <TabsTrigger value="safety" className="rounded-lg flex-1 text-xs">Safety</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-4 mt-4">
            {/* Itinerary */}
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-foreground">Itinerary</h3>
              <Button size="sm" variant="outline" className="rounded-xl h-9" onClick={() => { setEditingStop(null); setNewStop({ name: "", date: "", notes: "" }); setShowAddStop(true); }}>
                <Plus className="h-3 w-3 mr-1" /> Add
              </Button>
            </div>
            {loading ? (
              <div className="space-y-2">{[1, 2].map(i => <Skeleton key={i} className="h-16 rounded-2xl" />)}</div>
            ) : stops.length === 0 ? (
              <div className="text-center py-8">
                <div className="h-14 w-14 mx-auto rounded-2xl bg-primary/10 flex items-center justify-center mb-3">
                  <MapPin className="h-6 w-6 text-primary/40" />
                </div>
                <p className="text-sm text-muted-foreground">No stops planned yet</p>
                <p className="text-xs text-muted-foreground/60 mt-1">Add your first destination stop</p>
              </div>
            ) : (
              <div className="space-y-2">
                {stops.map((stop: any, i: number) => (
                  <motion.div key={stop.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.03 * i }}>
                    <Card className="glass-card rounded-2xl active:scale-[0.98] transition-transform">
                      <CardContent className="flex items-center gap-3 p-3">
                        <motion.button whileTap={{ scale: 0.8 }} onClick={() => toggleStop(stop)} className="shrink-0">
                          {stop.completed ? <CheckCircle className="h-5 w-5 text-success" /> : <Circle className="h-5 w-5 text-muted-foreground" />}
                        </motion.button>
                        <div className="flex-1 min-w-0">
                          <p className={`font-medium text-sm truncate ${stop.completed ? "line-through text-muted-foreground" : "text-foreground"}`}>{stop.name}</p>
                          {stop.date && <p className="text-xs text-muted-foreground">{format(new Date(stop.date), "MMM d, yyyy")}</p>}
                        </div>
                        <div className="flex gap-1 shrink-0">
                          <motion.button whileTap={{ scale: 0.8 }} onClick={() => openEditStop(stop)} className="h-8 w-8 rounded-lg hover:bg-muted flex items-center justify-center">
                            <Edit2 className="h-3.5 w-3.5 text-muted-foreground" />
                          </motion.button>
                          <motion.button whileTap={{ scale: 0.8 }} onClick={() => deleteStop(stop.id)} className="h-8 w-8 rounded-lg hover:bg-destructive/10 flex items-center justify-center">
                            <Trash2 className="h-3.5 w-3.5 text-destructive/70" />
                          </motion.button>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            )}

            {/* Expenses */}
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-foreground">Expenses</h3>
              <Button size="sm" variant="outline" className="rounded-xl h-9" onClick={() => { setEditingExpense(null); setNewExpense({ description: "", amount: "", category: "food" }); setShowAddExpense(true); }}>
                <Plus className="h-3 w-3 mr-1" /> Add
              </Button>
            </div>
            {expenses.length === 0 ? (
              <div className="text-center py-8">
                <div className="h-14 w-14 mx-auto rounded-2xl bg-success/10 flex items-center justify-center mb-3">
                  <Wallet className="h-6 w-6 text-success/40" />
                </div>
                <p className="text-sm text-muted-foreground">No expenses tracked yet</p>
                <p className="text-xs text-muted-foreground/60 mt-1">Start tracking your spending</p>
              </div>
            ) : (
              <div className="space-y-2">
                {expenses.map((exp: any, i: number) => (
                  <motion.div key={exp.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.03 * i }}>
                    <Card className="glass-card rounded-2xl active:scale-[0.98] transition-transform">
                      <CardContent className="flex items-center justify-between p-3">
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm text-foreground truncate">{exp.description}</p>
                          <p className="text-xs text-muted-foreground capitalize">{exp.category}</p>
                        </div>
                        <span className="font-semibold text-sm text-success mr-2 shrink-0">{formatINR(Number(exp.amount))}</span>
                        <div className="flex gap-1 shrink-0">
                          <motion.button whileTap={{ scale: 0.8 }} onClick={() => openEditExpense(exp)} className="h-8 w-8 rounded-lg hover:bg-muted flex items-center justify-center">
                            <Edit2 className="h-3.5 w-3.5 text-muted-foreground" />
                          </motion.button>
                          <motion.button whileTap={{ scale: 0.8 }} onClick={() => deleteExpense(exp.id)} className="h-8 w-8 rounded-lg hover:bg-destructive/10 flex items-center justify-center">
                            <Trash2 className="h-3.5 w-3.5 text-destructive/70" />
                          </motion.button>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Photos Tab */}
          <TabsContent value="photos" className="mt-4 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-foreground">Photos ({photos.length})</h3>
              <label>
                <Button size="sm" variant="outline" className="rounded-xl h-9 cursor-pointer" asChild>
                  <span><Camera className="h-3 w-3 mr-1" /> {uploading ? "Uploading..." : "Upload"}</span>
                </Button>
                <input type="file" accept="image/*" multiple className="hidden" onChange={uploadPhotos} disabled={uploading} />
              </label>
            </div>
            {photos.length === 0 ? (
              <div className="text-center py-12">
                <motion.div
                  animate={{ y: [0, -5, 0] }}
                  transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
                >
                  <div className="h-16 w-16 mx-auto rounded-2xl bg-primary/10 flex items-center justify-center mb-3">
                    <Camera className="h-8 w-8 text-primary/40" />
                  </div>
                </motion.div>
                <p className="text-sm font-medium text-foreground">No photos yet</p>
                <p className="text-xs text-muted-foreground mt-1 max-w-[200px] mx-auto">Capture your travel memories by uploading photos</p>
                <label className="mt-4 inline-block">
                  <Button size="sm" className="rounded-xl cursor-pointer" asChild>
                    <span><Camera className="h-3.5 w-3.5 mr-1.5" /> Upload Photos</span>
                  </Button>
                  <input type="file" accept="image/*" multiple className="hidden" onChange={uploadPhotos} disabled={uploading} />
                </label>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-1.5">
                {photos.map((photo: any, i: number) => (
                  <motion.div
                    key={photo.id}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.03 * i }}
                    className="relative aspect-square group cursor-pointer"
                    onClick={() => { setLightboxIndex(i); setLightboxOpen(true); }}
                  >
                    <img
                      src={photo.url}
                      alt=""
                      className="w-full h-full object-cover rounded-xl active:scale-95 transition-transform"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-foreground/0 group-hover:bg-foreground/10 rounded-xl transition-colors" />
                  </motion.div>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Notes Tab */}
          <TabsContent value="notes" className="mt-4 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-foreground">Notes ({notes.length})</h3>
              <Button size="sm" variant="outline" className="rounded-xl h-9" onClick={() => setShowAddNote(true)}>
                <Plus className="h-3 w-3 mr-1" /> Quick Add
              </Button>
            </div>
            {notes.length === 0 ? (
              <div className="text-center py-12">
                <motion.div
                  animate={{ y: [0, -5, 0] }}
                  transition={{ repeat: Infinity, duration: 2.5, ease: "easeInOut" }}
                >
                  <div className="h-16 w-16 mx-auto rounded-2xl bg-primary/10 flex items-center justify-center mb-3">
                    <FileText className="h-8 w-8 text-primary/40" />
                  </div>
                </motion.div>
                <p className="text-sm font-medium text-foreground">No notes yet</p>
                <p className="text-xs text-muted-foreground mt-1 max-w-[200px] mx-auto">Jot down your travel thoughts and memories</p>
                <Button size="sm" className="rounded-xl mt-4" onClick={() => setShowAddNote(true)}>
                  <Plus className="h-3.5 w-3.5 mr-1.5" /> Add First Note
                </Button>
              </div>
            ) : (
              <div className="relative">
                {/* Timeline line */}
                <div className="absolute left-4 top-0 bottom-0 w-px bg-border" />
                <div className="space-y-4">
                  {notes.map((note: any, i: number) => (
                    <motion.div key={note.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 * i }} className="relative pl-10">
                      <div className="absolute left-2.5 top-3 h-3 w-3 rounded-full bg-primary border-2 border-background" />
                      <Card className="glass-card rounded-2xl active:scale-[0.98] transition-transform">
                        <CardContent className="p-3">
                          <div className="flex items-start justify-between">
                            <div className="min-w-0 flex-1">
                              <p className="font-semibold text-sm text-foreground">{note.title}</p>
                              {note.content && <p className="text-xs text-muted-foreground mt-1 whitespace-pre-wrap line-clamp-3">{note.content}</p>}
                              <p className="text-xs text-muted-foreground/60 mt-2">{format(new Date(note.created_at), "MMM d, h:mm a")}</p>
                            </div>
                            <motion.button whileTap={{ scale: 0.8 }} onClick={() => deleteNote(note.id)} className="shrink-0 ml-2">
                              <Trash2 className="h-3.5 w-3.5 text-destructive/60" />
                            </motion.button>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}
          </TabsContent>

          {/* Safety Tab */}
          <TabsContent value="safety" className="mt-4 space-y-4">
            <div className="text-center py-6">
              <div className="h-16 w-16 mx-auto rounded-2xl bg-primary/10 flex items-center justify-center mb-3">
                <Shield className="h-8 w-8 text-primary/40" />
              </div>
              <h3 className="font-semibold text-foreground">Safety Tips</h3>
              <p className="text-sm text-muted-foreground mt-1">Stay safe during your trip to {trip.destination}</p>
            </div>
            <div className="space-y-2">
              {["Share your live location with a trusted contact", "Keep digital copies of your documents", "Register with your embassy if traveling abroad", "Save local emergency numbers", "Carry a portable charger at all times"].map((tip, i) => (
                <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 * i }}>
                  <Card className="glass-card rounded-2xl active:scale-[0.98] transition-transform">
                    <CardContent className="p-3 flex items-center gap-3">
                      <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center text-xs font-bold text-primary shrink-0">{i + 1}</div>
                      <p className="text-sm text-foreground">{tip}</p>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </TabsContent>
        </Tabs>

        {/* Photo Lightbox */}
        <PhotoLightbox
          photos={photos}
          initialIndex={lightboxIndex}
          open={lightboxOpen}
          onClose={() => setLightboxOpen(false)}
          onDelete={deletePhoto}
        />

        {/* Add/Edit Stop Dialog */}
        <Dialog open={showAddStop} onOpenChange={(o) => { if (!o) { setShowAddStop(false); setEditingStop(null); setNewStop({ name: "", date: "", notes: "" }); } else setShowAddStop(true); }}>
          <DialogContent className="glass-card rounded-2xl">
            <DialogHeader><DialogTitle>{editingStop ? "Edit Stop" : "Add Stop"}</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label>Name</Label><Input value={newStop.name} onChange={e => setNewStop(p => ({ ...p, name: e.target.value }))} placeholder="Gateway of India" className="rounded-xl mt-1.5 h-11" /></div>
              <div><Label>Date</Label><Input type="date" value={newStop.date} onChange={e => setNewStop(p => ({ ...p, date: e.target.value }))} className="rounded-xl mt-1.5 h-11" /></div>
              <div><Label>Notes</Label><Input value={newStop.notes} onChange={e => setNewStop(p => ({ ...p, notes: e.target.value }))} placeholder="Optional notes" className="rounded-xl mt-1.5 h-11" /></div>
              <Button onClick={saveStop} className="w-full rounded-xl h-11">{editingStop ? "Update Stop" : "Add Stop"}</Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Add/Edit Expense Dialog */}
        <Dialog open={showAddExpense} onOpenChange={(o) => { if (!o) { setShowAddExpense(false); setEditingExpense(null); setNewExpense({ description: "", amount: "", category: "food" }); } else setShowAddExpense(true); }}>
          <DialogContent className="glass-card rounded-2xl">
            <DialogHeader><DialogTitle>{editingExpense ? "Edit Expense" : "Add Expense"}</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label>Description</Label><Input value={newExpense.description} onChange={e => setNewExpense(p => ({ ...p, description: e.target.value }))} placeholder="Dinner" className="rounded-xl mt-1.5 h-11" /></div>
              <div><Label>Amount (₹)</Label><Input type="number" value={newExpense.amount} onChange={e => setNewExpense(p => ({ ...p, amount: e.target.value }))} placeholder="500" className="rounded-xl mt-1.5 h-11" /></div>
              <div><Label>Category</Label><Input value={newExpense.category} onChange={e => setNewExpense(p => ({ ...p, category: e.target.value }))} placeholder="food" className="rounded-xl mt-1.5 h-11" /></div>
              <Button onClick={saveExpense} className="w-full rounded-xl h-11">{editingExpense ? "Update Expense" : "Add Expense"}</Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Add Note Dialog */}
        <Dialog open={showAddNote} onOpenChange={setShowAddNote}>
          <DialogContent className="glass-card rounded-2xl">
            <DialogHeader><DialogTitle>Add Note</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label>Title</Label><Input value={newNote.title} onChange={e => setNewNote(p => ({ ...p, title: e.target.value }))} placeholder="Day 1 highlights" className="rounded-xl mt-1.5 h-11" /></div>
              <div><Label>Content</Label><Textarea value={newNote.content} onChange={e => setNewNote(p => ({ ...p, content: e.target.value }))} placeholder="Write your notes..." className="rounded-xl mt-1.5" rows={4} /></div>
              <Button onClick={addNote} className="w-full rounded-xl h-11">Add Note</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </PageTransition>
  );
};

export default TripDetails;
