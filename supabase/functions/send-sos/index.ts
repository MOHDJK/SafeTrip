import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey, {
      global: { headers: { Authorization: authHeader || "" } },
    });

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { lat, lng, battery, message } = await req.json();

    // Get emergency contacts
    const { data: contacts } = await supabase
      .from("emergency_contacts")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at");

    // Get profile for custom message
    const { data: profile } = await supabase
      .from("profiles")
      .select("display_name, emergency_message, blood_group, allergies")
      .eq("user_id", user.id)
      .single();

    const displayName = profile?.display_name || user.email || "A user";
    const emergencyMsg = message || profile?.emergency_message || "I need help! This is an emergency.";
    const mapsLink = `https://www.google.com/maps?q=${lat},${lng}`;
    const batteryInfo = battery ? ` Battery: ${battery}%.` : "";
    const medicalInfo = profile?.blood_group ? ` Blood: ${profile.blood_group}.` : "";
    const allergyInfo = profile?.allergies ? ` Allergies: ${profile.allergies}.` : "";

    const smsBody = `🚨 SOS from ${displayName}!\n${emergencyMsg}\n📍 Location: ${mapsLink}${batteryInfo}${medicalInfo}${allergyInfo}`;

    // Log the SOS
    await supabase.from("sos_logs").insert({
      user_id: user.id,
      latitude: lat,
      longitude: lng,
    });

    // Create a location share for live tracking
    const { data: share } = await supabase.from("location_shares").insert({
      user_id: user.id,
      latitude: lat,
      longitude: lng,
      battery_level: battery || null,
      is_active: true,
    }).select("share_token").single();

    // Send SMS to all emergency contacts via Twilio
    const twilioSid = Deno.env.get("TWILIO_ACCOUNT_SID");
    const twilioAuth = Deno.env.get("TWILIO_AUTH_TOKEN");
    const twilioPhone = Deno.env.get("TWILIO_PHONE_NUMBER");

    const results: { phone: string; success: boolean; error?: string }[] = [];

    if (twilioSid && twilioAuth && twilioPhone && contacts && contacts.length > 0) {
      for (const contact of contacts) {
        try {
          const res = await fetch(
            `https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`,
            {
              method: "POST",
              headers: {
                Authorization: `Basic ${btoa(`${twilioSid}:${twilioAuth}`)}`,
                "Content-Type": "application/x-www-form-urlencoded",
              },
              body: new URLSearchParams({
                To: contact.phone,
                From: twilioPhone,
                Body: smsBody,
              }),
            }
          );
          const data = await res.json();
          results.push({ phone: contact.phone, success: res.ok, error: res.ok ? undefined : data.message });
        } catch (e: any) {
          results.push({ phone: contact.phone, success: false, error: e.message });
        }
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: "SOS alert processed",
        contacts_notified: results.filter(r => r.success).length,
        total_contacts: contacts?.length || 0,
        share_token: share?.share_token || null,
        results,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: any) {
    console.error("SOS Error:", error);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
