# Valley Ridge SOP Builder

A focused one-page SOP configuration web app for Valley Ridge Group clients. This version is intentionally limited to the SOP Builder so the workflow can be refined before adding auth, databases, dashboards, or CRM integrations.

## What is included

- Next.js App Router scaffold with TypeScript and Tailwind CSS
- One-page SOP Builder at `/`
- Company Information, Leads, Presale, Production, and Post Sale sections
- Yes/No service toggles with conditional SOP options
- Automatic vs manual workflow logic
- Required manual-workflow agreement validation
- Other/Custom detail fields
- Google Maps target-area selector for insurance cold call outreach
- Local-state JSON preview after saving
- Mobile-responsive card layout

## Local setup

Install dependencies:

```bash
npm install
```

Run the app:

```bash
npm run dev
```

Open `http://localhost:3000`.

## Google Maps setup

The Insurance Cold Call Outreach section includes an interactive Google Maps bubble selector. To enable it in Vercel, add this environment variable:

```bash
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your-google-maps-browser-api-key
```

The key should have the Maps JavaScript API enabled. If the key is missing, the app shows a manual target-area input so the form can still be reviewed.

## GitHub and Vercel deployment

When uploading to GitHub, extract the zip first and upload the project files, not the zip file itself. The repository root must contain:

- `package.json`
- `app/page.tsx`
- `app/layout.tsx`
- `next.config.mjs`
- `vercel.json`

In Vercel project settings, leave Root Directory blank if those files are at the top level of the repository. If you placed this project inside a subfolder, set Root Directory to that subfolder name.

If Vercel shows a successful deployment but the site returns `404_NOT_FOUND`, the most common cause is that Vercel is pointed at the wrong root directory or the GitHub repository contains only the zip file instead of the extracted app files.

## Next steps

1. Refine the SOP Builder language and defaults.
2. Add persistence once the form shape is approved.
3. Add authentication and client accounts after the builder workflow is stable.
4. Add CRM integration placeholders only after the SOP data model is settled.
