#!/usr/bin/env bash
# Deploys one web release on a server. Run it from the environment folder, the one that holds .env:
#
#   cd /path/to/glossary-ai-web-staging
#   releases/<tag>/deploy.sh
#
# First it checks the release files, the image and .env, and changes nothing. Then it shows what will change and
# asks. Once you agree, it backs up .env and the compose files, installs the release's compose files, sets
# GLOSSARYAI_WEBAPP_TAG_VERSION and runs `docker compose up -d`. It never removes a container, volume or image.
#
# HEALTH_TIMEOUT (seconds, default 120) is how long it waits for the web container to become healthy.

set -euo pipefail

release_dir=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
env_dir=$(pwd)
tag=$(tr -d '[:space:]' < "$release_dir/TAG")
stamp=$(date +%Y%m%d-%H%M%S)
health_timeout=${HEALTH_TIMEOUT:-120}

say() { printf '\n==> %s\n' "$*"; }
note() { printf '    %s\n' "$*"; }
warn() { printf '\n!!  %s\n' "$*"; }
die() { printf '\nERROR: %s\n' "$*" >&2; exit 1; }
confirm() {
  local answer=""
  read -r -p "$1 [y/N] " answer || true
  [[ $answer == [yY] || $answer == [yY][eE][sS] ]]
}
# The value of KEY in an env file as Compose sees it: last assignment wins, surrounding quotes and a CR dropped.
env_get() {
  local value
  value=$(grep -E "^[[:space:]]*$1=" "$2" | tail -n 1) || true
  value=${value#*=}
  value=${value%$'\r'}
  value=${value%\"}; value=${value#\"}
  value=${value%\'}; value=${value#\'}
  printf '%s' "$value"
}
# A field of RELEASE.txt. Only the first ':' separates, since the image name has one too.
release_field() { awk -v key="$1" 'index($0, key ":") == 1 { sub(/^[^:]*: */, ""); print }' "$release_dir/RELEASE.txt"; }
image_label() { docker image inspect -f "{{index .Config.Labels \"$1\"}}" "$2" 2>/dev/null; }

# --- 1. Checks. Nothing that runs changes here. ----------------------------------------------------------------

[[ -f .env ]] || die "No .env in $env_dir. Run this from the environment folder: cd <folder> && releases/<tag>/deploy.sh"

say "Checking release $tag"
(cd "$release_dir" && sha256sum --quiet -c SHA256SUMS) || die "The release files do not match SHA256SUMS. Copy the folder again."
note "Files match SHA256SUMS."
environment=$(release_field environment)
image=$(release_field image)
base_path=$(release_field "base path")
[[ -n $environment && -n $image ]] || die "$release_dir/RELEASE.txt names no environment or image."
note "Built for $environment, as $image."

project=$(env_get COMPOSE_PROJECT_NAME .env)
compose_file=$(env_get COMPOSE_FILE .env)
current_tag=$(env_get GLOSSARYAI_WEBAPP_TAG_VERSION .env)
[[ -n $project ]] || die "COMPOSE_PROJECT_NAME is not set in .env."
# The image of one environment carries that environment's API address, so it runs only with that environment's file.
files=(compose.yml "compose.$environment.yml")
expected_compose_file=$(IFS=:; printf '%s' "${files[*]}")
[[ $compose_file == "$expected_compose_file" ]] ||
  die "COMPOSE_FILE is '$compose_file', but release $tag is built for $environment and needs $expected_compose_file. Is this the $environment folder?"

say "Checking the project"
other_projects=$(docker ps -a --filter "label=com.docker.compose.project.working_dir=$env_dir" \
  --format '{{.Label "com.docker.compose.project"}}' | sort -u | grep -vxF "$project" | paste -sd, -) || true
[[ -z $other_projects ]] ||
  die "Containers started from this folder belong to project '$other_projects', but COMPOSE_PROJECT_NAME is '$project'."
running_image=$(docker container inspect -f '{{.Config.Image}}' "$project-web" 2>/dev/null) || running_image=""
if [[ -n $running_image ]]; then note "$project-web runs $running_image."; else note "No $project-web yet: first deploy."; fi

say "Checking the image"
if ! docker image inspect "$image" >/dev/null 2>&1; then
  note "Not loaded yet: $image"
  confirm "Load it from $release_dir/image.tar.gz now? This does not touch what runs." ||
    die "Stopped. Nothing was changed. To load it yourself: docker load -i $release_dir/image.tar.gz"
  docker load -i "$release_dir/image.tar.gz"
fi
revision=$(release_field revision)
built_from=$(image_label org.opencontainers.image.revision "$image") || die "$image is still missing after the load."
[[ $built_from == "$revision" ]] ||
  die "$image on this server was built from '$built_from', not from this release ($revision). Tags must not be reused."
built_for=$(image_label glossaryai.environment "$image")
[[ $built_for == "$environment" ]] || die "$image is labelled for '$built_for', not for $environment."
note "The image is loaded and comes from revision $revision."
[[ $revision != *-dirty ]] || warn "This release was built from uncommitted changes (--allow-dirty). Do not use it on staging or prod."

say "Checking the new configuration against .env"
check=(docker compose --project-directory "$env_dir" --env-file "$env_dir/.env")
for file in "${files[@]}"; do check+=(-f "$release_dir/$file"); done
GLOSSARYAI_WEBAPP_TAG_VERSION=$tag "${check[@]}" config --quiet || die "The release's compose files do not work with this .env (see above). Nothing was changed."
port=$(GLOSSARYAI_WEBAPP_TAG_VERSION=$tag "${check[@]}" config | awk '$1 == "published:" { gsub(/"/, "", $2); print $2; exit }')
[[ -n $port ]] || die "compose.$environment.yml publishes no port."
note "OK. The web listens on port $port."

# A container of another project on the port, such as the one the old docker-compose.stage.yml started, would make
# `up` fail. It is stopped after you agree, never removed.
mapfile -t port_holders < <(docker ps --filter "publish=$port" \
  --format '{{.Names}} {{.Label "com.docker.compose.project"}}' | awk -v project="$project" '$2 != project { print $1 }')

# --- 2. What will change. -------------------------------------------------------------------------------------

say "What will change"
note "Folder:        $env_dir"
note "Project:       $project"
note "Environment:   $environment"
note "Tag:           ${current_tag:-<none>}  ->  $tag"
note "Base path:     ${base_path:-(none)}"
note "Build values (in the image; the ones in this .env do nothing here):"
sed -n '/^[A-Za-z_]/p' "$release_dir/build.env" | sed 's/^/      /'
current_build_env="$env_dir/releases/$current_tag/build.env"
if [[ -n $current_tag && -f $current_build_env ]] && ! cmp -s "$current_build_env" "$release_dir/build.env"; then
  note "Build values changed since $current_tag:"
  diff -u "$current_build_env" "$release_dir/build.env" | sed 's/^/      /' || true
fi
for file in "${files[@]}"; do
  if [[ ! -f $env_dir/$file ]]; then
    note "$file: new"
  elif cmp -s "$env_dir/$file" "$release_dir/$file"; then
    note "$file: unchanged"
  else
    note "$file: changed:"
    diff -u "$env_dir/$file" "$release_dir/$file" | sed 's/^/      /' || true
  fi
done
if (( ${#port_holders[@]} )); then
  warn "Port $port is held by ${port_holders[*]}, which is not part of $project. It will be stopped, not removed."
  note "To bring it back: docker start ${port_holders[*]}"
fi
note "The site is unavailable for a few seconds while the container is recreated."

echo
confirm "Deploy $tag to $project?" || die "Stopped. Nothing that runs was changed."

# --- 3. Backup. -------------------------------------------------------------------------------------------------

backup_dir="$env_dir/backups/$stamp-before-$tag"
say "Backing up to $backup_dir"
mkdir -p "$backup_dir"
cp -p .env "$backup_dir/.env"
shopt -s nullglob
for file in "$env_dir"/compose*.yml "$env_dir"/docker-compose*.yml; do cp -p "$file" "$backup_dir/"; done
shopt -u nullglob
note ".env and compose files copied."

# --- 4. Deploy. -------------------------------------------------------------------------------------------------

log_result() {
  printf '%s %s %s -> %s %s backup=%s\n' "$(date -Is)" "$project" "${current_tag:-none}" "$tag" "$1" "$backup_dir" >> deploy.log
}
rollback_hint() {
  note "Backup: $backup_dir"
  if [[ -n $current_tag && -x $env_dir/releases/$current_tag/deploy.sh ]]; then
    note "Go back: releases/$current_tag/deploy.sh"
  else
    note "Go back: see Rollback in $release_dir/README.md (previous tag: ${current_tag:-none})."
  fi
  (( ! ${#port_holders[@]} )) || note "Or start the old container again: docker compose stop web && docker start ${port_holders[*]}"
}
fail() {
  log_result "FAILED"
  warn "$1"
  note "Logs: docker compose logs --tail 200 web"
  rollback_hint
  exit 1
}

say "Installing the compose files and setting GLOSSARYAI_WEBAPP_TAG_VERSION=$tag"
for file in "${files[@]}"; do cp "$release_dir/$file" "$env_dir/$file"; done
if grep -qE '^[[:space:]]*GLOSSARYAI_WEBAPP_TAG_VERSION=' .env; then
  sed -i -E "s/^[[:space:]]*GLOSSARYAI_WEBAPP_TAG_VERSION=.*/GLOSSARYAI_WEBAPP_TAG_VERSION=$tag/" .env
else
  printf '\nGLOSSARYAI_WEBAPP_TAG_VERSION=%s\n' "$tag" >> .env
fi

if (( ${#port_holders[@]} )); then
  say "Stopping ${port_holders[*]}, which holds port $port"
  docker stop "${port_holders[@]}" >/dev/null || fail "Could not stop ${port_holders[*]}."
fi

say "Starting $tag"
docker compose up -d || fail "docker compose up failed (see above)."

say "Waiting for the web to become healthy (up to ${health_timeout}s)"
deadline=$((SECONDS + health_timeout))
while :; do
  status=$(docker container inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' \
    "$project-web" 2>/dev/null || echo missing)
  [[ $status == healthy ]] && break
  [[ $status == unhealthy || $status == exited || $status == dead || $status == missing ]] && fail "web is $status."
  (( SECONDS < deadline )) || fail "web is still '$status' after ${health_timeout}s."
  sleep 3
done
note "web is healthy."

# The address the web is published on, e.g. 0.0.0.0:23000. The app answers under its basePath and redirects to the
# login page of the browser's language.
published=$(docker compose port web 3000 2>/dev/null | head -n 1) || published=""
[[ -n $published ]] || fail "web publishes no port 3000. Check COMPOSE_FILE."
host=${published%:*}
[[ $host == 0.0.0.0 || $host == "[::]" || $host == "::" ]] && host=127.0.0.1
url="http://$host:${published##*:}$base_path/"
if command -v curl >/dev/null 2>&1; then
  answer=$(curl --noproxy '*' -fsSL -m 20 -o /dev/null -w '%{http_code} %{url_effective}' "$url") ||
    fail "$url does not answer."
  note "$url answers: $answer"
fi

docker compose ps
log_result "ok"

say "Done: $project runs $tag"
rollback_hint
note "Older images stay on the server. Remove the ones no tag needs by hand: docker image rm ${image%:*}:<tag>"
