#!/bin/sh
# Bundles the real UI components for the browser test (fonts + next stubs swapped in; React comes from /opt).
cd "$(dirname "$0")/.."
export NODE_PATH=/opt/npm-tools/node_modules
/opt/npm-tools/node_modules/.bin/esbuild tests/harness/app-entry.tsx --bundle --format=iife --jsx=automatic \
  --alias:@/lib/studio/fonts=./tests/harness/fonts-shim.ts --alias:@=./src \
  --alias:next/navigation=./tests/harness/nav-stub.ts --alias:next/link=./tests/harness/link-stub.tsx \
  --alias:opentype.js=./tests/harness/nav-stub.ts \
  --outfile=tests/out/app.js --log-level=error
