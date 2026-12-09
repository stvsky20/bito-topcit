begin;

create table public.learner_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  progress_key text not null check (
    progress_key in (
      'bito.topcit.completed-lessons', 'bito.topcit.completed-reviewers',
      'bito.topcit.study-plan', 'bito.topcit.study-days', 'bito.topcit.resume-lesson',
      'bito.topcit.flashcard-progress', 'bito.topcit.mock-test'
    ) or progress_key ~ '^bito\.topcit\.flashcard-session\.[a-z0-9.-]+\.(all|marked)$'
  ),
  value jsonb,
  primary key (user_id, progress_key),
  check (
    progress_key not in ('bito.topcit.completed-lessons', 'bito.topcit.completed-reviewers', 'bito.topcit.study-days')
    or (value is not null and jsonb_typeof(value) = 'array')
  )
);

alter table public.learner_progress enable row level security;
revoke all on public.learner_progress from anon, authenticated;
grant select, insert, update on public.learner_progress to authenticated;

create policy "Read own progress" on public.learner_progress for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Insert own progress" on public.learner_progress for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Update own progress" on public.learner_progress for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Keep completions and streak dates when two devices make progress offline.
create function public.merge_bito_completions() returns trigger
language plpgsql set search_path = '' as $$
begin
  select coalesce(jsonb_agg(distinct item order by item), '[]'::jsonb)
    into new.value
    from jsonb_array_elements(old.value || new.value) as items(item);
  return new;
end;
$$;

create trigger merge_bito_completions before update on public.learner_progress
  for each row when (new.progress_key in ('bito.topcit.completed-lessons', 'bito.topcit.completed-reviewers', 'bito.topcit.study-days'))
  execute function public.merge_bito_completions();

commit;
