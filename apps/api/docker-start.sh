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

exec node dist/main.js
