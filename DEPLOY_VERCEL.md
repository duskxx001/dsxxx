# Deploy JoyStickLovers to Vercel

This project is an Express + MongoDB app. It is already prepared for Vercel:

- `api/[...path].js` — serverless entry point for every `/api/*` request.
- `vercel.json` — serves the storefront (`2.html`) at `/`.
- `lib/app.js` — exports the Express app and reuses one MongoDB connection.

## 1. Push the code to GitHub

The local folder does not have a git repository yet. From this project folder:

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/duslxxx001/dsxxx.git
git push -u origin main
```

`node_modules/` and `.env` are ignored, so they will not be pushed. Use a
GitHub Personal Access Token (or GitHub Desktop / GitHub CLI) when Git asks for
a password — GitHub does not accept normal account passwords.

## 2. Import the repository in Vercel

1. Open <https://vercel.com/new>.
2. Choose **Import Git Repository** and pick `duslxxx001/dsxxx`.
3. If Vercel says **"No Git Repositories Found"**, click the account menu in the
   import box → **Adjust GitHub App Permissions** (or Settings → Git →
   Configure) and grant Vercel access to `dsxxx`. An empty repository may also
   not appear until the first push is done.
4. Framework preset: **Other**.
5. Build command: leave empty.
6. Output directory: leave empty.
7. Add an environment variable (see below).
8. Click **Deploy**.

## 3. Add the MongoDB environment variable

In Vercel: **Project → Settings → Environment Variables**

| Name | Value |
| --- | --- |
| `MONGODB_URI` | the `mongodb+srv://...` value from your local `.env` |

Apply it to **Production**, **Preview**, and **Development**, then redeploy.

The `.env` file is intentionally not committed, so without this variable the
API returns `503 Database is not connected`.

## 4. Allow Vercel to reach MongoDB Atlas

Vercel functions use changing IP addresses. In MongoDB Atlas:

**Network Access → Add IP Address → Allow access from anywhere (`0.0.0.0/0`)**

Otherwise the deployed API cannot connect to the database.

## 5. Verify the deployment

After the deploy finishes, open:

- `https://<your-project>.vercel.app/` — the storefront
- `https://<your-project>.vercel.app/api/health` — should show
  `{"ok":true,"db":"connected"}`

If `/api/health` shows `db:"disconnected"`, check step 3 and step 4.

## Alternative: deploy from the command line

```bash
npm i -g vercel
vercel login
vercel --prod
```

The CLI also asks for the project settings and lets you add `MONGODB_URI`
during setup. A CLI deploy does not require the GitHub push, but Vercel will not
auto-deploy future changes unless the project is connected to the repository.

## Notes

- `2.html` still sends orders to `/api/orders`; the Vercel function and MongoDB
  handle them.
- The frontend keeps a local product list as a fallback if `/api/products` is
  unavailable, but saving orders and adding products require MongoDB.
- Product photo uploads are stored as data URLs; keep them under ~3 MB because
  Vercel has a request body size limit.
