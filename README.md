# Baby Mystery – Crack the Code

Guests join one shared party, predict Team Pink or Team Blue, and solve five puzzles in a 25-minute round. The parent starts the game and controls when the synchronized reveal appears.

## Set up Supabase

1. Open your Supabase project. In **SQL Editor → New query**, paste the entire contents of [the party migration](supabase/migrations/202611300001_party.sql) and click **Run**. Run this migration once per project. It creates the initial waiting session, the team and parent tables, row-level security, and the server-only database functions.
2. In **Authentication → Users → Add user → Create new user**, enter the parent's email and a strong unique password. Enable **Auto Confirm User**, create the account, then copy its **User UID** from the Users list. Keep email/password sign-in enabled. Guests register teams in the app, so you can disable public Auth signups in the project's Auth settings.
3. In **SQL Editor → New query**, replace the example UUID below with the copied **User UID** and run the statement. Repeat this step for each authorized parent.

   ```sql
   insert into public.party_hosts (user_id)
   values ('00000000-0000-0000-0000-000000000000')
   on conflict (user_id) do nothing;
   ```

   To revoke host access, delete that user's row from `public.party_hosts`. Every host operation checks the allowlist again.

4. Get the **Project URL** from the project's **Connect** dialog. From **Settings → API Keys → Publishable and secret API keys**, copy the publishable key and a secret key. In the workspace root create or update `.env.local` using the following variable names.

   ```dotenv
   NEXT_PUBLIC_SUPABASE_URL=
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
   SUPABASE_SECRET_KEY=
   BABY_GENDER=
   PARTY_PUBLIC_URL=
   ```

   Set `BABY_GENDER` privately to `boy` or `girl`. Keep it and `SUPABASE_SECRET_KEY` on the server. The database stores only the countdown deadline, and the public API reads the result from the server environment after that deadline. The `.env*` rule in `.gitignore` covers the local credentials file.

5. Set `PARTY_PUBLIC_URL` to the origin guests can reach, such as your HTTPS site. For a local rehearsal across devices, use the development computer's LAN address as the origin, for example `http://192.168.1.50:3000`. Join the same network and open that address on a phone before the party. You can leave it blank to use the origin that opened the TV display. Use HTTPS for production and for parent sign-in over an untrusted network.

References [SQL Editor](https://supabase.com/docs/guides/database/tables), [Auth users](https://supabase.com/docs/guides/auth/users), and [Supabase API keys](https://supabase.com/docs/guides/getting-started/api-keys).

## Run on Windows

Install Node.js 24 or later. Run these commands in PowerShell from `D:\src\CrowdParty`.

```powershell
npm.cmd install
npm.cmd run dev
```

Open [the welcome page](http://localhost:3000). Restart Next.js after changing `.env.local`.

- **`/host`** gives authorized parents the start, pause, resume, reset and reveal controls. Reset removes teams, scores and the current reveal. Start reveal launches the five-second countdown.
- **`/display`** shows the guest QR code, predictions and reveal. **`/leaderboard`** shows live standings. The pages refresh from the same party state approximately once per second.
- **`/play`** resumes the current team's progress using its browser cookie. Use separate browser profiles or devices for separate teams. Browser data from Phase 1 has no shared scores to import.

## Verify

```powershell
npm.cmd test
npm.cmd run build
npm.cmd run test:integration
```

The test suites use disposable PostgreSQL and simulated Supabase HTTP endpoints. The HTTP suite runs the production build and exercises sign-in and host allowlisting, separate teams, stale submissions, puzzle skipping, memory timing, standings, the QR endpoint, and pre- and post-countdown reveal responses. It needs permission to bind two loopback ports and uses synthetic credentials.

For a hosted Supabase smoke test, sign in as the allowlisted parent in one browser profile, join opposite teams in two other profiles, and open the TV display. Start the game, answer a clue on one team and check its progress independently. Pause and resume, then select **Start reveal** and compare the countdown on the display and both play screens. Use a separate test project and a test value for `BABY_GENDER` if guests should remain unaware of the actual result.
