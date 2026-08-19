# LuckGem Launch 6.0

This patch prepares the current LuckGem project for a single-instance Render production launch with persistent CMS data/uploads.

## 1. Apply locally

From the current LuckGem project root:

```powershell
Set-ExecutionPolicy -Scope Process Bypass
.\luckgem-launch-6.0\prepare-luckgem-launch-6.0.ps1
npm audit --omit=dev
```

Do not deploy if `npm audit --omit=dev` reports a high/critical production vulnerability until it is reviewed.

## 2. Push the CURRENT local project

The connected GitHub repository is `corey566/luckgem`, but the online copy is older than the locally patched project.

Make sure `.env` is ignored before adding files:

```powershell
git check-ignore .env
```

Push a non-destructive launch branch first:

```powershell
git init
git branch -M launch-2026-08-18
git remote remove origin 2>$null
git remote add origin https://github.com/corey566/luckgem.git
git fetch origin
git add .
git reset -- .env
git commit -m "Prepare LuckGem production launch"
git push -u origin launch-2026-08-18
```

## 3. Render

Create a Blueprint/Web Service from `corey566/luckgem`, branch `launch-2026-08-18`, using `render.yaml`.

Required secret values in the Render Dashboard:

- `ADMIN_PASSWORD`
- `GROQ_API_KEY`
- `CLIENT_ORIGIN` (start with the generated `https://<service>.onrender.com`, then update to the final custom domain)

Also copy any production email/review/API variables from your local `.env` into Render without committing the file.

## 4. Smoke test

- `/api/health`
- homepage
- jewellery + gemstone catalogue/detail pages
- Aurora
- enquiry submission and email
- Admin login/edit
- media upload, then restart/redeploy and confirm media remains
- quote link
- robots.txt and sitemap.xml
- mobile navigation and sales dock

## 5. Custom domain

After smoke testing the Render URL, add the final LuckGem domain in Render and update `CLIENT_ORIGIN` to that HTTPS origin.
