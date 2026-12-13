#!/usr/bin/env bash
# Copy the calculator widget (calc.js + calc.css + engine) into another site, e.g.
#   bash scripts/sync-widget.sh ~/PycharmProjects/t_hub_web_landing/public/calc
set -euo pipefail
cd "$(dirname "$0")/.."
D="${1:?target folder}"
mkdir -p "$D/engine"
cp site-finops/assets/calc.js site-finops/assets/calc.css "$D/"
cp engine/prices.js engine/finops.js engine/company.js "$D/engine/"
echo "widget copied to $D ($(git rev-parse --short HEAD))"
