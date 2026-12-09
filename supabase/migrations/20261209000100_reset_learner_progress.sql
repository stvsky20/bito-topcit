begin;

alter table public.learner_progress
  add column generation uuid,
  drop constraint learner_progress_progress_key_check,
  add constraint learner_progress_progress_key_check check (
    progress_key in (
      'bito.topcit.completed-lessons', 'bito.topcit.completed-reviewers',
      'bito.topcit.study-plan', 'bito.topcit.study-days', 'bito.topcit.resume-lesson',
      'bito.topcit.flashcard-progress', 'bito.topcit.mock-test', 'bito.topcit.reset-generation'
    ) or progress_key ~ '^bito\.topcit\.flashcard-session\.[a-z0-9.-]+\.(all|marked)$'
  );

alter policy "Insert own progress" on public.learner_progress
  with check ((select auth.uid()) = user_id and progress_key <> 'bito.topcit.reset-generation');
alter policy "Update own progress" on public.learner_progress
  using ((select auth.uid()) = user_id and progress_key <> 'bito.topcit.reset-generation')
  with check ((select auth.uid()) = user_id and progress_key <> 'bito.topcit.reset-generation');

-- Serialize progress upserts with resets for the same account.
create function public.check_bito_progress_generation() returns trigger
language plpgsql set search_path = '' as $$
declare
  active_generation uuid;
begin
  if new.progress_key = 'bito.topcit.reset-generation' then
    return new;
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('bito.progress:' || new.user_id::text, 0));
  select generation into active_generation
    from public.learner_progress
    where user_id = new.user_id and progress_key = 'bito.topcit.reset-generation';
  if new.generation is distinct from active_generation then
    raise sqlstate 'PT409' using message = 'Bito progress was reset. Reload the current progress.';
  end if;
  return new;
end;
$$;

create trigger check_bito_progress_generation
  before insert or update on public.learner_progress
  for each row execute function public.check_bito_progress_generation();

create function public.reset_bito_progress() returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  learner_id uuid := auth.uid();
  next_generation uuid := pg_catalog.gen_random_uuid();
begin
  if learner_id is null then
    raise insufficient_privilege using message = 'Sign in to reset your progress.';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('bito.progress:' || learner_id::text, 0));
  delete from public.learner_progress where user_id = learner_id;
  insert into public.learner_progress (user_id, progress_key, generation, value)
    values (learner_id, 'bito.topcit.reset-generation', next_generation, pg_catalog.to_jsonb(next_generation));
  return next_generation;
end;
$$;

revoke all on function public.reset_bito_progress() from public, anon;
grant execute on function public.reset_bito_progress() to authenticated;

commit;
