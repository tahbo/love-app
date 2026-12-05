# Behind The Wall — Blind Dating Pods

A *Love Is Blind*-inspired blind dating web app built with **Next.js App Router** and ready to deploy on **Vercel**.

## How It Works

1. **Minimal Entry**: Participants only enter their **First Name**, **Age (18+)**, and **City** — no photos, bios, or swiping.
2. **The Pod Lounge**: Matches live singles in the same city first (or across all cities) behind an opaque wall, and includes a **Solo Preview** mode to test a Pod Date right away.
3. **Inside The Pod**: Timed 5-minute blind conversations with a **+2m** extension button, curated **Pod Questions**, and a private **Gold Notebook** saved locally.
4. **The Reveal**: When both participants choose **Propose (Say Yes)**, the Golden Doors open to reveal each other and optionally exchange a post-reveal contact card.

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in two browser tabs (or incognito + normal window) to test real two-person matchmaking, or use **Solo Preview** in a single tab.

## Hosting on Vercel

1. Push this directory to GitHub (or deploy directly with `npx vercel`).
2. *(Recommended for live multi-user matchmaking across serverless instances)*: Connect **Upstash Redis** (or **Vercel KV**) in your Vercel project integrations and set:
   - `UPSTASH_REDIS_REST_URL`
   - `UPSTASH_REDIS_REST_TOKEN`
   Without Redis configured, the app automatically falls back to a local/in-memory preview store.
