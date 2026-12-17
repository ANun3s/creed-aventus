#!/bin/bash
# compila e captura
npm run build 2>&1 | grep -iE "error|TS[0-9]" ; node tests/shots.mjs "$@"
