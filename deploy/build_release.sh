#!/usr/bin/env bash
# Builds the web image of one release for one environment and packs it, with everything a server needs to run it,
# into one folder. Copy that folder to the server by hand and run its deploy.sh there (see deploy/README.md).
#
#   deploy/build_release.sh <environment> <tag> [--allow-dirty]
#
#   <environment>  staging or prod. Next.js writes the build values of the repo's .env (the Dockerfile's ARGs) into
#                  the bundle, so set them for this environment first: the image serves it only.
#   <tag>          the release version, e.g. 2026.12.02.1. Build staging and prod of one tag from the same commit.
#   --allow-dirty  build even though the working tree has changes (for a test machine, not for staging or prod).
#
# The build goes through the proxy in GLOSSARYAI_WEBAPP_PROXY_CONNECTION_STRING of the .env. Empty: no proxy.
#
# Output: $RELEASE_ROOT/<environment>/<tag>/, by default ~/glossary-ai-release/web/<environment>/<tag>/.

set -euo pipefail

PLATFORM=linux/amd64

die() { printf '\nERROR: %s\n' "$*" >&2; exit 1; }
say() { printf '\n==> %s\n' "$*"; }
# The value of KEY in an env file: last assignment wins, surrounding quotes and a CR dropped.
env_get() {
  local value
  value=$(grep -E "^[[:space:]]*$1=" "$2" | tail -n 1) || true
  value=${value#*=}
  value=${value%$'\r'}
  value=${value%\"}; value=${value#\"}
  value=${value%\'}; value=${value#\'}
  printf '%s' "$value"
}
revision_of_image() { docker image inspect -f '{{index .Config.Labels "org.opencontainers.image.revision"}}' "$1" 2>/dev/null; }

repo=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
cd "$repo"

mapfile -t environments < <(find . -maxdepth 1 -name 'compose.*.yml' -printf '%f\n' | sed -E 's/^compose\.|\.yml$//g' | sort)

environment=""
tag=""
allow_dirty=0
for arg in "$@"; do
  case $arg in
    --allow-dirty) allow_dirty=1 ;;
    -h|--help) sed -n '2,14p' "$0"; exit 0 ;;
    -*) die "Unknown option: $arg" ;;
    *)
      if [[ -z $environment ]]; then environment=$arg
      elif [[ -z $tag ]]; then tag=$arg
      else die "Only one environment and one tag, please."
      fi ;;
  esac
done
[[ -n $tag ]] || die "Usage: $0 <$(IFS='|'; printf '%s' "${environments[*]}")> <tag> [--allow-dirty]"
[[ " ${environments[*]} " == *" $environment "* ]] ||
  die "Unknown environment '$environment'. Environments: ${environments[*]}"
[[ $tag =~ ^[0-9A-Za-z][0-9A-Za-z._-]{0,127}$ ]] || die "A tag has letters, digits, '.', '_' and '-' only: $tag"

image="glossary-ai-web-$environment:$tag"
shipped_files=(compose.yml "compose.$environment.yml" deploy/deploy.sh deploy/README.md)

release_root=${RELEASE_ROOT:-$HOME/glossary-ai-release/web}
out="$release_root/$environment/$tag"
[[ ! -e $out ]] || die "$out already exists. Pick a new tag: a server may already run this one."
! docker image inspect "$image" >/dev/null 2>&1 || die "Image $image already exists here. Pick a new tag."

revision=$(git rev-parse HEAD)
changes=$(git status --porcelain)
if [[ -n $changes ]]; then
  if (( ! allow_dirty )); then
    printf '%s\n' "$changes" >&2
    die "The working tree has changes, and the image would contain them. Commit or stash them first."
  fi
  revision="$revision-dirty"
  say "WARNING: building from a working tree with changes. Do not ship this release to staging or prod."
fi

# One tag, one commit: prod must run the code that was tried on staging under the same tag.
for other in "${environments[@]}"; do
  [[ $other != "$environment" ]] || continue
  other_revision=""
  [[ ! -f $release_root/$other/$tag/RELEASE.txt ]] ||
    other_revision=$(awk -F': *' '$1 == "revision" { print $2 }' "$release_root/$other/$tag/RELEASE.txt")
  [[ -n $other_revision ]] || other_revision=$(revision_of_image "glossary-ai-web-$other:$tag") || true
  [[ -z $other_revision || $other_revision == "$revision" ]] ||
    die "Tag $tag of $other was built from $other_revision, not from $revision. Check out that commit, or pick a new tag."
done

[[ -f .env ]] || die "No .env in $repo. Create it from .env.example and set the build values for $environment."

# The values the Dockerfile takes as ARGs, from .env. They are recorded in the release's build.env.
mapfile -t build_keys < <(awk '$1 == "ARG" { sub(/=.*/, "", $2); print $2 }' Dockerfile | grep -vx GLOSSARYAI_WEBAPP_PROXY_CONNECTION_STRING | LC_ALL=C sort -u)
build_values=()
build_args=()
for key in "${build_keys[@]}"; do
  build_values+=("$key=$(env_get "$key" .env)")
  build_args+=(--build-arg "${build_values[-1]}")
done
proxy=$(env_get GLOSSARYAI_WEBAPP_PROXY_CONNECTION_STRING .env)
build_args+=(--build-arg "GLOSSARYAI_WEBAPP_PROXY_CONNECTION_STRING=$proxy")

created=$(date -u +%Y-%m-%dT%H:%M:%SZ)
say "Building $image ($([[ -n $proxy ]] && echo "through the proxy" || echo "no proxy")) with these values from .env:"
printf '    %s\n' "${build_values[@]}"
docker buildx build \
  --platform "$PLATFORM" \
  "${build_args[@]}" \
  --label "org.opencontainers.image.version=$tag" \
  --label "org.opencontainers.image.revision=$revision" \
  --label "org.opencontainers.image.created=$created" \
  --label "glossaryai.environment=$environment" \
  -t "$image" \
  --load .

# deploy.sh requests <basePath>/ once the container is up, and the nginx in front must use the same path.
base_path=$(docker run --rm --network none --entrypoint node "$image" \
  -e 'process.stdout.write(require("/app/.next/required-server-files.json").config.basePath)') ||
  die "Could not read the basePath from $image."

# Written under a temporary name and renamed at the end, so a failed run never leaves a folder that looks complete.
partial="$out.partial"
rm -rf "$partial"
mkdir -p "$partial"

say "Saving $image"
compress=gzip
command -v pigz >/dev/null 2>&1 && compress=pigz
docker save "$image" | "$compress" > "$partial/image.tar.gz"

for file in "${shipped_files[@]}"; do cp "$file" "$partial/"; done
cp .env.example "$partial/env.example"
printf '%s\n' "${build_values[@]}" > "$partial/build.env"
chmod +x "$partial/deploy.sh"
printf '%s\n' "$tag" > "$partial/TAG"

cat > "$partial/RELEASE.txt" <<EOF
tag:          $tag
environment:  $environment
revision:     $revision
built:        $created
platform:     $PLATFORM
image:        $image
base path:    $base_path
EOF

(cd "$partial" && find . -type f ! -name SHA256SUMS -printf '%P\n' | sort | xargs sha256sum > SHA256SUMS)
mv "$partial" "$out"

say "Release $tag for $environment is ready"
ls -lh "$out"
cat <<EOF

Base path: ${base_path:-(none)}

Next:
  1. Copy the folder to the server, into the $environment web folder:
       $out  ->  <web $environment folder>/releases/$tag/
  2. On the server:
       cd <web $environment folder>
       releases/$tag/deploy.sh
EOF
