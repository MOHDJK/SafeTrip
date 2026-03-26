import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

const SOSButton = () => {
  const [sending, setSending] = useState(false);
  const { user } = useAuth();
  const { toast } = useToast();

  const handleSOS = async () => {
    if (!user) return;
    setSending(true);
    try {
      const pos = await new Promise<GeolocationPosition>((resolve, reject) =>
        navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 10000 })
      );
      const lat = pos.coords.latitude.toString();
      const lng = pos.coords.longitude.toString();

      await (supabase as any).from("sos_logs").insert({ user_id: user.id, latitude: lat, longitude: lng });

    await fetch(
  "https://duzhgeivejjixzfqssid.supabase.co/functions/v1/send-sos",
  {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "apikey": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR1emhnZWl2ZWpqaXh6ZnFzc2lkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk3MDIwODgsImV4cCI6MjA4NTI3ODA4OH0.WyF7R1fqPWXUsGnlpeWRUgOr-I3zvwMqhfs0YZgWiz0",
      "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR1emhnZWl2ZWpqaXh6ZnFzc2lkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk3MDIwODgsImV4cCI6MjA4NTI3ODA4OH0.WyF7R1fqPWXUsGnlpeWRUgOr-I3zvwMqhfs0YZgWiz0"
    },
    body: JSON.stringify({
      phone: "+917030294964",
      lat: lat,
      lng: lng
    }),
  }
);
      toast({ title: "🚨 SOS Sent!", description: "Emergency alert sent to contacts." });
    } catch (err: any) {
      toast({ title: "SOS Failed", description: err.message, variant: "destructive" });
    } finally {
      setSending(false);
    }
  };

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <motion.button
          whileTap={{ scale: 0.9 }}
          className="relative -mt-10 flex h-[4.5rem] w-[4.5rem] items-center justify-center rounded-full bg-destructive text-destructive-foreground shadow-2xl"
        >
          {/* Pulsing rings */}
          <span className="absolute inset-0 rounded-full bg-destructive/30 animate-ping" />
          <span className="absolute -inset-1.5 rounded-full border-[3px] border-destructive/20 animate-pulse" />
          <span className="relative text-lg font-extrabold tracking-wider z-10">SOS</span>
        </motion.button>
      </AlertDialogTrigger>
      <AlertDialogContent className="glass-card rounded-2xl">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-xl">Emergency SOS</AlertDialogTitle>
          <AlertDialogDescription>
            This will send your current location to emergency contacts and log the SOS alert. Are you sure?
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleSOS}
            disabled={sending}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90 rounded-xl"
          >
            {sending ? "Sending..." : "Send SOS"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export default SOSButton;
