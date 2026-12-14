# SoftCreation Secret Santa 2026 (Project Santa 26)

Complete web application (Employee PWA + Admin Center + Public TV Live Board) backed by Supabase (`secretsanta_*` tables) and ready to host on GitHub Pages.

## 1. Setup Supabase Database
1. Open your Supabase project -> **SQL Editor**.
2. Paste and run `supabase/001_secretsanta_schema.sql`.
3. (Optional) Run `supabase/002_sample_seed.sql` to test with sample staff & catalogue items.

## 2. Push to GitHub (`https://github.com/Neth8/Secret_Santa.git`)
```bash
git init
git add .
git commit -m "Initial SoftCreation Secret Santa 2026 app"
git branch -M main
git remote add origin https://github.com/Neth8/Secret_Santa.git
git push -u origin main
```

## 3. Host on GitHub Pages (Public Repo)
1. Go to `https://github.com/Neth8/Secret_Santa/settings/secrets/actions` and add two Repository Secrets:
   - `VITE_SUPABASE_URL` -> your Supabase Project URL
   - `VITE_SUPABASE_ANON_KEY` -> your Supabase `anon` public key
2. Go to `https://github.com/Neth8/Secret_Santa/settings/pages` -> under **Build and deployment**, set **Source** to **GitHub Actions**.
3. Re-run or push a commit to `main`. Your live app will be published at `https://neth8.github.io/Secret_Santa/`.
