#!/usr/bin/env bash
# One-shot: rebuilds .env and interface/.env from the running database container.
set -euo pipefail
cd "$(dirname "$0")/.."

read_value() { docker exec quizz-db-1 printenv "$1"; }
user=$(read_value POSTGRES_USER)
password=$(read_value POSTGRES_PASSWORD)
database=$(read_value POSTGRES_DB)

umask 077
if [ -e .env ]; then
  echo ".env existe déjà, je n'y touche pas."
else
  printf 'POSTGRES_USER=%s\nPOSTGRES_PASSWORD=%s\nPOSTGRES_DB=%s\n' "$user" "$password" "$database" > .env
  echo ".env recréé."
fi

if [ -e interface/.env ]; then
  mv interface/.env _to_delete/env-incorrect
fi
printf 'DATABASE_URL=postgresql://%s:%s@127.0.0.1:5433/%s\nPAYLOAD_SECRET=%s\nGAME_SERVICE_URL=http://127.0.0.1:8090\n' \
  "$user" "$password" "$database" "$(openssl rand -hex 32)" > interface/.env
echo "interface/.env recréé."
