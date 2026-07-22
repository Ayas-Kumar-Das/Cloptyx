# Cloptyx Identity and Tenant Setup

Cloptyx authentication and Microsoft tenant consent are intentionally separate. Users sign in with Cloptyx credentials. Microsoft OAuth is used only to connect or reconnect a Microsoft 365 tenant.

## 1. Configure PostgreSQL

Create a PostgreSQL database and set `DATABASE_URL` in `.env.local` and in Vercel. Then run:

```powershell
npm.cmd run db:generate
npm.cmd run db:migrate
```

## 2. Create the Owner

Set `CLOPTYX_OWNER_NAME`, `CLOPTYX_OWNER_EMAIL`, and a strong `CLOPTYX_OWNER_PASSWORD`, then run:

```powershell
npm.cmd run db:seed
```

The seed refuses to create a second Owner.

## 3. Configure Microsoft Entra

Keep the app registration multitenant. Add these Web redirect URIs:

- `http://localhost:3000/api/microsoft/callback`
- `https://cloptyx.vercel.app/api/microsoft/callback`

Add the delegated Microsoft Graph permissions listed in `lib/permissions/catalog.ts` and grant admin consent when appropriate. Set `MICROSOFT_CLIENT_ID` and `MICROSOFT_CLIENT_SECRET`; `MICROSOFT_TENANT_ID` is no longer used for Cloptyx login.

## 4. Configure Secrets and Email

Set unique `NEXTAUTH_SECRET` and `TOKEN_ENCRYPTION_KEY` values in every environment. Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, and `EMAIL_FROM`. Without SMTP, invitation codes are returned only in local development responses and are never exposed in production.

## 5. Connect Tenants and Invite Users

Sign in as Owner, open the tenant switcher, and select **Connect Microsoft tenant**. After consent, Cloptyx registers the tenant and stores its refresh token encrypted. Use **Platform > User Management** to invite users and assign all tenants or a selected tenant set.
