#!/bin/sh
# Prints the apps that have Maestro flows as a JSON list, for the matrix of
# e2e.yml:
#
#   apps=["agenda","atomic"]
set -eu

cd "$(dirname "$0")/.."

names=$(for flows in apps/*/.maestro; do basename "$(dirname "$flows")"; done)
echo "apps=$(printf '%s\n' "$names" | jq -Rnc '[inputs]')"
