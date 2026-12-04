#!/usr/bin/env bash
# Optional: cut the single ElevenLabs take into one mp3 per phrase (audio/clips/<key>.mp3), using audio/clips.json.
# The deck itself plays straight from audio/elliot_take.mp3, so this is only for reuse in other projects.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p audio/clips
node -e '
const j = require("./audio/clips.json");
for (const [k, c] of Object.entries(j.clips)) { const d = c.b - c.a + 0.3; console.log(k, Math.max(0, c.a - 0.06).toFixed(3), d.toFixed(3), (d - 0.08).toFixed(3)); }
' | while read -r key start dur fade; do
  ffmpeg -nostdin -loglevel error -y -ss "$start" -t "$dur" -i audio/elliot_take.mp3 -af "afade=t=in:d=0.02,afade=t=out:st=$fade:d=0.08" -c:a libmp3lame -q:a 3 "audio/clips/$key.mp3"
  echo "audio/clips/$key.mp3"
done
