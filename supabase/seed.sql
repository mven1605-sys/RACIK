-- ==========================================================
-- RACIK SEED DATA (OPTIONAL SAMPLE DATA)
-- ==========================================================

-- Note: In Supabase, dummy auth users must exist or be created before referencing profiles.
-- Below is a template SQL to insert sample categories & reference recipes once an initial user exists.
-- You can run this in your Supabase SQL Editor after creating your first test user.

-- Example insert into recipes:
/*
INSERT INTO public.recipes (
    author_id,
    title,
    description,
    category,
    ingredients,
    steps,
    cover_image_url,
    tags
) VALUES 
(
    'YOUR_USER_UUID_HERE',
    'Iced Aren Latte Rum (Non-Alcohol)',
    'Kombinasi espresso bold dengan creamy oatmilk dan sirup aren beraroma rum non-alkohol yang manis legit.',
    'kopi',
    '[
        {"name": "Espresso Double Shot", "amount": "60", "unit": "ml"},
        {"name": "Susu Oat (Oatside/Barista)", "amount": "120", "unit": "ml"},
        {"name": "Gula Aren Cair", "amount": "20", "unit": "ml"},
        {"name": "Perisa Rum Non-Alcohol", "amount": "5", "unit": "ml"},
        {"name": "Es Batu", "amount": "150", "unit": "gram"}
    ]'::jsonb,
    '[
        {"order": 1, "instruction": "Seduh double shot espresso segar dan biarkan dingin sejenak."},
        {"order": 2, "instruction": "Siapkan gelas saji, tuangkan gula aren cair dan sirup rum di dasar gelas."},
        {"order": 3, "instruction": "Tambahkan es batu hingga 3/4 penuh gelas."},
        {"order": 4, "instruction": "Tuangkan oatmilk perlahan ke atas es batu."},
        {"order": 5, "instruction": "Floating espresso di lapisan paling atas untuk gradasi warna yang cantik. Aduk sebelum dinikmati!"}
    ]'::jsonb,
    'https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?auto=format&fit=crop&w=1200&q=80',
    ARRAY['kopi', 'icedlatte', 'gulaaren', 'oatmilk', 'homebarista']
);
*/
