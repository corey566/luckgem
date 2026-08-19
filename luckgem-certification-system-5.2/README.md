# LuckGem Certification System 5.2

Apply this on top of the current LuckGem project. The patch is incremental: it does not replace the current Aurora/Groq engine; it only adds the certification knowledge collection to it.

## PowerShell

From the LuckGem project root:

```powershell
Set-ExecutionPolicy -Scope Process Bypass
.\luckgem-certification-system-5.2\apply-certification-system-5.2.ps1
npm run dev
```

The patch makes a timestamped backup before changing existing files.

## Added routes

- `/learn/certification`
- `/learn/certification/:slug`

## Added CMS collection

- `certificationTopics` — 50 seeded topics, editable in Admin.

## Added logo directory

- `public/assets/certifications/transparent/`

See `CERTIFICATION-SYSTEM-5.2.md` and `RESPONSIVE-AUDIT-5.2.md` for the full implementation notes.
