# Account setup: Supabase and Cloudflare

*For the owner, on Windows 11. About 30 minutes. Checked 2026-12-21.*

You'll make two free accounts (Supabase holds the database of places, Cloudflare hosts the website), create two Supabase projects (**staging** to practise on, **production** for the live site), and connect the laptop to them. Everything here is free, with no card. Do the steps in order.

**Terms used here**

- **Project:** one separate Supabase database. You'll have two.
- **Publishable key:** a key the website may use to read public data. It is *not* secret.
- **Secret key and database password:** these *are* secret. Type them only into `.env` on your laptop, never into chat.

---

## Step 1: Create the Supabase account and projects

**Why:** staging is where changes get tested first. Production is the one the live site uses.

1. Go to supabase.com and sign up on the **free plan**. No card is needed.
2. Create a project named `fooddataviz-staging`, region **West US (Oregon)**.
3. Create a second project named `fooddataviz-prod`, same region.
4. When each project asks for a database password, save it in your password manager.

---

## Step 2: Lock down sign-up in both projects

**Why:** only you should be able to sign in. Friends will get access later by invitation.

1. In **both** projects, open the project. In the left menu, click **Authentication**.
2. Open **Sign In / Providers** (the label may read "Providers").
3. Turn **off** "Allow new users to sign up".
4. Make sure the **Email** provider stays **on**.
5. Go to **Authentication → Users**. Click **Invite user** and enter your own email address.

If the screen looks different, look for the words **Authentication**, **Users** and **Invite**.

---

## Step 3: Send two public values per project to chat

**Why:** the orchestrator (the AI assistant running the setup) needs these to fill in the laptop's settings file.

For **each** project:

1. Open the project. Click **Project Settings** (the gear icon, bottom left).
2. Open **API Keys** or **Data API** (the label changes over time).
3. Copy the **Project URL**. It looks like `https://abcdefgh.supabase.co`.
4. Copy the **publishable** key. It starts with `sb_publishable_`. Don't copy any key labelled **secret**.
5. Paste both into chat, marked as staging or production.

**Only these two values go into chat.** Everything else (secret keys and database passwords) stays on your laptop.

---

## Step 4: Fill in the settings file `.env`

**Why:** `.env` holds the values the tools need. Git ignores it, so it never goes to GitHub. GitHub doesn't need these values, because the tests run without them.

1. The orchestrator creates `.env` in the repo folder and fills in the public values from Step 3.
2. In PowerShell, from the repo folder, run:

   ```powershell
   notepad .env
   ```

3. Paste each secret value on the line with its name, after the `=` sign:
   - `STAGING_SUPABASE_SECRET_KEY`: the **secret** key of the staging project
   - `PROD_SUPABASE_SECRET_KEY`: the **secret** key of the production project
   - `STAGING_DB_PASSWORD`: the database password for staging
   - `PROD_DB_PASSWORD`: the database password for production
4. Leave `STAGING_SITE_URL` **empty**. It gets filled in a later step.
5. Save (**Ctrl+S**) and close Notepad.

The secret keys sit on the same **API Keys** or **Data API** page as the publishable key. Look for the label **secret**.

---

## Step 5: Log in to Cloudflare and Supabase from the laptop

**Why:** the tools need your permission, given once in your web browser, to publish the website and manage the database.

1. Go to cloudflare.com and sign up on the **free plan**. No card is needed.
2. In PowerShell, from the repo folder, run:

   ```powershell
   npx wrangler login
   ```

   A browser tab opens. Sign in to Cloudflare and click **Allow**. Return to PowerShell and wait for "Successfully logged in".

3. Run:

   ```powershell
   npx supabase login
   ```

   Approve the browser tab that opens, then return to PowerShell.

**If npx asks** "Need to install the following packages … Ok to proceed?", type `y` and press Enter. It's normal the first time.

---

## Step 6: Checks, and one email test for you

**Why:** this confirms the accounts and the settings file are connected, without anyone printing a secret.

The orchestrator runs these checks:

- `npx supabase projects list` shows both projects.
- `npx wrangler whoami` shows your Cloudflare account.
- A one-line check confirms every name in `.env` has a value, except `STAGING_SITE_URL`. It never shows the values.

**What you'll be asked to do:**

1. Open the **staging** project in the Supabase dashboard.
2. Go to **Authentication → Users** and find your email address.
3. Open that row's menu and look for **Send magic link**. Click it.
4. Check your inbox (and spam), then tell the orchestrator whether the sign-in email arrived.
