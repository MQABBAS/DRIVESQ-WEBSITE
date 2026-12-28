-- The code in the WhatsApp message is now the shorter "Ref: G-7K2QXM" (the earlier "Ad ref: G-…" still matches).

create or replace function public.wa_ref_to_google_click() returns trigger
language plpgsql security definer set search_path = public as $$
declare ph text; line text;
begin
  begin
    if coalesce(new.notes, '') like '%Google click: %' then return new; end if;
    ph := right(regexp_replace(coalesce(new.student_phone, ''), '\D', '', 'g'), 10);
    if length(ph) < 10 then return new; end if;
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
    end if;
  exception when others then
    return new;
  end;
  return new;
end $$;
