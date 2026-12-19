#!/bin/bash
# Blocks `git push` unless the type check and the build both pass.
cmd=$(jq -r '.tool_input.command // empty')
case "$cmd" in
  *"git push"*) ;;
  *) exit 0 ;;
esac
cd "$CLAUDE_PROJECT_DIR" || exit 0
if ! out=$(npx tsc --noEmit 2>&1); then
  echo "Push blocked: type check failed." >&2; echo "$out" | tail -20 >&2; exit 2
fi
if ! out=$(SHOPIFY_USE_SAMPLE_DATA=true BLOB_READ_WRITE_TOKEN=check SMTP_USER=check@example.com SMTP_PASSWORD=check npx next build 2>&1); then
  echo "Push blocked: build failed." >&2; echo "$out" | tail -30 >&2; exit 2
fi
exit 0
