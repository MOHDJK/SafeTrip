
-- Add medical info columns to profiles
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS blood_group text DEFAULT '',
ADD COLUMN IF NOT EXISTS allergies text DEFAULT '',
ADD COLUMN IF NOT EXISTS medical_notes text DEFAULT '';

-- Create location_shares table for live tracking links
CREATE TABLE public.location_shares (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  share_token text NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),
  latitude text,
  longitude text,
  battery_level integer,
  is_active boolean NOT NULL DEFAULT true,
  expires_at timestamp with time zone NOT NULL DEFAULT (now() + interval '24 hours'),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.location_shares ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can insert own location_shares" ON public.location_shares FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own location_shares" ON public.location_shares FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can view own location_shares" ON public.location_shares FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Anyone can view active shares by token" ON public.location_shares FOR SELECT TO anon USING (is_active = true AND expires_at > now());

-- Add emergency_message and auto_sos to profiles for settings
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS emergency_message text DEFAULT 'I need help! This is an emergency. Please send help to my location.',
ADD COLUMN IF NOT EXISTS auto_sos_enabled boolean DEFAULT false;
