#!/bin/sh
cd "$(dirname "$0")/.."
/opt/npm-tools/node_modules/.bin/esbuild tests/harness/entry.ts --bundle --format=iife --outfile=tests/out/harness.js --log-level=warning
