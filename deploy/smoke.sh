#!/usr/bin/env bash
# Runs IMAGE with a portal that refuses connections and checks the pages
# that must hold before the image is deployed. Usage: deploy/smoke.sh IMAGE
set -euo pipefail

image="${1:?usage: smoke.sh IMAGE}"
name="apply-smoke-$$"
dir="$(mktemp -d)"
trap 'docker rm -f "$name" >/dev/null 2>&1 || true; rm -rf "$dir"' EXIT

fail() {
  echo "smoke: $*" >&2
  docker logs "$name" 2>&1 | tail -n 20 >&2 || true
  exit 1
}

docker run -d --name "$name" -p 127.0.0.1::8080 \
  -e PORTAL_URL=http://127.0.0.1:9 \
  -e APPLY_SERVICE_KEY=wsk_smoke \
  -e PASSWORD_RESET_URL=https://example.invalid/ \
  "$image" >/dev/null
port="$(docker port "$name" 8080/tcp | head -n1 | sed 's/.*://')"
base="http://127.0.0.1:$port"

ready=
for _ in $(seq 1 30); do
  if curl -fsS -o /dev/null "$base/" 2>/dev/null; then ready=1; break; fi
  sleep 1
done
[ -n "$ready" ] || fail "/ did not answer within 30 s"

home_code="$(curl -sS -o "$dir/home" -w '%{http_code}' "$base/")"
[ "$home_code" = 200 ] || fail "/ answered $home_code"
grep -q '只接受邀請' "$dir/home" || fail "/ lacks 只接受邀請"

invite="$base/invite?token=xxxxxxxxxxxxxxxxxxxxxxxx"
invite_code="$(curl -sS -D "$dir/invite.h" -o "$dir/invite" -w '%{http_code}' "$invite")"
[ "$invite_code" = 200 ] || fail "/invite answered $invite_code"
grep -q '暫時無法處理' "$dir/invite" || fail "/invite lacks 暫時無法處理"
grep -qi '^referrer-policy: no-referrer' "$dir/invite.h" || fail "/invite lacks Referrer-Policy: no-referrer"
grep -qi '^cache-control: no-store' "$dir/invite.h" || fail "/invite lacks Cache-Control: no-store"

if grep -q '<script src="http' "$dir/home" "$dir/invite"; then
  fail "a page loads a third-party script"
fi
echo "smoke: ok"
