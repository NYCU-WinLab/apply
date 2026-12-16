# apply.winlab.tw

Where an invited applicant applies for a WinLab account. It has no database and no sign-in: it renders forms and hands every decision to the [portal](https://github.com/NYCU-WinLab/portal) through one module, `lib/portal.ts`.

## Quickstart

```sh
bun install
cp .env.example .env.local   # fill in the values below
bun run dev
```

## Environment

| Variable | Purpose |
| --- | --- |
| `PORTAL_URL` | The portal that answers applications, `https://portal.winlab.tw`. |
| `APPLY_SERVICE_KEY` | This site's service key, issued by a portal admin. |
| `PASSWORD_RESET_URL` | Keycloak's forgot-password page, linked from the finished-account page. |
| `OTEL_EXPORTER_OTLP_ENDPOINT`, `OTEL_EXPORTER_OTLP_HEADERS`, `OTEL_SERVICE_NAME` | Optional traces; off while the endpoint is empty. |

## Checks

```sh
bun run typecheck && bun run lint && bun run format:check && bun run tokens:check && bun test && bun run build
```

## Deploy

The site ships as a container image (Next.js standalone output, port 8080) run as the Carrel service `apply`. The pull request builds and smoke-tests the image. The merge retags that image and deploys it (`.github/workflows/release.yml`). It does not build again.

## License

MIT
