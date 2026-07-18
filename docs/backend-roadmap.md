# Cloptyx Backend Roadmap

## Current implementation

- Microsoft Entra multitenant authentication through NextAuth.
- Server-only access and refresh tokens with refresh-token renewal.
- Typed Microsoft Graph client with timeout, pagination, tenant-isolated caching, and explicit error states.
- Page-specific models for identity, devices, Intune, Conditional Access, applications, audit logs, Secure Score, findings, recommendations, and tenant identity.
- No workbook or demo-data API fallback.
- Route-based dashboard with client request cancellation and per-tenant section caching.

## Next backend work

1. Persist assessment snapshots and score history in PostgreSQL.
2. Add background scan jobs for large tenants and long-running report generation.
3. Add a versioned assessment rule engine with evidence and severity definitions.
4. Add privileged-role and MFA registration models when the corresponding Graph permissions are approved.
5. Add Intune assignment/deployment status collectors.
6. Add guarded remediation workflows with approval, dry-run previews, audit evidence, and rollback planning.
7. Add PDF and Excel report generation from persisted scan snapshots.

## Required environment variables

```text
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=
MICROSOFT_CLIENT_ID=
MICROSOFT_CLIENT_SECRET=
MICROSOFT_TENANT_ID=organizations
```
