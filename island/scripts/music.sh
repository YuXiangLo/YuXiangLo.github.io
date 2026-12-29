#!/bin/sh
# Turns a music loop in audio-src/ into the small file that the site plays: scripts/music.sh music-day 16
# The second value is how many dB to add. MP3 adds a little silence at both ends, so the loop is wrapped in half a second of itself.
# src/audio.ts then repeats a stretch inside the file that is exactly as long as the original.
# The island plays a fuller version of music-day, made by scripts/music-fuller.py c. This script alone makes the plain one.
set -e
cd "$(dirname "$0")/.."
mend="[0]anull[m]"
# music-day.wav came with a crossfade that blurs its first beat and adds an early note at the end. The tune repeats every
# 8 bars, so take the start from bar 5 and the end from bar 12 instead. Both cuts are in silence. (One bar is 111410.55 samples.)
if [ "$1" = music-day ]; then
  mend="[0]asplit=3[x][y][z];[x]atrim=start_sample=445642:end_sample=469897,asetpts=PTS-STARTPTS[s];[y]atrim=start_sample=24255:end_sample=2199546,asetpts=PTS-STARTPTS[t];[z]atrim=start_sample=1308262:end_sample=1336927,asetpts=PTS-STARTPTS[u];[s][t][u]concat=n=3:v=0:a=1[m]"
fi
mkdir -p .cache
ffmpeg -v error -y -i "audio-src/$1.wav" -filter_complex "$mend" -map "[m]" -c:a pcm_s16le ".cache/$1.wav"
[ -z "$MEND_ONLY" ] || exit 0 # for scripts/music-fuller.py
ffmpeg -v error -y -i ".cache/$1.wav" -filter_complex "[0]asplit=3[a][b][c];[a]areverse,atrim=0:0.5,areverse[pre];[c]atrim=0:0.5[post];[pre][b][post]concat=n=3:v=0:a=1,volume=${2:-0}dB" -c:a libmp3lame -b:a 112k "public/audio/$1.mp3"
