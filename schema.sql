-- Jagadguru English Medium School, Dehugoan
-- Backend schema for Supabase (PostgreSQL). Run this whole file once in the SQL Editor.
-- Logins: a User ID such as JEMS1001 maps to the email jems1001@jems.school inside Supabase Auth.

-- ========== TABLES ==========
create table if not exists classes (
  id uuid primary key default gen_random_uuid(),
  grade int not null check (grade between 1 and 10),
  division text not null check (division in ('A','B','C','D')),
  unique (grade, division)
);

create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  user_code text unique not null,          -- ADMIN, JEMS1001, STF101
  role text not null check (role in ('admin','teacher','student')),
  full_name text not null
);

create table if not exists students (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,               -- JEMS1001
  full_name text not null,
  class_id uuid references classes(id),
  roll_no int,
  dob date,
  blood_group text,
  parent_name text,
  parent_mobile text,
  photo_path text,
  status text not null default 'active' check (status in ('active','left','transferred','passed_out')),
  user_id uuid unique references auth.users(id) on delete set null
);

create table if not exists staff (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,               -- STF101
  full_name text not null,
  subject text,
  qualification text,
  experience text,
  photo_path text,
  status text not null default 'active' check (status in ('active','left')),
  user_id uuid unique references auth.users(id) on delete set null
);

create table if not exists staff_classes (
  staff_id uuid references staff(id) on delete cascade,
  class_id uuid references classes(id) on delete cascade,
  is_class_teacher boolean not null default false,
  primary key (staff_id, class_id)
);

create table if not exists attendance (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students(id) on delete cascade,
  day date not null,
  status text not null check (status in ('P','A','L')),
  marked_by uuid default auth.uid(),
  unique (student_id, day)
);

create table if not exists homework (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references classes(id) on delete cascade,
  subject text not null,
  description text not null,
  due_date text,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);

create table if not exists homework_done (
  homework_id uuid references homework(id) on delete cascade,
  student_id uuid references students(id) on delete cascade,
  primary key (homework_id, student_id)
);

create table if not exists notices (
  id uuid primary key default gen_random_uuid(),
  class_id uuid references classes(id) on delete cascade,  -- null means the whole school
  title text not null,
  body text,
  urgent boolean not null default false,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);

create table if not exists notice_reads (
  notice_id uuid references notices(id) on delete cascade,
  student_id uuid references students(id) on delete cascade,
  primary key (notice_id, student_id)
);

create table if not exists fees (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students(id) on delete cascade,
  name text not null,
  amount numeric(10,2) not null check (amount > 0),
  due_date text,
  paid boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists payments (
  id uuid primary key default gen_random_uuid(),
  fee_id uuid not null references fees(id) on delete cascade,
  method text,
  gateway_ref text,                         -- the payment gateway's transaction id
  amount numeric(10,2) not null,
  paid_at timestamptz not null default now()
);

create table if not exists marks (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students(id) on delete cascade,
  exam text not null,
  subject text not null,
  marks numeric(6,2) not null,
  out_of numeric(6,2) not null check (out_of > 0),
  unique (student_id, exam, subject)
);

create table if not exists timetable (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references classes(id) on delete cascade,
  day int not null check (day between 0 and 5),   -- 0 = Monday
  period int not null check (period between 1 and 8),
  start_time text,
  subject text,
  teacher_name text,
  unique (class_id, day, period)
);

create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students(id) on delete cascade,
  sender text not null check (sender in ('parent','teacher')),
  body text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_students_class on students(class_id);
create index if not exists idx_attendance_day on attendance(day);
create index if not exists idx_fees_student on fees(student_id);
create index if not exists idx_marks_student on marks(student_id);
create index if not exists idx_messages_student on messages(student_id, created_at);

-- Classes 1 to 10, divisions A, B, C
insert into classes(grade, division)
select g, d from generate_series(1,10) g, unnest(array['A','B','C']) d
on conflict do nothing;

-- ========== HELPER FUNCTIONS ==========
create or replace function jems_role() returns text
language sql stable security definer set search_path = public as
$$ select role from profiles where id = auth.uid() $$;

create or replace function jems_student_id() returns uuid
language sql stable security definer set search_path = public as
$$ select id from students where user_id = auth.uid() and status = 'active' $$;

create or replace function jems_student_class() returns uuid
language sql stable security definer set search_path = public as
$$ select class_id from students where user_id = auth.uid() and status = 'active' $$;

create or replace function jems_teacher_classes() returns setof uuid
language sql stable security definer set search_path = public as
$$ select sc.class_id from staff_classes sc join staff s on s.id = sc.staff_id
   where s.user_id = auth.uid() and s.status = 'active' $$;

create or replace function jems_teacher_student(sid uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from students st where st.id = sid
     and st.class_id in (select jems_teacher_classes())) $$;

-- ========== ROW LEVEL SECURITY ==========
alter table classes enable row level security;
alter table profiles enable row level security;
alter table students enable row level security;
alter table staff enable row level security;
alter table staff_classes enable row level security;
alter table attendance enable row level security;
alter table homework enable row level security;
alter table homework_done enable row level security;
alter table notices enable row level security;
alter table notice_reads enable row level security;
alter table fees enable row level security;
alter table payments enable row level security;
alter table marks enable row level security;
alter table timetable enable row level security;
alter table messages enable row level security;

-- Admin can do everything on every table
do $$
declare t text;
begin
  foreach t in array array['classes','profiles','students','staff','staff_classes','attendance','homework',
    'homework_done','notices','notice_reads','fees','payments','marks','timetable']
  loop
    execute format('drop policy if exists admin_all on %I', t);
    execute format('create policy admin_all on %I for all to authenticated using (jems_role() = ''admin'') with check (jems_role() = ''admin'')', t);
  end loop;
end $$;

-- Everyone signed in can read classes, the staff list and staff-class links
create policy read_classes on classes for select to authenticated using (jems_role() is not null);
create policy read_staff on staff for select to authenticated using (jems_role() is not null and status = 'active');
create policy read_staff_classes on staff_classes for select to authenticated using (jems_role() is not null);

-- Profiles: read your own
create policy own_profile on profiles for select to authenticated using (id = auth.uid());

-- Students: teachers see their classes, a student sees only their own record
create policy teacher_students on students for select to authenticated
  using (jems_role() = 'teacher' and class_id in (select jems_teacher_classes()));
create policy own_student on students for select to authenticated using (user_id = auth.uid());

-- Attendance
create policy teacher_attendance on attendance for all to authenticated
  using (jems_role() = 'teacher' and jems_teacher_student(student_id))
  with check (jems_role() = 'teacher' and jems_teacher_student(student_id));
create policy own_attendance on attendance for select to authenticated using (student_id = jems_student_id());

-- Homework
create policy teacher_homework on homework for all to authenticated
  using (jems_role() = 'teacher' and class_id in (select jems_teacher_classes()))
  with check (jems_role() = 'teacher' and class_id in (select jems_teacher_classes()));
create policy student_homework on homework for select to authenticated using (class_id = jems_student_class());
create policy own_homework_done on homework_done for all to authenticated
  using (student_id = jems_student_id()) with check (student_id = jems_student_id());
create policy teacher_homework_done on homework_done for select to authenticated
  using (jems_role() = 'teacher' and jems_teacher_student(student_id));

-- Notices
create policy teacher_read_notices on notices for select to authenticated
  using (jems_role() = 'teacher' and (class_id is null or class_id in (select jems_teacher_classes())));
create policy teacher_post_notices on notices for insert to authenticated
  with check (jems_role() = 'teacher' and class_id in (select jems_teacher_classes()));
create policy student_notices on notices for select to authenticated
  using (jems_role() = 'student' and (class_id is null or class_id = jems_student_class()));
create policy own_notice_reads on notice_reads for all to authenticated
  using (student_id = jems_student_id()) with check (student_id = jems_student_id());

-- Fees and payments: students can only read their own. Payments are written by the server (service role).
create policy own_fees on fees for select to authenticated using (student_id = jems_student_id());
create policy own_payments on payments for select to authenticated
  using (exists (select 1 from fees f where f.id = payments.fee_id and f.student_id = jems_student_id()));

-- Marks
create policy teacher_marks on marks for all to authenticated
  using (jems_role() = 'teacher' and jems_teacher_student(student_id))
  with check (jems_role() = 'teacher' and jems_teacher_student(student_id));
create policy own_marks on marks for select to authenticated using (student_id = jems_student_id());

-- Timetable
create policy teacher_timetable on timetable for select to authenticated
  using (jems_role() = 'teacher' and class_id in (select jems_teacher_classes()));
create policy student_timetable on timetable for select to authenticated using (class_id = jems_student_class());

-- Chat between a student's parent and the class teacher
create policy student_messages_read on messages for select to authenticated using (student_id = jems_student_id());
create policy student_messages_send on messages for insert to authenticated
  with check (student_id = jems_student_id() and sender = 'parent');
create policy teacher_messages_read on messages for select to authenticated
  using (jems_role() = 'teacher' and jems_teacher_student(student_id));
create policy teacher_messages_send on messages for insert to authenticated
  with check (jems_role() = 'teacher' and jems_teacher_student(student_id) and sender = 'teacher');

-- ========== PHOTO STORAGE (private bucket) ==========
insert into storage.buckets (id, name, public) values ('photos', 'photos', false) on conflict do nothing;
create policy photos_read on storage.objects for select to authenticated
  using (bucket_id = 'photos' and jems_role() is not null);
create policy photos_admin_write on storage.objects for all to authenticated
  using (bucket_id = 'photos' and jems_role() = 'admin')
  with check (bucket_id = 'photos' and jems_role() = 'admin');
