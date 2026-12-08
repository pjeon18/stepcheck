#!/bin/zsh
# Puts "Motivate Me" by Mixaund under a film (video copied, not re-encoded): fade in 0.3s, out over the last 2.5s.
# Usage: ./music.sh in.mp4 out.mp4
# Credit (shown in the portfolio chapter): Motivate Me by Mixaund | https://mixaund.bandcamp.com
# Royalty Free Music by https://www.free-stock-music.com
set -e
here="$(cd "$(dirname "$0")" && pwd)"
d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$1")
ffmpeg -y -loglevel error -i "$1" -i "$here/motivate-me.mp3" -map 0:v -map 1:a -c:v copy \
  -af "volume=0.8,afade=t=in:d=0.3,afade=t=out:st=$(echo "$d - 2.5" | bc):d=2.5" -c:a aac -b:a 192k -t "$d" -movflags +faststart "$2"
