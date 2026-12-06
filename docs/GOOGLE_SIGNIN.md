# Sign in with Google

The account pop-up (navbar → Account) offers email sign-in, sign-up and "Sign in with Google".
The Google button stays greyed out ("soon") until these two settings exist.

1. Google Cloud Console → APIs & Services → Credentials → Create credentials → OAuth client ID.
   - Application type: Web application
   - Authorised redirect URIs:
     - `https://tbilisi-market.netlify.app/api/commerce/google/callback`
     - `http://localhost:3000/api/commerce/google/callback` (local testing)
   - OAuth consent screen: app name "თბილისი მარკეტი", scopes `openid` and `email`.
2. Netlify → Site configuration → Environment variables, add:
   - `GOOGLE_CLIENT_ID`
   - `GOOGLE_CLIENT_SECRET`
   (For local testing put the same two lines in `.env.local`.)
3. Deploy again.

Accounts (email and Google) only work when the shared commerce mode is on
(`COMMERCE_MODE=sandbox`, `COMMERCE_SESSION_SECRET`, `SELLER_PASSWORDS_JSON`).
Otherwise the pop-up says accounts are temporarily unavailable and checkout works as a guest.

How it works: `/api/commerce/google` → Google → `/api/commerce/google/callback`, which checks the
one-time state, has Google verify the ID token, links the Google account to an existing account
with the same verified email (or creates one) and moves this browser's guest orders into it.
