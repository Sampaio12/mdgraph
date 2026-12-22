#!/bin/sh
# Demo against the clean subset plus the intentional broken link.
set -e
npm run build
node dist/cli.js scan examples/vault
node dist/cli.js stats examples/vault
node dist/cli.js search examples/vault checklist
node dist/cli.js backlinks examples/vault Home
node dist/cli.js orphans examples/vault
node dist/cli.js check examples/vault || echo "check exited $? (expected: 1, Broken.md is intentional)"
