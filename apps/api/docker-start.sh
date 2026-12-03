#!/bin/sh
# Starts the API in the container: apply database migrations, optionally seed,
# then run the server. Railway (or any host) provides PORT and DATABASE_URL.
set -e

echo "Applying database migrations..."
npx prisma migrate deploy

# First deploy only: set SEED_ON_START=true to load the menu, rooms, settings and
# the first super admin, then remove the variable (re-seeding would bring back
# menu items staff have deleted).
if [ "$SEED_ON_START" = "true" ]; then
  echo "Seeding the database (SEED_ON_START=true)..."
  npx prisma db seed
fi

# Developer tool: set RESET_SUPER_ADMIN=true with RESET_SUPER_ADMIN_PASSWORD (and
# optionally RESET_SUPER_ADMIN_EMAIL) to reset the super admin's password on this
# start. Remove the variables after signing in. See DEPLOYMENT.md.
if [ "$RESET_SUPER_ADMIN" = "true" ]; then
  echo "Resetting the super admin password (RESET_SUPER_ADMIN=true)..."
  npx tsx prisma/reset-super-admin.ts
fi

exec node dist/main.js
