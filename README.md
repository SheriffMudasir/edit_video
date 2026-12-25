# edit_video

Video editing, Yoruba→English translation, animated captioning, and background music workspace powered by **Remotion**, **FFmpeg**, and the **Gemini API**.

## Directory layout

- `raw/` — Drop raw input videos and images here (gitignored).
- `public/media/` — Processed clips, generated background music, and caption JSON/SRT files used by Remotion.
- `out/` — Final rendered MP4 exports (gitignored).
- `src/` — Remotion compositions (`MainVideo` 1080×1920 vertical, `LandscapeVideo` 1920×1080).
- `scripts/` — Automation scripts:
  - `preprocess_video.sh` — Probe metadata, extract 16 kHz mono audio, loudness-normalize, or burn in SRT captions with FFmpeg.
  - `transcribe_and_translate.py` — Transcribe Yoruba/English speech with word timings (`gemini-transcribe-1`) and translate/segment into English captions (`gemini-helium`).
  - `generate_music.py` — Generate background music tracks with Lyria (`lyria-3-clip-preview`, `lyria-3.5`, or `lyria-4`).

## Common commands

```bash
# Typecheck Remotion project
npm run typecheck

# Open Remotion Studio preview
npm run studio

# Render final video
npm run render

# Probe raw video
./scripts/preprocess_video.sh probe raw/clip.mp4

# Transcribe & translate Yoruba/English video -> JSON + SRT
python3 scripts/transcribe_and_translate.py raw/clip.mp4 -o public/media

# Generate background music (requires GEMINI_API_KEY)
python3 scripts/generate_music.py "Warm Afrobeats-inspired ambient instrumental at 96 BPM, soft keys, subtle percussion, no vocals" -o public/media/bgm.mp3
```
