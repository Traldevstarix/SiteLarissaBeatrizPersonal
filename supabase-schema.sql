-- ================================================================
-- LARISSA BEATRIZ PERSONAL - SUPABASE SCHEMA
-- Execute este script no SQL Editor do Supabase
-- ================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ================================================================
-- TABLES
-- ================================================================

-- Profiles (extends auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email TEXT,
  name TEXT,
  avatar_url TEXT,
  is_admin BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Packages
CREATE TABLE IF NOT EXISTS public.packages (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  price DECIMAL(10,2) NOT NULL DEFAULT 0,
  discount INTEGER DEFAULT 0 CHECK (discount >= 0 AND discount <= 100),
  thumbnail TEXT,
  category TEXT DEFAULT 'ritbox',
  tag TEXT,
  tag_color TEXT,
  videos_count INTEGER DEFAULT 0,
  rating DECIMAL(3,2) DEFAULT 5.0,
  reviews_count INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Videos
CREATE TABLE IF NOT EXISTS public.videos (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  package_id UUID REFERENCES public.packages(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  url TEXT,
  hls_url TEXT,
  thumbnail TEXT,
  duration TEXT,
  "order" INTEGER DEFAULT 0,
  preview BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Purchases
CREATE TABLE IF NOT EXISTS public.purchases (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  package_id UUID REFERENCES public.packages(id) ON DELETE CASCADE NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending','active','cancelled','refunded')),
  payment_method TEXT,
  payment_id TEXT,
  amount DECIMAL(10,2),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, package_id)
);

-- Comments / Reviews
CREATE TABLE IF NOT EXISTS public.comments (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  package_id UUID REFERENCES public.packages(id) ON DELETE CASCADE NOT NULL,
  text TEXT NOT NULL,
  rating INTEGER DEFAULT 5 CHECK (rating >= 1 AND rating <= 5),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Video Progress
CREATE TABLE IF NOT EXISTS public.progress (
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  video_id UUID REFERENCES public.videos(id) ON DELETE CASCADE NOT NULL,
  watched_seconds INTEGER DEFAULT 0,
  completed BOOLEAN DEFAULT FALSE,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, video_id)
);

-- ================================================================
-- ROW LEVEL SECURITY (RLS)
-- ================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.progress ENABLE ROW LEVEL SECURITY;

-- Profiles: users can read/update their own
CREATE POLICY "profiles_select" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "profiles_insert" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles_update" ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Packages: anyone can read, only admins write
CREATE POLICY "packages_select" ON public.packages FOR SELECT USING (true);
CREATE POLICY "packages_admin_write" ON public.packages
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = TRUE)
  );

-- Videos: anyone can read, admins write
CREATE POLICY "videos_select" ON public.videos FOR SELECT USING (true);
CREATE POLICY "videos_admin_write" ON public.videos
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = TRUE)
  );

-- Purchases: users see own, admins see all
CREATE POLICY "purchases_select_own" ON public.purchases FOR SELECT
  USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = TRUE));
CREATE POLICY "purchases_insert_own" ON public.purchases FOR INSERT
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "purchases_admin_update" ON public.purchases FOR UPDATE
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = TRUE));

-- Comments: anyone reads, owners/admins write
CREATE POLICY "comments_select" ON public.comments FOR SELECT USING (true);
CREATE POLICY "comments_insert" ON public.comments FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "comments_delete" ON public.comments FOR DELETE
  USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = TRUE));

-- Progress: users see/write own
CREATE POLICY "progress_own" ON public.progress
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ================================================================
-- TRIGGERS
-- ================================================================

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, name)
  VALUES (NEW.id, NEW.email, NEW.raw_user_meta_data->>'name')
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Update packages.videos_count on video insert/delete
CREATE OR REPLACE FUNCTION public.update_videos_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.packages SET videos_count = videos_count + 1 WHERE id = NEW.package_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.packages SET videos_count = GREATEST(0, videos_count - 1) WHERE id = OLD.package_id;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS videos_count_trigger ON public.videos;
CREATE TRIGGER videos_count_trigger
  AFTER INSERT OR DELETE ON public.videos
  FOR EACH ROW EXECUTE FUNCTION public.update_videos_count();

-- Update packages.rating on comment insert/delete
CREATE OR REPLACE FUNCTION public.update_package_rating()
RETURNS TRIGGER AS $$
DECLARE
  avg_rating DECIMAL;
  total_count INTEGER;
BEGIN
  SELECT AVG(rating), COUNT(*) INTO avg_rating, total_count
  FROM public.comments
  WHERE package_id = COALESCE(NEW.package_id, OLD.package_id);

  UPDATE public.packages
  SET rating = COALESCE(avg_rating, 5.0), reviews_count = total_count
  WHERE id = COALESCE(NEW.package_id, OLD.package_id);
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS update_rating_trigger ON public.comments;
CREATE TRIGGER update_rating_trigger
  AFTER INSERT OR DELETE ON public.comments
  FOR EACH ROW EXECUTE FUNCTION public.update_package_rating();

-- ================================================================
-- STORAGE BUCKET
-- ================================================================
-- Run these in Supabase Dashboard > Storage > New Bucket
-- Or via SQL:

INSERT INTO storage.buckets (id, name, public)
VALUES ('videos', 'videos', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public)
VALUES ('thumbnails', 'thumbnails', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies
CREATE POLICY "videos_public_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'videos');

CREATE POLICY "videos_admin_upload" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'videos' AND
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = TRUE)
  );

CREATE POLICY "thumbnails_public_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'thumbnails');

CREATE POLICY "thumbnails_admin_upload" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'thumbnails' AND
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = TRUE)
  );

-- ================================================================
-- SEED DATA (Admin users + sample packages)
-- ================================================================

-- Create admin users (run AFTER creating accounts via Auth)
-- Replace the UUIDs with the actual user IDs from auth.users

-- INSERT INTO public.profiles (id, email, name, is_admin)
-- VALUES
--   ('<LEO_USER_ID>', 'leo@admin.com', 'Leo Admin', true),
--   ('<LARI_USER_ID>', 'lari@admin.com', 'Larissa Admin', true)
-- ON CONFLICT (id) DO UPDATE SET is_admin = true;

-- Sample packages
INSERT INTO public.packages (name, description, price, discount, category, thumbnail, tag, tag_color, rating, reviews_count)
VALUES
  ('Ritbox Completo', 'Treinos de boxe rítmico que combinam cardio intenso com movimentos de dança.', 97.00, 20, 'ritbox', 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=600&q=80', 'Mais Vendido', 'gold', 4.9, 234),
  ('Ritmos & Movimento', 'Aulas de dança fitness com ritmos latinos, funk e pop.', 79.00, 0, 'ritmos', 'https://images.unsplash.com/photo-1518611012118-696072aa579a?w=600&q=80', 'Novo', 'pink', 4.8, 189),
  ('Jump Power', 'Mini trampolim + cardio explosivo. Aulas que transformam seu corpo.', 127.00, 15, 'jump', 'https://images.unsplash.com/photo-1574680096145-d05b474e2155?w=600&q=80', 'Destaque', 'purple', 4.9, 312),
  ('Danças do Brasil', 'Aprenda funk, samba, axé e forró com sequências coreografadas.', 67.00, 0, 'dancas', 'https://images.unsplash.com/photo-1547153760-18fc86324498?w=600&q=80', NULL, NULL, 4.7, 156),
  ('Treinos Dinâmicos', 'Circuitos funcionais de alta intensidade. Sem equipamentos.', 89.00, 10, 'treinos', 'https://images.unsplash.com/photo-1549060279-7e168fcee0c2?w=600&q=80', 'Em Alta', 'green', 4.8, 278),
  ('Combo Total: Tudo em Um', 'Acesso completo a TODOS os pacotes. A melhor escolha.', 297.00, 40, 'combo', 'https://images.unsplash.com/photo-1571731956672-f2b94d7dd0cb?w=600&q=80', 'Melhor Oferta', 'gold', 5.0, 89)
ON CONFLICT DO NOTHING;
