-- Label WhatsApp enquiries that came from a Google ad, so admin and the cost-per-learner figures count them as ad leads.
--  1. Website WhatsApp button after an ad click ("Ref: G-7K2QXM" in the message): gets the Google click line (as before)
--     and now also "Source: Google Ads (website WhatsApp button)".
--  2. WhatsApp button on the ad itself (Google gives no click ID there): recognised by the ad's starter message,
--     "… Ref: GA" (set in Google Ads › message asset) or the older "…driving lesson in Bolton!" text. Gets
--     "Source: Google Ads (WhatsApp button on the ad)". Nothing about these is sent to Google.
-- Instructors never see Source lines. Never blocks the save.

create or replace function public.wa_ref_to_google_click() returns trigger
language plpgsql security definer set search_path = public as $$
declare ph text; line text; on_ad boolean;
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
  exception when others then
    return new;
  end;
  return new;
end $$;
revoke all on function public.wa_ref_to_google_click() from public, anon, authenticated;
