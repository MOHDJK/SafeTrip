

## SafeTrip Companion — Implementation Plan

### Overview
A mobile-first travel safety app with live maps, trip planning, SOS emergency, explore nearby places, and user profiles — all backed by Supabase.

---

### 1. Database Setup (Supabase)
Create the following tables with RLS policies so users can only access their own data:

- **profiles** — `id`, `user_id`, `display_name`, `bio`, `avatar_url`, `created_at`
- **trips** — `id`, `user_id`, `destination`, `start_date`, `end_date`, `budget`, `cover_image`, `created_at`
- **trip_stops** — `id`, `trip_id`, `user_id`, `name`, `date`, `notes`, `completed`, `created_at`
- **trip_expenses** — `id`, `trip_id`, `user_id`, `description`, `amount`, `category`, `created_at`
- **emergency_contacts** — `id`, `user_id`, `name`, `phone`, `relation`, `created_at`
- **sos_logs** — `id`, `user_id`, `latitude`, `longitude`, `created_at`

All tables get RLS: `user_id = auth.uid()` for SELECT, INSERT, UPDATE, DELETE.

---

### 2. Authentication
- Login & Signup pages using Supabase Auth (email/password)
- Auto-create profile on signup via database trigger
- Protected routes — redirect to login if unauthenticated

---

### 3. Pages & UI (matching the Base44 prototype)

**Bottom Navigation Bar** — Fixed at bottom with 5 items: Home, Trip Plan, SOS (large red center button), Explore, Profile

#### Home Page
- Greeting header with date/time and location detection
- Search bar for cities/places
- Weather widget card (mock or real API)
- Category filter chips (All, Hospitals, Police, Pharmacy, Restaurants)
- **Live Map** using Leaflet + OpenStreetMap showing user's location
- "Around You" cards showing nearest hospitals, police, pharmacy, restaurants (using Overpass/Nominatim API)
- AI Assistant teaser card linking to Explore

#### Trip Planner Page
- "My Trips" header with "+ New Trip" button
- Trip destination tabs/chips for quick switching
- Trip card with cover image, destination name, dates, days countdown, delete button
- Progress tracker (stops completed)
- Budget display
- "+ Add Stop" dashed button
- Itinerary section listing stops
- Expenses section with add button, total spent vs remaining budget

#### Explore Page
- Search bar for places/attractions
- Category filter chips (Food, Culture, Pharmacy, Hospital)
- List of nearby places by selected category (using OpenStreetMap Nominatim/Overpass)
- AI Assistant prompt card

#### Emergency Page (integrated into SOS flow)
- SOS button in bottom nav triggers: get GPS location → save to `sos_logs` → call the `send-sos` edge function

#### Profile Page
- User avatar, name, bio, member since date, edit button
- Stats: total trips, countries, days
- My Trips list with status badges (upcoming/completed)
- Emergency Contacts section with add/delete
- SOS Alert Message templates (emergency & safe update)
- Logout button

---

### 4. Map System (Leaflet)
- Install `react-leaflet` and `leaflet`
- `useLocation` hook using browser Geolocation API for live tracking
- Map component with user location marker
- Nearby places markers fetched from OpenStreetMap Overpass API
- Category-based filtering on map

---

### 5. SOS Emergency System
- Large red SOS button in bottom nav center
- On press: confirmation dialog → get current position → save to `sos_logs` table → call `send-sos` edge function with phone, lat, lng
- Edge function at `supabase/functions/v1/send-sos` (placeholder that logs the SOS)

---

### 6. CRUD Operations
- **Trips**: Create (form with destination, dates, budget), Edit, Delete, View list
- **Trip Stops**: Add stops to a trip, mark as completed, delete
- **Trip Expenses**: Add expense with amount/category, view totals
- **Emergency Contacts**: Add (name, phone, relation), Delete, View list
- **SOS Logs**: Auto-created on SOS trigger

---

### 7. Design System
- Light blue background (`#E8F4FD`)
- White cards with subtle shadows
- Blue accent color for headings and active states
- Green for budget/money displays
- Red for SOS and emergency elements
- Mobile-first responsive layout (max-width container centered)
- Rounded corners, clean spacing matching the prototype

