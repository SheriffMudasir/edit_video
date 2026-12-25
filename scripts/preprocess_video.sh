#!/usr/bin/env bash
set -euo pipefail

# Helper utilities for preparing raw video files for Remotion & Gemini processing.
# Usage:
#   ./scripts/preprocess_video.sh probe <input.mp4>
#   ./scripts/preprocess_video.sh extract-audio <input.mp4> <output.mp3>
#   ./scripts/preprocess_video.sh normalize <input.mp4> <output.mp4>
#   ./scripts/preprocess_video.sh burn-srt <input.mp4> <captions.srt> <output.mp4>

cmd="${1:-}"
case "$cmd" in
  probe)
    input="${2:?Usage: $0 probe <input>}"
    ffprobe -v quiet -print_format json -show_format -show_streams "$input"
    ;;
  extract-audio)
    input="${2:?Usage: $0 extract-audio <input> <output.mp3>}"
    output="${3:?Usage: $0 extract-audio <input> <output.mp3>}"
    ffmpeg -y -i "$input" -vn -ac 1 -ar 16000 -b:a 64k "$output"
    ;;
  normalize)
    input="${2:?Usage: $0 normalize <input> <output.mp4>}"
    output="${3:?Usage: $0 normalize <input> <output.mp4>}"
    ffmpeg -y -i "$input" -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p \
      -af "loudnorm=I=-16:TP=-1.5:LRA=11" -c:a aac -b:a 192k -movflags +faststart \
      "$output"
    ;;
  burn-srt)
    input="${2:?Usage: $0 burn-srt <input> <captions.srt> <output.mp4>}"
    srt="${3:?Usage: $0 burn-srt <input> <captions.srt> <output.mp4>}"
    output="${4:?Usage: $0 burn-srt <input> <captions.srt> <output.mp4>}"
    ffmpeg -y -i "$input" \
      -vf "subtitles='${srt}':force_style='FontName=Noto Sans,FontSize=20,PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,BackColour=&H80000000,BorderStyle=3,Outline=1,MarginV=40'" \
      -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p -c:a copy -movflags +faststart \
      "$output"
    ;;
  *)
    echo "Usage: $0 {probe|extract-audio|normalize|burn-srt} ..." >&2
    exit 1
    ;;
esac
