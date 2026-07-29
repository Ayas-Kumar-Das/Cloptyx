ALTER TABLE "AppUser"
ADD COLUMN "isTenantIdentity" BOOLEAN NOT NULL DEFAULT false;

UPDATE "AppUser" AS "user"
SET
  "isTenantIdentity" = true,
  "role" = 'ADMIN',
  "tenantScope" = 'SPECIFIC',
  "sessionVersion" = "sessionVersion" + 1
WHERE
  "user"."role" = 'OWNER'
  AND "user"."organizationId" <> 'cloptyx'
  AND EXISTS (
    SELECT 1
    FROM "TenantAccess" AS "access"
    WHERE "access"."userId" = "user"."id"
  );
