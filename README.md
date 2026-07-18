# Cloptyx

Cloptyx is a multitenant Microsoft 365 security and management dashboard built with Next.js, TypeScript, Tailwind CSS, NextAuth, Recharts, and Microsoft Graph.

Production: [https://cloptyx.vercel.app](https://cloptyx.vercel.app)

## Run locally

```powershell
npm.cmd install
npm.cmd run dev
```

Open `http://localhost:3000`. Authentication uses Microsoft Entra ID only. The local callback is:

```text
http://localhost:3000/api/auth/callback/azure-ad
```

See [Microsoft Entra setup](docs/microsoft-entra-setup.md) for app registration, permissions, and environment configuration.

## Deploy

Cloptyx is ready for GitHub and Vercel deployment. Follow the exact checklist in [Deployment guide](docs/deployment.md). The local `.env.local` file remains local and is never uploaded.

## Validation

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run build
```

## Data behavior

- All tenant data is retrieved server-side from Microsoft Graph.
- Access and refresh tokens are never returned in the browser session.
- Graph responses are cached briefly by tenant ID and endpoint.
- Empty, permission, licensing, throttling, authentication, and service-error states remain distinct.
- Cloptyx does not substitute workbook or sample records when Graph data is unavailable.

## Security status

This is an incomplete assessment product. Keep remediation/write permissions disabled until every write action has authorization checks, confirmation, audit logging, and rollback behavior. Never commit Microsoft client secrets or NextAuth secrets.
