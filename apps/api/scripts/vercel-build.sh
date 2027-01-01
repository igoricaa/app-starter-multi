#!/usr/bin/env bash
# Vercel's build command: refuse unsafe environments, migrate, then build.
set -euo pipefail

bun scripts/guard.ts
bun scripts/migrate.ts
bun run build
