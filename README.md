# School backend (Supabase)

This folder holds the backend for the Jagadguru English Medium School app. It has not been run or tested yet, because it needs your own Supabase account. Follow the steps below and tell me or your developer about any error message.

## What is inside
- `schema.sql`: all tables, security rules (who can see what) and the private photo storage.
- `functions/manage-user/index.ts`: a server function so the admin can create logins and reset passwords.

## What it covers
Logins and roles (admin, teacher, student), classes 1 to 10 with divisions A, B, C, students, staff and their classes, daily attendance, homework, notices, fees and payments, marks, timetable, and parent-teacher chat, plus private photo storage.

Not included yet: events, gallery, library, clubs, online tests, feedback, meetings, documents, bus tracking, AI, and the payment gateway link. These follow the same pattern and can be added.

## Who can see what
- **Admin:** everything.
- **Teacher:** only the classes assigned to them (students, attendance, homework, marks, timetable, chat), plus the staff list.
- **Student or parent:** only their own record, their class's homework, notices and timetable, their own fees, marks and attendance.
- Students cannot mark a fee as paid. Only the server can, after the payment gateway confirms.

## Setup steps
1. Create a free project at supabase.com. Choose a region close to India.
2. Open **SQL Editor**, paste all of `schema.sql`, and run it.
3. Open **Authentication, Users, Add user**. Use the email `admin@jems.school` and a strong password of 8 or more characters. Tick "Auto confirm". Then run this in the SQL Editor:

```sql
insert into profiles (id, user_code, role, full_name)
select id, 'ADMIN', 'admin', 'School Admin' from auth.users where email = 'admin@jems.school';
```

4. Install the Supabase CLI, then from this folder run:

```
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase functions deploy manage-user
```

5. Add the students and teachers (rows in `students` and `staff` with their `code`, such as JEMS1001 and STF101). Then the admin calls `manage-user` with `action: 'create'` to make each login. The password is returned once, so show it to the admin and hand it over.
6. In the Supabase dashboard, copy the **Project URL** and the **anon key**. These go into the app.

## How the app signs in
The app turns the User ID into an email and signs in with Supabase:

```js
const { data, error } = await supabase.auth.signInWithPassword({
  email: id.toLowerCase() + '@jems.school',
  password
});
```

The admin signs in with `ADMIN` and the password set in step 3.

## What still has to be done
- The app screens must be changed to read and write this database, instead of the Claude link storage. A developer needs to do this.
- Phone alerts (Firebase Cloud Messaging), SMS (MSG91, needs DLT registration), online fee payments (Razorpay, needs a webhook that records a row in `payments` and sets `fees.paid`) and GPS bus tracking are separate services.
- Before real students use it, test the security rules by signing in as a student and as a teacher and checking they cannot see other classes' data.
- Check Supabase's current limits and pricing for your expected number of users.
