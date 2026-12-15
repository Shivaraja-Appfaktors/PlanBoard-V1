#!/bin/sh
set -e

API_BASE_URL="${NEXT_PUBLIC_API_BASE_URL:-http://localhost:7153}"

cat > /app/public/config.json <<EOF
{
  "apiBaseUrl": "${API_BASE_URL}"
}
EOF

echo "Runtime config written: apiBaseUrl=${API_BASE_URL}"

exec node server.js
