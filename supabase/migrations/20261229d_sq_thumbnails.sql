-- SQ Studio: a guide's thumbnail is stored beside its video, so the bucket also accepts JPEG. Applied 29 Dec 2026.
update storage.buckets set allowed_mime_types = (select array_agg(distinct m) from unnest(allowed_mime_types || array['image/jpeg']) m)
where id = 'sq-videos' and allowed_mime_types is not null;
