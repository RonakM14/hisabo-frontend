#!/bin/bash
# Optional offline regeneration on macOS with Xcode command-line tools and FFmpeg.
# Run from the repository root with bash scripts/films/regenerate.sh
set -euo pipefail
cd "$(dirname "$0")"
command -v ffmpeg >/dev/null
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
clang++ -O3 -std=c++17 -ffast-math -fblocks render.cpp -o "$work/render"
mkdir -p ../../public/films
for film in flow build; do
  for spec in 1280:3800 1920:9500 2560:15500 3840:30000; do
    width=${spec%:*}
    rate=${spec#*:}
    name=$film$width.mp4
    "$work/render" "$film" "$width" | ffmpeg -loglevel error -stats -f rawvideo \
      -pixel_format bgra -video_size "${width}x$((width*9/16))" -framerate 60 -i - \
      -c:v libx264 -preset veryfast -b:v "${rate}k" -g 60 -pix_fmt yuv420p \
      -movflags +faststart "$work/$name"
    mv "$work/$name" ../../public/films/
  done
  ffmpeg -loglevel error -i "../../public/films/${film}1920.mp4" -frames:v 1 -q:v 2 "$work/$film.jpg"
  mv "$work/$film.jpg" ../../public/films/
done
