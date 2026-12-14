# Travel Portfolio

Static site (HTML/CSS/JS) + Supabase + Vercel.

## 1. Supabase
1. Create a project at supabase.com.
2. SQL Editor → paste `supabase/schema.sql` → Run.
3. Project Settings → API → copy the **Project URL** and **anon public key** into `js/config.js`.
4. Open `/admin.html` and sign in with a Supabase Authentication user to add, edit, or delete travels. The homepage displays up to two entries; the admin form allows a maximum of two.
5. Read contact messages in `messages`.

To enable `/admin.html`, create an Authentication user in Supabase → Authentication → Users. The admin page signs in by email and password.

## 2. GitHub
```bash
git init
git add .
git commit -m "Initial portfolio"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/portfolio.git
git push -u origin main
```

## 3. Vercel
1. vercel.com → Add New → Project → import the GitHub repo.
2. Framework preset: **Other**. No build command, output directory: leave blank.
3. Deploy. Every `git push` redeploys automatically.

## Notes
- Never put the `service_role` key in this project, only the anon key.
- Photos: paste any image URL into `image_url`, or upload to a public Supabase Storage bucket and use its URL.
