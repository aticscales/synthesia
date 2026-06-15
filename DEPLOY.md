# CRM Deployment Guide

## What You Need
- Supabase account (free) — database + auth
- Vercel account (free) — hosting
- GitHub account — stores the code
- Domain (optional) — yourdomain.com

---

## Step 1: Supabase Setup (5 min)

1. Go to **supabase.com** → Sign up
2. Create new project, name it `crm`, set password, pick region
3. Go to **SQL Editor** → paste contents of `supabase/schema.sql` → click **Run**
4. Should say "Success. No rows returned"
5. Go to **Settings → API Keys** and save:
   - **Project URL**: `https://xxxxx.supabase.co`
   - **Publishable key**: `sb_publishable_...`
   - **Secret key**: `sb_secret_...` (for Zapier only)

## Step 2: Deploy to Vercel (5 min)

1. Push this project to a GitHub repo
2. Go to **vercel.com** → Sign up with GitHub
3. Import your repo
4. Add Environment Variables:
   - `VITE_SUPABASE_URL` = your project URL
   - `VITE_SUPABASE_ANON_KEY` = your publishable key
5. Click Deploy — wait 1 min
6. Your app is live!

## Step 3: Connect Domain (optional)

1. In Vercel → project → Settings → Domains
2. Add your domain
3. Add DNS records at your registrar
4. Done in ~15 min

## Step 4: Make Yourself Admin

After signing up at your live URL, run this in Supabase SQL Editor:

```sql
UPDATE public.profiles
SET role = 'super_admin'
WHERE email = 'YOUR_EMAIL@example.com';
```

Now you'll see the "Team" tab in the sidebar to manage all clients.

## Step 5: Connect Facebook Ads via Zapier

For each client:
1. zapier.com → New Zap
2. Trigger: Facebook Lead Ads → New Lead
3. Action: Webhooks → POST
4. URL: `https://YOUR_PROJECT.supabase.co/rest/v1/leads`
5. Headers:
   - `apikey`: your SECRET key
   - `Authorization`: `Bearer YOUR_SECRET_KEY`
   - `Content-Type`: `application/json`
   - `Prefer`: `return=representation`
6. Body: `{"user_id":"CLIENT_UUID","name":"{{full_name}}","email":"{{email}}","phone":"{{phone_number}}","vehicle":"{{vehicle}}","source":"Facebook","status":"new"}`

Find client UUID in Supabase → Table Editor → profiles

## Monthly Costs

| Service  | Free Tier           | Paid       |
|----------|---------------------|------------|
| Supabase | 50K rows, 500MB     | $25/mo     |
| Vercel   | Unlimited deploys   | Free       |
| Zapier   | 100 tasks/mo        | $20/mo     |
| Domain   | —                   | $10-15/yr  |
