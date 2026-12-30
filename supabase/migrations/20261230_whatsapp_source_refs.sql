-- WhatsApp enquiries now say where the learner came from, not only for Google ads.
-- The website adds a short code to the pre-filled WhatsApp message: "🟢 Ref: S-7K2Q" (letter = source, 4 random characters).
-- Google ad clicks keep their own "Ref: G-7K2QXM" code and matching, untouched.
-- When that chat becomes an enquiry the database adds "Source: Google search (website WhatsApp button)" and the page they first landed on.
-- A WhatsApp enquiry with no code stays "Source: WhatsApp chat" (unknown). Instructors never see Source lines. Never blocks the save.
create table if not exists public.wa_src_refs (
  ref text primary key,
  page text,
  created_at timestamptz not null default now()
);
alter table public.wa_src_refs enable row level security;
revoke all on table public.wa_src_refs from anon, authenticated;

create or replace function public.save_wa_src_ref(p_ref text, p_page text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_ref is null or p_ref !~ '^[ASMOCDIXRPQ]-[A-HJ-NP-Z2-9]{4}$' then return; end if;
  if p_page is null or p_page !~ '^/[A-Za-z0-9/_.\-]{0,120}$' then p_page := null; end if;
  insert into public.wa_src_refs (ref, page) values (p_ref, p_page) on conflict (ref) do nothing;
  delete from public.wa_src_refs where created_at < now() - interval '100 days';
end $$;
revoke all on function public.save_wa_src_ref(text, text) from public;
grant execute on function public.save_wa_src_ref(text, text) to anon, authenticated;

create or replace function public.wa_src_label(letter text) returns text
language sql immutable set search_path = public as $$
  select case letter when 'A' then 'Google Ads' when 'S' then 'Google search' when 'M' then 'Google Maps' when 'O' then 'Other search' when 'C' then 'AI assistant'
    when 'D' then 'Direct' when 'I' then 'Instagram or Facebook Ads' when 'X' then 'Social' when 'R' then 'Website link'
    when 'P' then 'PullAway SEO' when 'Q' then 'SQ Driving School website' end
$$;

create or replace function public.wa_ref_to_google_click() returns trigger
language plpgsql security definer set search_path = public as $$
declare ph text; line text; on_ad boolean; sref text; slabel text; spage text;
begin
  begin
    ph := right(regexp_replace(coalesce(new.student_phone, ''), '\D', '', 'g'), 10);
    if length(ph) < 10 then return new; end if;

    if coalesce(new.notes, '') not like '%Google click: %' then
      select r.click_line into line
      from public.wa_log l
      join public.wa_click_refs r on r.ref = substring(upper(l.body) from 'REF:? ?(G-[A-HJ-NP-Z2-9]{6})')
      where l.direction ilike 'in%'
        and l.created_at > now() - interval '90 days'
        and l.body ilike '%ref%G-%'
        and right(regexp_replace(coalesce(l.to_phone, ''), '\D', '', 'g'), 10) = ph
      order by l.created_at desc
      limit 1;
      if line is not null then
        new.notes := case when coalesce(new.notes, '') = '' then line else new.notes || E'\n' || line end;
        if new.notes not like '%Source: Google Ads%' then
          new.notes := new.notes || E'\nSource: Google Ads (website WhatsApp button)';
        end if;
        return new;
      end if;
    end if;

    if coalesce(new.notes, '') like '%Source: WhatsApp%' and new.notes not like '%Source: Google Ads%' then
      select true into on_ad
      from public.wa_log l
      where l.direction ilike 'in%'
        and l.created_at > now() - interval '90 days'
        and (l.body ~* '\mref: ?GA\M' or l.body ilike 'Hi. I want to book a driving lesson in Bolton!%')
        and right(regexp_replace(coalesce(l.to_phone, ''), '\D', '', 'g'), 10) = ph
      limit 1;
      if on_ad then
        new.notes := new.notes || E'\nSource: Google Ads (WhatsApp button on the ad)';
      end if;
    end if;

    -- any other website code: say where they came from (first code they sent wins: that is how they found us)
    if coalesce(new.notes, '') like '%Source: WhatsApp%' and new.notes not like '%Source: Google Ads%' and new.notes not like '%(website WhatsApp button)%' then
      select substring(upper(l.body) from 'REF:? ?([ASMOCDIXRPQ]-[A-HJ-NP-Z2-9]{4})(?![A-Z0-9])') into sref
      from public.wa_log l
      where l.direction ilike 'in%'
        and l.created_at > now() - interval '90 days'
        and upper(l.body) ~ 'REF:? ?[ASMOCDIXRPQ]-[A-HJ-NP-Z2-9]{4}(?![A-Z0-9])'
        and right(regexp_replace(coalesce(l.to_phone, ''), '\D', '', 'g'), 10) = ph
      order by l.created_at asc
      limit 1;
      slabel := public.wa_src_label(left(sref, 1));
      if slabel is not null then
        select r.page into spage from public.wa_src_refs r where r.ref = sref;
        new.notes := new.notes || E'\nSource: ' || slabel || ' (website WhatsApp button)' || E'\nWhatsApp ref: ' || sref || case when spage is not null then E'\nLanding: ' || spage else '' end;
      end if;
    end if;
  exception when others then
    return new;
  end;
  return new;
end $$;
revoke all on function public.wa_ref_to_google_click() from public, anon, authenticated;
