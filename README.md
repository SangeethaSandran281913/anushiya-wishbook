# Anushiya's Little Wishbook ♡

Next.js + Tailwind. Wishes are saved in Anushiya's browser and synced to a private Google Sheet that only you own.

## 1. Google Sheet
1. Open your sheet > Extensions > Apps Script. Paste `apps-script.gs`.
2. Change `SECRET` to a long random text and save.
3. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone. Copy the URL.
4. Set the sheet's General access to Restricted (Share button).

## 2. Run locally (optional)
```
npm install
cp .env.example .env.local   # fill in both values
npm run dev
```

## 3. Deploy on Vercel
1. Push this folder to a GitHub repo.
2. vercel.com > Add New > Project > import the repo > Deploy.
3. Settings > Environment Variables: add `SHEETS_URL` and `SYNC_SECRET` (same text as SECRET in the script).
4. Redeploy. Open the site, add a wish, wait a few seconds, check the "Wishes" and "Log" tabs in your sheet.

Notes
- Her list lives in her browser. Clearing browser data or switching phones starts a fresh list (your sheet keeps the last version).
- Free Vercel Hobby and Google Sheets are enough for this.
