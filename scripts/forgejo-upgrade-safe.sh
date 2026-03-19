#!/bin/bash
set -euo pipefail

FORGEJO_DIR="${FORGEJO_DIR:-/opt/forgejo}"
COMPOSE_FILE="${FORGEJO_DIR}/docker-compose.yml"
CONTAINER_NAME="${FORGEJO_CONTAINER_NAME:-forgejo}"
IMAGE_REPO="${FORGEJO_IMAGE_REPO:-codeberg.org/forgejo/forgejo}"
BACKUP_DIR="${FORGEJO_BACKUP_DIR:-${FORGEJO_DIR}/backups}"
TARGET_MAJOR="${TARGET_MAJOR:-14}"
AUTO_CONFIRM=0
SKIP_BACKUP=0

BLUE='\033[1;34m'
CYAN='\033[1;36m'
GREEN='\033[1;32m'
RED='\033[1;31m'
YELLOW='\033[1;33m'
RESET='\033[0m'

log_step() { echo -e "${CYAN}[*]${RESET} $1"; }
log_ok() { echo -e "${GREEN}[✓]${RESET} $1"; }
log_warn() { echo -e "${YELLOW}[!]${RESET} $1"; }
log_err() { echo -e "${RED}[✗]${RESET} $1"; }

usage() {
	cat <<EOF
Usage: $(basename "$0") [options]

Safely upgrades a Docker-based Forgejo instance step-by-step across major versions.

Options:
  --dir PATH           Forgejo installation directory (default: /opt/forgejo)
  --target N           Target Forgejo major version (default: 14)
  --yes                Continue without interactive confirmation between major upgrades
  --skip-backup        Skip the pre-upgrade backup step
  -h, --help           Show this help

Environment overrides:
  FORGEJO_DIR
  FORGEJO_CONTAINER_NAME
  FORGEJO_IMAGE_REPO
  FORGEJO_BACKUP_DIR
  TARGET_MAJOR
EOF
}

while [ "$#" -gt 0 ]; do
	case "$1" in
		--dir)
			FORGEJO_DIR="$2"
			COMPOSE_FILE="${FORGEJO_DIR}/docker-compose.yml"
			BACKUP_DIR="${FORGEJO_DIR}/backups"
			shift 2
			;;
		--target)
			TARGET_MAJOR="$2"
			shift 2
			;;
		--yes)
			AUTO_CONFIRM=1
			shift
			;;
		--skip-backup)
			SKIP_BACKUP=1
			shift
			;;
		-h|--help)
			usage
			exit 0
			;;
		*)
			log_err "Unknown option: $1"
			usage
			exit 1
			;;
	esac
done

require_command() {
	if ! command -v "$1" >/dev/null 2>&1; then
		log_err "Required command not found: $1"
		exit 1
	fi
}

get_compose_cmd() {
	if docker compose version >/dev/null 2>&1; then
		echo "docker compose"
		return
	fi

	log_err "Docker Compose plugin is required."
	exit 1
}

require_numeric_major() {
	if ! [[ "$1" =~ ^[0-9]+$ ]]; then
		log_err "Expected a numeric Forgejo major version, got: $1"
		exit 1
	fi
}

extract_current_major() {
	local image_ref
	image_ref=$(grep -E 'image:\s*'"${IMAGE_REPO//\//\\/}"':' "$COMPOSE_FILE" | head -n1 | sed -E 's/.*image:\s*//')
	if [ -z "$image_ref" ]; then
		log_err "Could not find Forgejo image in $COMPOSE_FILE"
		exit 1
	fi
	echo "$image_ref" | sed -E 's#^.*/forgejo:([0-9]+).*$#\1#'
}

backup_forgejo() {
	local timestamp backup_path
	timestamp=$(date +%Y%m%d-%H%M%S)
	backup_path="${BACKUP_DIR}/upgrade-${timestamp}"

	log_step "Creating pre-upgrade backup at ${backup_path}"
	mkdir -p "$backup_path"

	cp "$COMPOSE_FILE" "${backup_path}/docker-compose.yml"

	if [ -d "${FORGEJO_DIR}/data" ]; then
		log_step "Stopping Forgejo for a consistent backup"
		( cd "$FORGEJO_DIR" && $COMPOSE_CMD stop ) >/dev/null
		log_ok "Forgejo stopped."

		tar -czf "${backup_path}/data.tgz" -C "$FORGEJO_DIR" data
		log_ok "Data backup created: ${backup_path}/data.tgz"
	else
		log_warn "No data directory found at ${FORGEJO_DIR}/data"
	fi

	log_ok "Compose file backup created: ${backup_path}/docker-compose.yml"
}

rewrite_image_tag() {
	local major="$1"
	sed -i.bak -E "s#(image:\s*${IMAGE_REPO//\//\\/}:)[^[:space:]]+#\1${major}#g" "$COMPOSE_FILE"
	rm -f "${COMPOSE_FILE}.bak"
}

wait_for_container() {
	local timeout=60
	local elapsed=0

	while [ "$elapsed" -lt "$timeout" ]; do
		if docker ps --format '{{.Names}}' | grep -q "^${CONTAINER_NAME}$"; then
			return 0
		fi
		sleep 2
		elapsed=$((elapsed + 2))
	done

	return 1
}

show_runtime_version() {
	if docker ps --format '{{.Names}}' | grep -q "^${CONTAINER_NAME}$"; then
		docker exec "$CONTAINER_NAME" sh -lc 'forgejo --version 2>/dev/null || gitea --version 2>/dev/null || true' || true
	fi
}

prompt_continue() {
	local current_major="$1"
	local next_major="$2"

	if [ "$AUTO_CONFIRM" -eq 1 ]; then
		return
	fi

	echo
	log_warn "Verify the instance before continuing."
	echo "Recommended checks:"
	echo "  - Open the web UI and sign in"
	echo "  - Browse repositories and issues"
	echo "  - Test git clone/pull/push"
	echo "  - Test Actions/Runner if you use them"
	echo
	read -r -p "Press Enter to continue from ${current_major} to ${next_major}, or Ctrl+C to stop... " _
}

upgrade_major() {
	local major="$1"
	local compose_cmd="$2"

	log_step "Switching Forgejo image to major ${major}"
	rewrite_image_tag "$major"

	log_step "Pulling ${IMAGE_REPO}:${major}"
	( cd "$FORGEJO_DIR" && $compose_cmd pull )
	log_ok "Image pulled."

	log_step "Recreating Forgejo container"
	( cd "$FORGEJO_DIR" && $compose_cmd up -d )
	log_ok "Container recreated."

	log_step "Waiting for Forgejo container to be running"
	if wait_for_container; then
		log_ok "Forgejo is running on major ${major}"
	else
		log_err "Forgejo container did not become ready after upgrading to ${major}"
		exit 1
	fi

	log_step "Runtime version report"
	show_runtime_version
}

require_command docker
require_command grep
require_command sed
require_command tar
require_numeric_major "$TARGET_MAJOR"

if [ ! -d "$FORGEJO_DIR" ]; then
	log_err "Forgejo directory not found: $FORGEJO_DIR"
	exit 1
fi

if [ ! -f "$COMPOSE_FILE" ]; then
	log_err "Forgejo compose file not found: $COMPOSE_FILE"
	exit 1
fi

COMPOSE_CMD="$(get_compose_cmd)"
CURRENT_MAJOR="$(extract_current_major)"
require_numeric_major "$CURRENT_MAJOR"

if [ "$CURRENT_MAJOR" -ge "$TARGET_MAJOR" ]; then
	log_warn "Current Forgejo major (${CURRENT_MAJOR}) is already >= target (${TARGET_MAJOR})."
	exit 0
fi

echo "Forgejo safe upgrade"
echo "  Directory     : $FORGEJO_DIR"
echo "  Compose file  : $COMPOSE_FILE"
echo "  Image repo    : $IMAGE_REPO"
echo "  Current major : $CURRENT_MAJOR"
echo "  Target major  : $TARGET_MAJOR"
echo

if [ "$AUTO_CONFIRM" -eq 0 ]; then
	read -r -p "Continue with sequential major upgrades? [y/N] " answer
	if [[ ! "$answer" =~ ^[Yy]$ ]]; then
		echo "Cancelled."
		exit 0
	fi
fi

if [ "$SKIP_BACKUP" -eq 0 ]; then
	backup_forgejo
else
	log_warn "Skipping backup because --skip-backup was provided."
fi

major="$CURRENT_MAJOR"
while [ "$major" -lt "$TARGET_MAJOR" ]; do
	next_major=$((major + 1))
	upgrade_major "$next_major" "$COMPOSE_CMD"
	major="$next_major"

	if [ "$major" -lt "$TARGET_MAJOR" ]; then
		prompt_continue "$major" "$((major + 1))"
	fi
done

echo
log_ok "Forgejo upgrade sequence completed."
log_warn "Run post-upgrade checks in the UI and review repository access, SSH, and Actions behavior."
