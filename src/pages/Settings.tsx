import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { ArrowLeft, Shield, MessageSquare, Bell, Eye, Save } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import PageTransition from "@/components/PageTransition";

const Settings = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [autoSos, setAutoSos] = useState(false);
  const [emergencyMessage, setEmergencyMessage] = useState("");
  const [shareLocationPublic, setShareLocationPublic] = useState(false);

  useEffect(() => {
    const fetchSettings = async () => {
      if (!user) return;
      const { data } = await (supabase as any)
        .from("profiles")
        .select("auto_sos_enabled, emergency_message")
        .eq("user_id", user.id)
        .single();
      if (data) {
        setAutoSos(data.auto_sos_enabled || false);
        setEmergencyMessage(data.emergency_message || "I need help! This is an emergency. Please send help to my location.");
      }
      setLoading(false);
    };
    fetchSettings();
  }, [user]);

  const saveSettings = async () => {
    if (!user) return;
    setSaving(true);
    await (supabase as any).from("profiles").update({
      auto_sos_enabled: autoSos,
      emergency_message: emergencyMessage,
    }).eq("user_id", user.id);
    setSaving(false);
    toast({ title: "Settings saved!" });
  };

  return (
    <PageTransition>
      <div className="pb-28 px-4 pt-4 max-w-lg mx-auto space-y-5">
        {/* Header */}
        <div className="flex items-center gap-3">
          <motion.button whileTap={{ scale: 0.85 }} onClick={() => navigate(-1)} className="h-10 w-10 rounded-xl glass-card flex items-center justify-center shrink-0">
            <ArrowLeft className="h-5 w-5" />
          </motion.button>
          <h1 className="text-xl font-bold text-foreground">Settings</h1>
        </div>

        {/* SOS Settings */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2">
            <Shield className="h-4 w-4 text-primary" /> SOS & Safety
          </h3>
          <Card className="glass-card rounded-2xl">
            <CardContent className="p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-sm text-foreground">Auto SOS</p>
                  <p className="text-xs text-muted-foreground">Send SOS if no movement detected for 30 min</p>
                </div>
                <Switch checked={autoSos} onCheckedChange={setAutoSos} />
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Emergency Message */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
          <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-primary" /> Emergency Message
          </h3>
          <Card className="glass-card rounded-2xl">
            <CardContent className="p-4">
              <Label className="text-xs text-muted-foreground">Custom message sent with SOS alerts</Label>
              <Textarea
                value={emergencyMessage}
                onChange={e => setEmergencyMessage(e.target.value)}
                placeholder="I need help! This is an emergency..."
                className="rounded-xl mt-2"
                rows={3}
              />
            </CardContent>
          </Card>
        </motion.div>

        {/* Privacy */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2">
            <Eye className="h-4 w-4 text-primary" /> Privacy
          </h3>
          <Card className="glass-card rounded-2xl">
            <CardContent className="p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-sm text-foreground">Public Location Sharing</p>
                  <p className="text-xs text-muted-foreground">Allow generating public tracking links</p>
                </div>
                <Switch checked={shareLocationPublic} onCheckedChange={setShareLocationPublic} />
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Notifications info */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2">
            <Bell className="h-4 w-4 text-primary" /> Notifications
          </h3>
          <Card className="glass-card rounded-2xl">
            <CardContent className="p-4">
              <p className="text-sm text-muted-foreground">Trip reminders and safety alerts are sent via SMS to your emergency contacts when SOS is triggered.</p>
            </CardContent>
          </Card>
        </motion.div>

        {/* Save */}
        <motion.div whileTap={{ scale: 0.97 }}>
          <Button onClick={saveSettings} disabled={saving} className="w-full rounded-xl h-12 text-base">
            <Save className="h-4 w-4 mr-2" />
            {saving ? "Saving..." : "Save Settings"}
          </Button>
        </motion.div>
      </div>
    </PageTransition>
  );
};

export default Settings;
