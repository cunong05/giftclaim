# GiftClaim

GiftClaim is a shared family wishlist with claim-to-avoid-duplicates, built for Netlify Unwrapped Track 1 (theme: Gifting).

## What it does

- Create a wishlist with one click and share a single link with your family.
- Anyone with the link can add wishes (title, optional link, price, and who the gift is for).
- Anyone with the link can claim a wish with their name, so nobody buys the same gift twice.
- A live budget meter shows the total price of wishes versus the claimed amount.
- A "Surprise me" button picks a random unclaimed wish to buy.
- No login. Lists are public to anyone with the link, and the UI says so.

## How it uses Netlify

- **Netlify Functions (Netlify Server):** all list logic lives in serverless functions under `netlify/functions/`. Every rule is enforced server-side, never only in the browser: name and title lengths, URL format, price range, claim ownership, and the rule that an already claimed wish cannot be claimed again.
- **Netlify Blobs:** lists are stored as one JSON blob per list in the store named `giftclaim`, at key `list:<id>`. Each list id is a server-generated 6 character lowercase alphanumeric code.
- **Static hosting:** the frontend is plain HTML, CSS, and JavaScript in `public/`, with no framework and no build step.

## API

| Endpoint | Method | Description |
| --- | --- | --- |
| `/api/create-list` | POST | Create a list: `{ name }` returns `{ id, name, shareUrl }` |
| `/api/get-list?id=CODE` | GET | Fetch a list with its wishes, 404 if unknown |
| `/api/add-wish` | POST | Add a wish to a list |
| `/api/claim` | POST | Claim a wish by name, 400 if already claimed |
| `/api/unclaim` | POST | Unclaim a wish, only by the person who claimed it |
| `/api/pick?id=CODE` | GET | A random unclaimed wish, 404 when none are left |

## Run locally

```bash
npm install
npx netlify dev
```

Then open http://localhost:8888 in a browser.

## Deploy

Connect the repo to Netlify, or run `netlify deploy --prod`. No environment variables are needed. Blobs work automatically on Netlify.
