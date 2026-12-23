#!/usr/bin/env bash
# Prueba las migraciones y la matriz de seguridad en una base temporal de PostgreSQL.
# Usa las variables estándar PGHOST, PGUSER y PGPASSWORD. No toca Supabase.
set -euo pipefail
cd "$(dirname "$0")/../supabase"

# Al terminar se borran los roles anon y authenticated: no usar un servidor que ya los tenga.
if [ -n "$(psql -XAtd postgres -c "select 1 from pg_roles where rolname in ('anon', 'authenticated')")" ]; then
  echo "Este servidor ya tiene los roles anon o authenticated. Usa un PostgreSQL vacío." >&2
  exit 1
fi

db="lealtad_test_$$"
out="$(mktemp -d)"
cleanup() {
  dropdb --if-exists --force "$db"
  psql -qd postgres -c 'drop role if exists anon' -c 'drop role if exists authenticated'
  rm -rf "$out"
}
createdb "$db"
trap cleanup EXIT
run() { psql -X -q -v ON_ERROR_STOP=1 -d "$db" "$@"; }

run -1 -f tests/supabase_stub.sql
for file in migrations/*.sql; do run -1 -f "$file"; done
run -1 -f tests/matriz_rls.sql

# Dos cajas canjean el mismo cupón al mismo tiempo: solo una debe lograrlo.
run <<'SQL'
insert into auth.users (id, email) values ('00000000-0000-4000-a000-000000000001', 'caja@example.com');
insert into public.businesses (id, slug, name, reward_title)
  values ('00000000-0000-4000-b000-000000000001', 'caja', 'Caja', 'Premio');
insert into public.business_memberships (business_id, user_id, role)
  values ('00000000-0000-4000-b000-000000000001', '00000000-0000-4000-a000-000000000001', 'owner');
insert into public.rewards (business_id, user_id, reward_title, redeem_code)
  values ('00000000-0000-4000-b000-000000000001', '00000000-0000-4000-a000-000000000001', 'Premio', 'CARRERA2');
SQL
redeem="set role authenticated;
select set_config('request.jwt.claims', '{\"sub\":\"00000000-0000-4000-a000-000000000001\"}', false);
begin;
select public.redeem_reward('00000000-0000-4000-b000-000000000001', 'CARRERA2');
select pg_sleep(1);
commit;"
run -c "$redeem" >"$out/1" 2>&1 & first=$!
run -c "$redeem" >"$out/2" 2>&1 & second=$!
wins=0
if wait "$first"; then wins=$((wins + 1)); fi
if wait "$second"; then wins=$((wins + 1)); fi
if [ "$wins" -ne 1 ] || ! grep -q reward_already_redeemed "$out/1" "$out/2"; then
  echo "FALLO: el canje simultáneo tuvo $wins éxitos"; cat "$out/1" "$out/2"; exit 1
fi
echo "Canje simultáneo: solo una de las dos cajas lo logró. OK"
