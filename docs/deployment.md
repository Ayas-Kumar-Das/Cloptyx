# Cloptyx Deployment

This checklist publishes the existing project while preserving the local version and its private `.env.local` configuration.

## Before publishing

1. Revoke the Microsoft client secret that was previously shared in chat or any other message.
2. Create a new secret in **Microsoft Entra admin center → App registrations → Cloptyx → Certificates & secrets**.
3. Do not paste the replacement secret into GitHub, source files, screenshots, or chat messages.
4. Confirm `.env.local` remains ignored with `git check-ignore .env.local`.

## GitHub

1. Create an empty GitHub repository named `cloptyx`. Do not add a README, `.gitignore`, or license from GitHub because this project already contains them.
2. In this project folder, add the remote and push:

```powershell
git remote add origin https://github.com/YOUR-GITHUB-USERNAME/cloptyx.git
git push -u origin master
```

The repository may be public for portfolio testing, but no secrets may be committed.

## Vercel

1. Sign in to Vercel with GitHub.
2. Select **Add New → Project** and import the `cloptyx` repository.
3. Keep **Framework Preset: Next.js**, **Root Directory: .**, and the default build command.
4. Add these production environment variables:

```txt
NEXTAUTH_URL=https://YOUR-PROJECT.vercel.app
NEXTAUTH_SECRET=YOUR_NEW_RANDOM_PRODUCTION_SECRET
MICROSOFT_CLIENT_ID=YOUR_ENTRA_APPLICATION_ID
MICROSOFT_CLIENT_SECRET=YOUR_NEW_ENTRA_SECRET_VALUE
MICROSOFT_TENANT_ID=organizations
```

5. Deploy the project.
6. Copy the final production URL. If Vercel assigned a different name, update `NEXTAUTH_URL` to that exact URL and redeploy.

## Microsoft Entra production callback

1. Open **Microsoft Entra admin center → App registrations → Cloptyx → Authentication**.
2. Keep the existing local Web redirect URI.
3. Add this second Web redirect URI using the exact Vercel production domain:

```txt
https://YOUR-PROJECT.vercel.app/api/auth/callback/azure-ad
```

4. Confirm the app supports **Accounts in any organizational directory**.
5. Under **API permissions**, grant administrator consent for the read-only permissions used by the dashboard.

## Verification

1. Open `https://YOUR-PROJECT.vercel.app/api/health`; it should report `status: ok`.
2. Open the production home page in a private browser window.
3. Sign in with a Microsoft 365 organizational account.
4. Confirm Microsoft returns to `/api/auth/callback/azure-ad` and then opens the tenant dashboard.
5. Check Overview, Security, Compliance Report, Identity, Conditional Access, and Devices for live, permission, license, empty, or error states.
6. Sign out and confirm the session returns to the public sign-in page.

## Local development remains unchanged

Continue using:

```powershell
npm.cmd run dev
```

The local application reads `.env.local`; Vercel reads its own encrypted environment variables. Updating one does not overwrite the other.
