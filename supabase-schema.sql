-- Run this in Supabase SQL Editor

-- Profiles (extends auth.users)
CREATE TABLE profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  name TEXT,
  timezone TEXT DEFAULT 'Asia/Kolkata',
  plan TEXT DEFAULT 'free',  -- 'free' | 'pro'
  stripe_customer_id TEXT UNIQUE,
  stripe_subscription_id TEXT,
  subscription_status TEXT,  -- 'active' | 'past_due' | 'canceled' | null
  plan_expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Medicines
CREATE TABLE medicines (
  id TEXT PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  nickname TEXT,
  category TEXT DEFAULT 'other',
  count INTEGER DEFAULT 0,
  consumed INTEGER DEFAULT 0,
  days TEXT[] DEFAULT ARRAY['mon','tue','wed','thu','fri','sat','sun'],
  times TEXT[] NOT NULL,
  description TEXT,
  active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Dose logs
CREATE TABLE dose_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  medicine_id TEXT REFERENCES medicines(id) ON DELETE CASCADE NOT NULL,
  date TEXT NOT NULL,   -- YYYY-MM-DD
  time TEXT NOT NULL,   -- HH:MM
  status TEXT NOT NULL, -- 'took' | 'skipped'
  logged_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(medicine_id, date, time)
);

-- Row Level Security
ALTER TABLE profiles   ENABLE ROW LEVEL SECURITY;
ALTER TABLE medicines  ENABLE ROW LEVEL SECURITY;
ALTER TABLE dose_logs  ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users own their profile"   ON profiles   FOR ALL USING (auth.uid() = id);
CREATE POLICY "Users own their medicines" ON medicines  FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users own their logs"      ON dose_logs  FOR ALL USING (auth.uid() = user_id);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, name)
  VALUES (NEW.id, NEW.raw_user_meta_data->>'name');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();
