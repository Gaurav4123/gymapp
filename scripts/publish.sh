#!/bin/sh
# Puts the build on the gh-pages branch, which GitHub Pages serves. Your files and branch stay as they are.
set -e
cd "$(dirname "$0")/.."
npm run build
git fetch -q origin gh-pages 2>/dev/null || true
parent=$(git rev-parse -q --verify refs/remotes/origin/gh-pages || true)
index=$(mktemp -d)/index
GIT_INDEX_FILE=$index git --work-tree=dist add -A -f .
tree=$(GIT_INDEX_FILE=$index git write-tree)
commit=$(git commit-tree "$tree" ${parent:+-p "$parent"} -m "Publish $(git rev-parse --short HEAD)")
git push origin "$commit:refs/heads/gh-pages"
