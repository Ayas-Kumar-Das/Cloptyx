# Microsoft Entra Login Setup

## Incremental consent

Initial sign-in requests only `User.Read` and `Organization.Read.All`, plus standard OpenID scopes. Other read-only permission bundles are requested from the affected module or **Permissions and Data Access** page. After consent, Microsoft returns the administrator to the same Cloptyx module.

For Exchange, SharePoint, OneDrive, and Teams usage reports, approve delegated `Reports.Read.All` when Cloptyx requests the Collaboration and usage reports bundle. The signed-in administrator must separately hold a Microsoft Entra role permitted to read Microsoft 365 usage reports. A granted scope does not grant that role.

Cloptyx requests no write permissions. Purview policy inventories and Exchange Online PowerShell settings remain separate integration boundaries. Scheduled assessments are not configured and must eventually use certificate-based application access, not user refresh tokens.

Use this for Cloptyx local development and hosted deployments.

## Exact Redirect URL

Add this Web redirect URI in your Microsoft Entra App Registration:

```txt
http://localhost:3000/api/auth/callback/azure-ad
```

After Vercel creates the production domain, also add:

```txt
https://cloptyx.vercel.app/api/auth/callback/azure-ad
```

This callback comes from NextAuth's Azure AD provider id: `azure-ad`.

## App Registration Settings

In Microsoft Entra admin center:

1. Open the Cloptyx App Registration.
2. Go to **Authentication**.
3. Set supported account type to:

```txt
Accounts in any organizational directory (Any Microsoft Entra ID tenant - Multitenant)
```

4. Under **Platform configurations**, add a **Web** platform.
5. Add this redirect URI:

```txt
http://localhost:3000/api/auth/callback/azure-ad
```

6. Go to **Certificates & secrets** and create a client secret.
7. Copy the secret **Value**, not the secret ID.
8. Go to **Overview** and copy the Application/client ID.

## Local Environment

Create `.env.local` in the project root:

```txt
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=replace-this-with-a-long-random-string
MICROSOFT_CLIENT_ID=your-application-client-id
MICROSOFT_CLIENT_SECRET=your-client-secret-value
MICROSOFT_TENANT_ID=organizations
```

Use `organizations` for multitenant organizational login. This allows work or school users from different Microsoft 365 tenants to sign in while excluding personal Microsoft accounts.

## Initial Permissions

Start with:

```txt
openid
profile
email
offline_access
User.Read
Organization.Read.All
```

The current dashboard requests additional read-only permissions for its live modules. A customer tenant administrator must grant consent before those modules can load. Cloptyx currently requests no Microsoft Graph write permissions.

## Production Environment

Add the same variable names in Vercel under **Project Settings → Environment Variables**, but use the deployed HTTPS address for `NEXTAUTH_URL`. Generate a different `NEXTAUTH_SECRET` for production. Keep `MICROSOFT_TENANT_ID=organizations`.

Set `NEXTAUTH_URL=https://cloptyx.vercel.app`. The production callback address in Entra and `NEXTAUTH_URL` in Vercel must use this same production domain. Preview deployment domains are not configured automatically as authentication callbacks.

## Restart

After editing `.env.local`, stop the dev server and restart it:

```bash
npm.cmd run dev
```

Then click **Continue with Microsoft**. It should redirect to Microsoft sign-in.
