# Free Supabase backend (0 budget)

The site runs fully without this. Follow these steps when you want real
accounts, audio uploads and server-side orders instead of browser-local
demo data.

## 1. Create the project (free)

1. Go to <https://supabase.com> and sign up (free tier is fine).
2. **New project** - pick a name/region, set a database password, wait for
   it to provision.

## 2. Run the schema

1. In your project: **SQL Editor -> New query**.
2. Paste the whole of [`schema.sql`](schema.sql) and click **Run**.
   This creates `profiles`, `beats`, `orders`, `beat_uploads` tables,
   row-level-security policies, and a public `beat-audio` storage bucket.

## 3. Connect the site

1. **Settings -> API**: copy the **Project URL** and the **anon public** key.
   (Never publish the `service_role` key - it's a full-admin secret.)
2. Paste them into `../../js/config.js`:

   ```js
   window.BV_SUPABASE = {
     url: "https://YOUR-PROJECT.supabase.co",
     anonKey: "YOUR-ANON-KEY"
   };
   ```

3. Commit and push - GitHub Pages redeploys automatically.

The anon key is safe to commit *only because* the schema's row-level
security policies restrict what it can do: anyone may insert an order or
upload submission, but producers can only read/edit their own rows.

## 4. Turn on email login (producer accounts)

1. **Authentication -> Providers -> Email**: enable it.
2. Optional but recommended: keep "Confirm email" on.
3. When a user signs up, insert their profile row (the policies allow it):

   ```sql
   insert into public.profiles (id, display_name, slug)
   values (auth.uid(), 'Producer Name', 'producer-name');
   ```

## How the site uses it

- `js/backend.js` mirrors every checkout order to the `orders` table and
  every submission to `beat_uploads`.
- `uploadBeatFile()` stores audio in the `beat-audio` bucket (path per user).
- `signInWithEmail()` sends a magic-link login email.
- If Supabase is unreachable or unconfigured, everything falls back to the
  browser-local store in `js/store.js` - the site never breaks.
- The storage policy only allows signed-in users to upload audio, so
  producers must use the magic-link login first; otherwise the submission
  details are saved server-side but the file upload is rejected (the upload
  form tells them). Real payments are not included - connect Paystack or
  Stripe in `js/app.js` (`initCheckout`) when ready to charge cards.

## Free-tier limits to know

Supabase free projects pause after inactivity and have database/storage
caps. That's fine for launch and validation; upgrade only if traffic
demands it.
