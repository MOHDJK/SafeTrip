
-- Create trip_notes table
CREATE TABLE public.trip_notes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  trip_id UUID NOT NULL REFERENCES public.trips(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.trip_notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own trip_notes" ON public.trip_notes FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own trip_notes" ON public.trip_notes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own trip_notes" ON public.trip_notes FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own trip_notes" ON public.trip_notes FOR DELETE USING (auth.uid() = user_id);

-- Create trip_photos table
CREATE TABLE public.trip_photos (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  trip_id UUID NOT NULL REFERENCES public.trips(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  url TEXT NOT NULL,
  caption TEXT DEFAULT '',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.trip_photos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own trip_photos" ON public.trip_photos FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own trip_photos" ON public.trip_photos FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own trip_photos" ON public.trip_photos FOR DELETE USING (auth.uid() = user_id);

-- Create storage bucket for trip images
INSERT INTO storage.buckets (id, name, public) VALUES ('trip-images', 'trip-images', true);

-- Storage policies
CREATE POLICY "Users can upload trip images" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'trip-images' AND auth.uid() IS NOT NULL);
CREATE POLICY "Anyone can view trip images" ON storage.objects FOR SELECT USING (bucket_id = 'trip-images');
CREATE POLICY "Users can delete own trip images" ON storage.objects FOR DELETE USING (bucket_id = 'trip-images' AND auth.uid()::text = (storage.foldername(name))[1]);
