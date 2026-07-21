#!/usr/bin/env bash
set -euo pipefail

PORT="${1:-4173}"
echo "Firstlight is running at http://localhost:${PORT}"
echo "Press Ctrl+C to stop the server."
python3 -m http.server "$PORT"
