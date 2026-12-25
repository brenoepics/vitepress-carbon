#!/bin/sh
# Preview a stable Carbon draft. Only --publish can trigger npm publishing.
set -eu

repo=brenoepics/vitepress-carbon
version=${1:-}
fail() { printf '%s\n' "$*" >&2; exit 1; }

usage="Usage: sh $0 VERSION [--publish]"
[ "$#" -le 2 ] || fail "$usage"
case "${2:-}" in
  ''|--publish) ;;
  *) fail "$usage" ;;
esac
case "$version" in
  *[!0-9.]*|'') fail "$usage" ;;
esac
printf '%s\n' "$version" | grep -Eq '^[0-9]+\.[0-9]+\.[0-9]+$' || fail "$usage"

command -v gh >/dev/null || fail 'Install GitHub CLI and run gh auth login.'
command -v curl >/dev/null || fail 'Install curl to check npm version availability.'

draft=$(gh release view "$version" -R "$repo" --json isDraft,isPrerelease,url \
  --jq 'select(.isDraft and (.isPrerelease | not)) | .url')
[ -n "$draft" ] || fail "No unpublished stable draft found for $version."
printf 'Release draft: %s\n' "$draft"

# Read one immutable revision so a concurrent push cannot move the release.
sha=$(gh api "repos/$repo/commits/main" --jq .sha)
for file in package.json packages/theme/package.json packages/cli/package.json; do
  actual=$(gh api "repos/$repo/contents/$file?ref=$sha" \
    -H 'Accept: application/vnd.github.raw+json' --jq .version)
  [ "$actual" = "$version" ] ||
    fail "main has $file at $actual. Merge the $version release PR first."
done

ci=$(gh run list -R "$repo" --workflow node.js.yml --event push \
  --branch main --commit "$sha" --limit 1 --json conclusion --jq '.[0].conclusion')
[ "$ci" = success ] || fail "Wait for Node.js CI to pass on main at $sha."

tags=$(gh api "repos/$repo/git/matching-refs/tags/$version" --jq '.[].ref')
if printf '%s\n' "$tags" | grep -Fxq "refs/tags/$version"; then
  fail "Tag $version already exists. Inspect it before releasing."
fi
for package in vitepress-carbon vpcar; do
  status=$(curl -sS -o /dev/null -w '%{http_code}' --max-time 20 \
    "https://registry.npmjs.org/$package/$version")
  [ "$status" = 404 ] || fail "Check $package@$version on npm (HTTP $status)."
done

printf 'Ready to release %s at %s.\n' "$version" "$sha"
if [ "${2:-}" != --publish ]; then
  printf 'Dry run only. To publish both packages, run sh %s %s --publish\n' "$0" "$version"
  exit 0
fi

gh release edit "$version" -R "$repo" --target "$sha" --latest --draft=false
printf 'GitHub release published. Monitor https://github.com/%s/actions/workflows/release-publish.yml\n' "$repo"
attempt=0
while [ "$attempt" -lt 12 ]; do
  attempt=$((attempt + 1))
  run=$(gh run list -R "$repo" --workflow release-publish.yml --event release \
    --branch "$version" --commit "$sha" --limit 1 --json databaseId --jq '.[0].databaseId // empty')
  if [ -n "$run" ]; then
    gh run watch "$run" -R "$repo" --exit-status
    exit 0
  fi
  sleep 5
done
fail 'The release is public. Check the Publish workflow before taking any further action.'
