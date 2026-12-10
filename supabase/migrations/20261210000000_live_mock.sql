begin;

create schema bito_live_private;
revoke all on schema bito_live_private from public, anon, authenticated;

create table public.bito_live_rooms (
  code text primary key check (code ~ '^[A-F0-9]{8}$'),
  host_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default clock_timestamp(),
  starts_at timestamptz,
  ends_at timestamptz,
  revision integer not null default 0,
  quiz_version integer not null default 1
);

create table bito_live_private.members (
  room_code text not null references public.bito_live_rooms(code) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null,
  joined_at timestamptz not null default clock_timestamp(),
  submitted_at timestamptz,
  primary key (room_code, user_id)
);

create table bito_live_private.questions (
  version integer not null,
  id integer not null,
  prompt text not null,
  choices jsonb not null,
  correct integer not null check (correct between 0 and 3),
  explanation text not null,
  primary key (version, id)
);

create table bito_live_private.answers (
  room_code text not null,
  user_id uuid not null,
  question_id integer not null,
  choice integer check (choice between 0 and 3),
  flagged boolean not null,
  primary key (room_code, user_id, question_id),
  foreign key (room_code, user_id) references bito_live_private.members(room_code, user_id) on delete cascade
);

alter table bito_live_private.members enable row level security;
alter table bito_live_private.questions enable row level security;
alter table bito_live_private.answers enable row level security;

insert into bito_live_private.questions values
  (1, 1, 'A form accepts quantities from 1 through 20. Which set best checks both boundaries?',
    '["1, 10, 20", "0, 1, 20, 21", "2, 10, 19", "0, 10, 21"]', 1, 'Check both ends and the values immediately outside the valid range.'),
  (1, 2, 'An undo feature must reverse the most recent action first. Which data structure fits?',
    '["Queue", "Set", "Stack", "Hash map"]', 2, 'A stack removes the last item added first.'),
  (1, 3, 'A report must include every student, even students without a submission. Students is the left table. Which join fits?',
    '["LEFT JOIN", "INNER JOIN", "CROSS JOIN", "RIGHT JOIN"]', 0, 'A LEFT JOIN preserves every row from Students and fills missing submission fields with NULL.'),
  (1, 4, 'A table lists several orders per customer. Which SQL clause filters grouped customers after counting their orders?',
    '["WHERE", "ORDER BY", "SELECT", "HAVING"]', 3, 'HAVING filters groups after aggregation.'),
  (1, 5, 'After signing in, an editor tries to open an admin-only page. Which control decides whether access is allowed?',
    '["Compression", "Authorization", "Authentication", "Encryption"]', 1, 'Authorization checks what the signed-in user is permitted to do.'),
  (1, 6, 'Which network service resolves a hostname to an IP address?',
    '["DHCP", "SMTP", "DNS", "SSH"]', 2, 'DNS resolves names through records, including records that map names to IP addresses.'),
  (1, 7, 'A service desk tracks whether critical tickets receive a response within one hour. Where does that commitment belong?',
    '["Entity relationship diagram", "Source control log", "Data dictionary", "Service-level agreement"]', 3, 'A service-level agreement records commitments such as response time and availability.'),
  (1, 8, 'You are reporting a delay to a project sponsor. What should the opening sentence communicate?',
    '["The impact on the deadline and the decision needed", "Every troubleshooting step in time order", "A list of all team members", "Full logs from the last build"]', 0, 'Start with what the sponsor needs to know and act on.'),
  (1, 9, 'A task on the critical path slips by two days. What is the likely effect if the plan stays the same?',
    '["The budget automatically falls", "The task gains two days of float", "The project finish slips by two days", "Only the previous task is affected"]', 2, 'Critical-path tasks have no total float, so a delay moves the finish unless the schedule is recovered.'),
  (1, 10, 'Two users try to reserve the last seat at the same time. What best prevents a double booking?',
    '["Refresh both pages more frequently", "Reserve the seat in an atomic transaction", "Use a longer session timeout", "Cache the seat count in each browser"]', 1, 'An atomic reservation with a database constraint or concurrency control allows only one request to claim the seat.'),
  (1, 11, 'Scores improved after a reviewer update, but students also received extra tutoring. What can you conclude?',
    '["The update caused the entire improvement", "Tutoring caused the entire improvement", "The scores prove neither change helped", "The data do not isolate the effect of the update"]', 3, 'Both changes could contribute. The observation alone cannot isolate the reviewer update.'),
  (1, 12, 'A backup policy allows a maximum of 30 minutes of data loss. Which measure does this describe?',
    '["Recovery point objective", "Recovery time objective", "Mean time to repair", "Availability percentage"]', 0, 'The recovery point objective defines the acceptable amount of data loss measured in time.');

alter table public.bito_live_rooms enable row level security;
revoke all on public.bito_live_rooms from public, anon, authenticated;
grant select on public.bito_live_rooms to authenticated;

create function bito_live_private.is_member(p_code text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select from bito_live_private.members where room_code = p_code and user_id = auth.uid()
  );
$$;
revoke all on function bito_live_private.is_member(text) from public, anon;
grant execute on function bito_live_private.is_member(text) to authenticated;
create policy "Members can observe their room" on public.bito_live_rooms
  for select to authenticated using (bito_live_private.is_member(code));

alter publication supabase_realtime add table public.bito_live_rooms;

create function public.bito_live_mock(
  p_action text, p_code text default null, p_question integer default null,
  p_choice integer default null, p_flagged boolean default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  learner uuid := auth.uid();
  learner_name text := left(coalesce(nullif(btrim(auth.jwt()->'user_metadata'->>'full_name'), ''),
    nullif(btrim(auth.jwt()->'user_metadata'->>'name'), ''), 'Bito learner'), 32);
  room public.bito_live_rooms;
  member bito_live_private.members;
  moment timestamptz;
  phase text;
  player_count integer;
  finished_count integer;
  players jsonb;
  questions jsonb;
  answers jsonb;
begin
  if learner is null then
    raise insufficient_privilege using message = 'Sign in to join a live mock.';
  end if;
  if p_action is null or p_action not in ('create', 'join', 'read', 'start', 'save', 'submit') then
    raise invalid_parameter_value using message = 'Unknown live mock action.';
  end if;

  if p_action = 'create' then
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('bito.live:' || learner::text, 0));
    select * into room from public.bito_live_rooms
      where host_id = learner and starts_at is null and created_at > clock_timestamp() - interval '1 hour'
      order by created_at desc limit 1;
    if room.code is null then
      loop
        insert into public.bito_live_rooms(code, host_id)
          values (upper(left(pg_catalog.gen_random_uuid()::text, 8)), learner)
          on conflict do nothing returning * into room;
        exit when found;
      end loop;
      insert into bito_live_private.members(room_code, user_id, display_name)
        values (room.code, learner, learner_name);
    end if;
    p_code := room.code;
  end if;

  select * into room from public.bito_live_rooms where code = upper(p_code) for update;
  if not found then
    raise sqlstate 'PT404' using message = 'Room not found. Check the code and try again.';
  end if;
  moment := clock_timestamp();
  select * into member from bito_live_private.members where room_code = room.code and user_id = learner;
  if member.user_id is null and p_action <> 'join' then
    raise sqlstate 'PT404' using message = 'Room not found. Check the code and try again.';
  end if;
  if room.starts_at is null and room.created_at <= moment - interval '1 hour' then
    raise sqlstate 'PT410' using message = 'This lobby expired. Create a new room to play.';
  end if;

  if p_action = 'join' and member.user_id is null then
    if room.starts_at is not null then
      raise sqlstate 'PT409' using message = 'This round already started. Join the next room.';
    end if;
    if (select count(*) from bito_live_private.members where room_code = room.code) >= 8 then
      raise sqlstate 'PT409' using message = 'This room is full.';
    end if;
    insert into bito_live_private.members(room_code, user_id, display_name)
      values (room.code, learner, learner_name) returning * into member;
    update public.bito_live_rooms set revision = revision + 1 where code = room.code;
  elsif p_action = 'start' then
    if room.host_id <> learner then
      raise insufficient_privilege using message = 'Only the host can start this round.';
    end if;
    if room.starts_at is null then
      if (select count(*) from bito_live_private.members where room_code = room.code) < 2 then
        raise sqlstate 'PT409' using message = 'Invite one more player before starting.';
      end if;
      update public.bito_live_rooms
        set starts_at = moment + interval '3 seconds', ends_at = moment + interval '15 minutes 3 seconds',
            revision = revision + 1
        where code = room.code returning * into room;
    end if;
  elsif p_action = 'save' then
    if room.starts_at is null or moment < room.starts_at or moment >= room.ends_at or member.submitted_at is not null then
      raise sqlstate 'PT409' using message = 'This round is closed for answers.';
    end if;
    if (p_choice is not null and p_choice not between 0 and 3) or p_flagged is null or not exists (
      select from bito_live_private.questions where version = room.quiz_version and id = p_question
    ) then
      raise invalid_parameter_value using message = 'Choose a valid answer.';
    end if;
    insert into bito_live_private.answers(room_code, user_id, question_id, choice, flagged)
      values (room.code, learner, p_question, p_choice, p_flagged)
      on conflict (room_code, user_id, question_id) do update set choice = excluded.choice, flagged = excluded.flagged;
    return jsonb_build_object('saved', true);
  elsif p_action = 'submit' and member.submitted_at is null then
    if room.starts_at is null or moment < room.starts_at then
      raise sqlstate 'PT409' using message = 'Wait for the round to start.';
    end if;
    if moment < room.ends_at then
      update bito_live_private.members set submitted_at = moment
        where room_code = room.code and user_id = learner returning * into member;
      update public.bito_live_rooms set revision = revision + 1 where code = room.code;
    end if;
  end if;

  select count(*), count(submitted_at) into player_count, finished_count
    from bito_live_private.members where room_code = room.code;
  phase := case
    when room.starts_at is null then 'lobby'
    when moment < room.starts_at then 'starting'
    when moment >= room.ends_at or player_count = finished_count then 'results'
    when member.submitted_at is not null then 'waiting'
    else 'playing' end;

  select jsonb_agg(jsonb_build_object(
      'name', m.display_name, 'you', m.user_id = learner, 'host', m.user_id = room.host_id,
      'submitted', m.submitted_at is not null,
      'score', case when phase = 'results' then (
        select count(*) from bito_live_private.answers a join bito_live_private.questions q
          on q.id = a.question_id and q.version = room.quiz_version and q.correct = a.choice
        where a.room_code = room.code and a.user_id = m.user_id
      ) end
    ) order by m.joined_at, m.user_id)
    into players from bito_live_private.members m where m.room_code = room.code;

  if phase in ('playing', 'results') then
    select jsonb_agg(jsonb_build_object('id', q.id, 'prompt', q.prompt, 'choices', q.choices)
      || case when phase = 'results' then jsonb_build_object('correct', q.correct, 'explanation', q.explanation)
              else '{}'::jsonb end order by q.id)
      into questions from bito_live_private.questions q where q.version = room.quiz_version;
    select jsonb_object_agg(a.question_id, jsonb_build_object('choice', a.choice, 'flagged', a.flagged))
      into answers from bito_live_private.answers a where a.room_code = room.code and a.user_id = learner;
  end if;

  return jsonb_build_object('phase', phase, 'code', room.code, 'host', room.host_id = learner,
    'serverTime', moment, 'startsAt', room.starts_at, 'endsAt', room.ends_at, 'players', players,
    'questions', coalesce(questions, '[]'::jsonb), 'answers', coalesce(answers, '{}'::jsonb));
end;
$$;

revoke all on function public.bito_live_mock(text, text, integer, integer, boolean) from public, anon;
grant execute on function public.bito_live_mock(text, text, integer, integer, boolean) to authenticated;

commit;
