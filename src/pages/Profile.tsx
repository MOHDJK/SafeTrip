import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from "@/components/ui/dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { User, LogOut, Plus, Trash2, Phone, MapPin, Heart, Droplets, AlertTriangle, CheckCircle2, Circle, Settings, GripVertical } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";
import { motion } from "framer-motion";
import PageTransition from "@/components/PageTransition";

const emergencyChecklist = [
  { key: "contacts", label: "Add emergency contacts", check: (data: any) => data.contacts?.length > 0 },
  { key: "medical", label: "Add blood group", check: (data: any) => !!data.profile?.blood_group },
  { key: "allergies", label: "Add allergy info", check: (data: any) => !!data.profile?.allergies },
  { key: "message", label: "Set emergency message", check: (data: any) => !!data.profile?.emergency_message },
];

const Profile = () => {
  const { user, signOut } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<any>(null);
  const [trips, setTrips] = useState<any[]>([]);
  const [contacts, setContacts] = useState<any[]>([]);
  const [showAddContact, setShowAddContact] = useState(false);
  const [newContact, setNewContact] = useState({ name: "", phone: "", relation: "" });
  const [editingProfile, setEditingProfile] = useState(false);
  const [editName, setEditName] = useState("");
  const [editBio, setEditBio] = useState("");
  const [showMedical, setShowMedical] = useState(false);
  const [medicalForm, setMedicalForm] = useState({ blood_group: "", allergies: "", medical_notes: "" });

  const fetchData = async () => {
    if (!user) return;
    const [profileRes, tripsRes, contactsRes] = await Promise.all([
      (supabase as any).from("profiles").select("*").eq("user_id", user.id).single(),
      (supabase as any).from("trips").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
      (supabase as any).from("emergency_contacts").select("*").eq("user_id", user.id).order("created_at"),
    ]);
    setProfile(profileRes.data);
    setTrips(tripsRes.data || []);
    setContacts(contactsRes.data || []);
    if (profileRes.data) {
      setEditName(profileRes.data.display_name);
      setEditBio(profileRes.data.bio || "");
      setMedicalForm({
        blood_group: profileRes.data.blood_group || "",
        allergies: profileRes.data.allergies || "",
        medical_notes: profileRes.data.medical_notes || "",
      });
    }
  };

  useEffect(() => { fetchData(); }, [user]);

  const updateProfile = async () => {
    if (!user) return;
    await (supabase as any).from("profiles").update({ display_name: editName, bio: editBio }).eq("user_id", user.id);
    setEditingProfile(false);
    fetchData();
    toast({ title: "Profile updated!" });
  };

  const saveMedicalInfo = async () => {
    if (!user) return;
    await (supabase as any).from("profiles").update(medicalForm).eq("user_id", user.id);
    setShowMedical(false);
    fetchData();
    toast({ title: "Medical info saved!" });
  };

  const addContact = async () => {
    if (!user || !newContact.name || !newContact.phone) return;
    await (supabase as any).from("emergency_contacts").insert({ user_id: user.id, ...newContact });
    setNewContact({ name: "", phone: "", relation: "" });
    setShowAddContact(false);
    fetchData();
    toast({ title: "Contact added!" });
  };

  const deleteContact = async (id: string) => {
    await (supabase as any).from("emergency_contacts").delete().eq("id", id);
    fetchData();
    toast({ title: "Contact removed" });
  };

  const handleLogout = async () => {
    await signOut();
    navigate("/login");
  };

  const initials = (profile?.display_name || user?.email || "U").slice(0, 2).toUpperCase();

  const checklistData = { contacts, profile };
  const completedChecks = emergencyChecklist.filter(c => c.check(checklistData)).length;
  const checklistPercent = Math.round((completedChecks / emergencyChecklist.length) * 100);

  return (
    <PageTransition>
      <div className="pb-28 px-4 pt-6 max-w-lg mx-auto space-y-5">
        {/* Profile Header */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="glass-card rounded-2xl">
            <CardContent className="flex items-center gap-4 p-5">
              <Avatar className="h-16 w-16 shadow-lg">
                <AvatarFallback className="bg-primary text-primary-foreground text-xl font-bold">{initials}</AvatarFallback>
              </Avatar>
              <div className="flex-1">
                {editingProfile ? (
                  <div className="space-y-2">
                    <Input value={editName} onChange={e => setEditName(e.target.value)} placeholder="Display name" className="rounded-xl" />
                    <Input value={editBio} onChange={e => setEditBio(e.target.value)} placeholder="Bio" className="rounded-xl" />
                    <div className="flex gap-2">
                      <Button size="sm" onClick={updateProfile} className="rounded-xl">Save</Button>
                      <Button size="sm" variant="outline" onClick={() => setEditingProfile(false)} className="rounded-xl">Cancel</Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <h2 className="text-xl font-bold text-foreground">{profile?.display_name || "Loading..."}</h2>
                    <p className="text-sm text-muted-foreground">{profile?.bio || "No bio yet"}</p>
                    <p className="text-xs text-muted-foreground mt-1">Member since {profile ? format(new Date(profile.created_at), "MMM yyyy") : "..."}</p>
                    <Button size="sm" variant="ghost" className="mt-1 h-7 text-xs" onClick={() => setEditingProfile(true)}>Edit Profile</Button>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Emergency Setup Checklist */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
          <Card className="glass-card rounded-2xl">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-foreground text-sm">Emergency Setup</h3>
                <span className={cn(
                  "text-xs font-bold px-2 py-0.5 rounded-full",
                  checklistPercent === 100 ? "bg-success/15 text-success" : "bg-warning/15 text-warning"
                )}>{checklistPercent}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-muted overflow-hidden mb-3">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${checklistPercent}%` }}
                  transition={{ duration: 0.8 }}
                  className={`h-full rounded-full ${checklistPercent === 100 ? "bg-success" : "bg-warning"}`}
                />
              </div>
              <div className="space-y-2">
                {emergencyChecklist.map((item) => {
                  const done = item.check(checklistData);
                  return (
                    <div key={item.key} className="flex items-center gap-2.5">
                      {done ? (
                        <CheckCircle2 className="h-4 w-4 text-success shrink-0" />
                      ) : (
                        <Circle className="h-4 w-4 text-muted-foreground shrink-0" />
                      )}
                      <span className={`text-sm ${done ? "text-muted-foreground line-through" : "text-foreground"}`}>{item.label}</span>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-2.5">
          {[
            { label: "Trips", value: trips.length },
            { label: "Contacts", value: contacts.length },
            { label: "SOS Ready", value: checklistPercent === 100 ? "✓" : "—" },
          ].map((stat, i) => (
            <motion.div key={stat.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 * i }}>
              <Card className="glass-card rounded-2xl">
                <CardContent className="p-4 text-center">
                  <p className="text-2xl font-bold text-primary">{stat.value}</p>
                  <p className="text-xs text-muted-foreground font-medium">{stat.label}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Medical Info */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-foreground">Medical Info</h3>
            <Button size="sm" variant="outline" className="rounded-xl" onClick={() => setShowMedical(true)}>
              {profile?.blood_group ? "Edit" : "Add"}
            </Button>
          </div>
          {profile?.blood_group || profile?.allergies ? (
            <Card className="glass-card rounded-2xl">
              <CardContent className="p-4 space-y-2">
                {profile.blood_group && (
                  <div className="flex items-center gap-2">
                    <Droplets className="h-4 w-4 text-destructive" />
                    <span className="text-sm text-foreground">Blood: <strong>{profile.blood_group}</strong></span>
                  </div>
                )}
                {profile.allergies && (
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-warning" />
                    <span className="text-sm text-foreground">Allergies: {profile.allergies}</span>
                  </div>
                )}
                {profile.medical_notes && (
                  <div className="flex items-center gap-2">
                    <Heart className="h-4 w-4 text-primary" />
                    <span className="text-sm text-foreground">{profile.medical_notes}</span>
                  </div>
                )}
              </CardContent>
            </Card>
          ) : (
            <Card className="glass-card rounded-2xl">
              <CardContent className="p-4 text-center">
                <p className="text-sm text-muted-foreground">No medical info added yet. This is shared during SOS.</p>
              </CardContent>
            </Card>
          )}
        </motion.div>

        {/* Emergency Contacts */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-foreground">Emergency Contacts</h3>
            <Dialog open={showAddContact} onOpenChange={setShowAddContact}>
              <DialogTrigger asChild><Button size="sm" variant="outline" className="rounded-xl"><Plus className="h-3 w-3 mr-1" /> Add</Button></DialogTrigger>
              <DialogContent className="glass-card rounded-2xl">
                <DialogHeader>
                  <DialogTitle>Add Emergency Contact</DialogTitle>
                  <DialogDescription>This contact will be notified during SOS alerts.</DialogDescription>
                </DialogHeader>
                <div className="space-y-3">
                  <div><Label>Name</Label><Input value={newContact.name} onChange={e => setNewContact(p => ({ ...p, name: e.target.value }))} placeholder="John Doe" className="rounded-xl" /></div>
                  <div><Label>Phone (with country code)</Label><Input value={newContact.phone} onChange={e => setNewContact(p => ({ ...p, phone: e.target.value }))} placeholder="+91 9876543210" className="rounded-xl" /></div>
                  <div><Label>Relation</Label><Input value={newContact.relation} onChange={e => setNewContact(p => ({ ...p, relation: e.target.value }))} placeholder="Father" className="rounded-xl" /></div>
                  <Button onClick={addContact} className="w-full rounded-xl h-11">Add Contact</Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
          {contacts.length === 0 ? (
            <Card className="glass-card rounded-2xl">
              <CardContent className="p-6 text-center">
                <Phone className="h-8 w-8 text-primary/30 mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">No emergency contacts. Add contacts to enable SOS alerts.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-2.5">
              {contacts.map((c, i) => (
                <motion.div key={c.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 * i }}>
                  <Card className="glass-card rounded-2xl hover:shadow-lg transition-shadow duration-300">
                    <CardContent className="flex items-center justify-between p-3.5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                          <Phone className="h-4 w-4 text-primary" />
                        </div>
                        <div>
                          <p className="font-medium text-sm text-foreground">{c.name}</p>
                          <p className="text-xs text-muted-foreground">{c.phone} · {c.relation}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <motion.button
                          whileTap={{ scale: 0.85 }}
                          onClick={() => window.open(`tel:${c.phone}`)}
                          className="h-8 w-8 rounded-lg hover:bg-primary/10 flex items-center justify-center"
                        >
                          <Phone className="h-3.5 w-3.5 text-primary" />
                        </motion.button>
                        <motion.div whileTap={{ scale: 0.85 }}>
                          <Button variant="ghost" size="icon" onClick={() => deleteContact(c.id)}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </motion.div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* My Trips */}
        <div>
          <h3 className="font-semibold text-foreground mb-3">Recent Trips</h3>
          {trips.length === 0 ? (
            <p className="text-sm text-muted-foreground">No trips yet.</p>
          ) : (
            <div className="space-y-2.5">
              {trips.slice(0, 3).map((trip, i) => (
                <motion.div key={trip.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 * i }}>
                  <Card className="glass-card rounded-2xl hover:shadow-lg transition-shadow duration-300 cursor-pointer active:scale-[0.98]" onClick={() => navigate("/trips")}>
                    <CardContent className="flex items-center gap-3 p-3.5">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                        <MapPin className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium text-sm text-foreground">{trip.destination}</p>
                        {trip.start_date && <p className="text-xs text-muted-foreground">{format(new Date(trip.start_date), "MMM d, yyyy")}</p>}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* Settings & Logout */}
        <div className="space-y-2.5">
          <motion.div whileTap={{ scale: 0.97 }}>
            <Button variant="outline" className="w-full rounded-xl h-11" onClick={() => navigate("/settings")}>
              <Settings className="h-4 w-4 mr-2" /> Settings
            </Button>
          </motion.div>
          <motion.div whileTap={{ scale: 0.97 }}>
            <Button variant="outline" className="w-full rounded-xl h-11" onClick={handleLogout}>
              <LogOut className="h-4 w-4 mr-2" /> Logout
            </Button>
          </motion.div>
        </div>

        {/* Medical Info Dialog */}
        <Dialog open={showMedical} onOpenChange={setShowMedical}>
          <DialogContent className="glass-card rounded-2xl">
            <DialogHeader>
              <DialogTitle>Medical Information</DialogTitle>
              <DialogDescription>This info is shared with emergency contacts during SOS.</DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <div>
                <Label>Blood Group</Label>
                <Input value={medicalForm.blood_group} onChange={e => setMedicalForm(p => ({ ...p, blood_group: e.target.value }))} placeholder="A+, B-, O+, AB+" className="rounded-xl mt-1.5 h-11" />
              </div>
              <div>
                <Label>Allergies</Label>
                <Input value={medicalForm.allergies} onChange={e => setMedicalForm(p => ({ ...p, allergies: e.target.value }))} placeholder="Penicillin, Peanuts" className="rounded-xl mt-1.5 h-11" />
              </div>
              <div>
                <Label>Other Medical Notes</Label>
                <Input value={medicalForm.medical_notes} onChange={e => setMedicalForm(p => ({ ...p, medical_notes: e.target.value }))} placeholder="Diabetic, uses insulin" className="rounded-xl mt-1.5 h-11" />
              </div>
              <Button onClick={saveMedicalInfo} className="w-full rounded-xl h-11">Save Medical Info</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </PageTransition>
  );
};

export default Profile;
