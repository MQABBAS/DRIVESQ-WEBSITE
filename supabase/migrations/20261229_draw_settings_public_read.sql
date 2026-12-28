-- The homepage reads the whole prize-draw settings row (prize, label, banner, countdown, on/off). None of it is private.
-- The 27 Dec lock left the public key with only three of its columns, so the homepage's request was refused.
grant select on public.draw_settings to anon;
