# DEPLOY.md — Deploy GuardrailX on Render (free)

All of this is free: Render's free plan (512 MB) plus a free MongoDB Atlas database.
`render.yaml` in this repo sets up everything on Render.

| Part | Where it runs | Render name |
|---|---|---|
| React frontend | Render Static Site | `guardrailx-web` |
| Node backend | Render Free web service | `guardrailx-api` |
| Python ML service | Render Free web service (Docker) | `guardrailx-ml` |
| Database | MongoDB Atlas free M0 cluster | — |

You need: a GitHub account, a Render account (https://render.com), a MongoDB
Atlas account (https://www.mongodb.com/atlas) and a Groq API key
(https://console.groq.com).

---

## Step 1 — Create the free database (MongoDB Atlas)

1. In Atlas, create a free **M0** cluster.
2. **Database Access**: add a database user with a username and password.
3. **Network Access**: add IP `0.0.0.0/0`. Render's free plan has no fixed IP,
   so Atlas must accept connections from anywhere.
4. Click **Connect → Drivers** and copy the connection string. Put your
   password in it and add the database name `llm_security` before the `?`:
   ```
   mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/llm_security?retryWrites=true&w=majority
   ```

## Step 2 — Push the project to GitHub

```bash
git add -A
git commit -m "Render deployment"
git push
```
The trained model files (`ml-service/app/models/*.pkl`) are committed, so
Render doesn't have to train anything. `backend/.env` is **not** committed;
your secrets go into Render instead.

## Step 3 — Deploy on Render

1. Render Dashboard → **New → Blueprint** → pick your GitHub repo.
2. Render reads `render.yaml` and lists the 3 services. It asks for:
   - `MONGO_URI` (backend): the Atlas string from Step 1
   - `GROQ_API_KEY` (backend **and** ML service): your Groq key
3. Click **Apply**. The first build takes about 10–15 minutes (the ML Docker
   image is the slow one).

## Step 4 — Check the URLs (important)

`render.yaml` assumes Render gives the services these addresses:

- `https://guardrailx-ml.onrender.com`
- `https://guardrailx-api.onrender.com`

Open each service in the dashboard and check the URL at the top. If a name
was already taken, Render adds random letters (e.g. `guardrailx-api-x7k2.onrender.com`).
In that case:

- **guardrailx-api → Environment**: set `ML_SERVICE_URL` to the ML service's real URL.
- **guardrailx-web → Environment**: set `VITE_BACKEND_URL` to the backend's real URL,
  then **Manual Deploy → Clear build cache & deploy**. The frontend has to be
  rebuilt to pick up the new URL.

## Step 5 — Open it

Open the `guardrailx-web` URL, e.g. `https://guardrailx-web.onrender.com`.

To check the services directly:
- `https://guardrailx-api.onrender.com/api/health`: `ml_service.model_loaded` and
  `mongodb.state: connected` should be true/connected
- `https://guardrailx-ml.onrender.com/health`: `"model_loaded": true`

---

## What to expect on the free plan

- **Sleeping:** free services go to sleep after 15 minutes without visitors.
  The first visit after that takes **about 1–2 minutes** while the backend and
  ML service wake up. The page starts waking them as soon as it opens, so give
  it a moment before sending the first prompt.
- **750 free hours/month** are shared by both web services. Sleeping time
  doesn't count, so this is plenty for demos.
- **Person-name redaction is off on Render.** spaCy's name detection
  (finance mode) needs about 70 MB more than 512 MB allows, so it's disabled
  with `ENABLE_SPACY_NER=false`. Emails, card numbers, API keys, IBANs, SSNs and
  phone numbers are still redacted. Locally it stays on.
- **Uploads:** image/document/audio/video checks work. Keep files small: the
  free plan has very little CPU, so OCR and video can take a while.

## Updating

Push to GitHub. Render redeploys each service automatically.

## Troubleshooting

| Problem | Fix |
|---|---|
| First prompt fails or times out | The services were asleep. Wait a minute and try again. |
| `/api/health` shows `mongodb: connecting` | `MONGO_URI` is wrong, or Atlas Network Access doesn't include `0.0.0.0/0`. |
| `/api/health` shows `ml_service: unreachable` | `ML_SERVICE_URL` on the backend doesn't match the ML service's real URL (Step 4). |
| Browser console shows requests to `localhost:5000` | `VITE_BACKEND_URL` wasn't set when the frontend was built. Set it, then clear the cache and redeploy. |
| ML service restarts with "Out of memory" | Make sure `ENABLE_SPACY_NER` is `false` on `guardrailx-ml`. |
| Chat says the LLM provider failed | Check `GROQ_API_KEY` on `guardrailx-api`. |

---

## Other ways to run it

- **On your own computer:** see `SETUP.md` (Docker or no Docker).
- **Your own server/VPS:** `docker compose up --build` from `SETUP.md` works
  there too.
