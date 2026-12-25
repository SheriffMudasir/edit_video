#!/usr/bin/env python3
"""Transcribe video/audio (Yoruba, English, or code-switched) with Gemini Transcribe 1
and translate/align segments into English captions for Remotion and SRT.

Requires GEMINI_API_KEY in the environment.
"""

from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path
from typing import Any

from google import genai


def extract_audio_mp3(input_path: Path, output_path: Path) -> None:
    cmd = [
        "ffmpeg",
        "-y",
        "-i",
        str(input_path),
        "-vn",
        "-ac",
        "1",
        "-ar",
        "16000",
        "-b:a",
        "64k",
        str(output_path),
    ]
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def ms_to_srt_time(ms: int) -> str:
    ms = max(0, int(ms))
    hours, rem = divmod(ms, 3_600_000)
    minutes, rem = divmod(rem, 60_000)
    seconds, millis = divmod(rem, 1000)
    return f"{hours:02d}:{minutes:02d}:{seconds:02d},{millis:03d}"


def write_srt(segments: list[dict[str, Any]], path: Path, bilingual: bool = False) -> None:
    lines: list[str] = []
    for idx, seg in enumerate(segments, start=1):
        start = ms_to_srt_time(seg["startMs"])
        end = ms_to_srt_time(seg["endMs"])
        english = seg.get("englishText", "").strip()
        original = seg.get("originalText", "").strip()
        if bilingual and original and original != english:
            text = f"{original}\n{english}"
        else:
            text = english or original
        lines.append(f"{idx}\n{start} --> {end}\n{text}\n")
    path.write_text("\n".join(lines), encoding="utf-8")


def extract_words_from_interaction(interaction: Any) -> list[dict[str, Any]]:
    words: list[dict[str, Any]] = []
    for step in getattr(interaction, "steps", []) or []:
        if getattr(step, "type", None) != "model_output":
            continue
        for item in getattr(step, "content", []) or []:
            text = getattr(item, "text", None) or ""
            annotations = getattr(item, "annotations", None) or []
            for ann in annotations:
                word_info = getattr(ann, "word_info", None)
                if word_info is None and isinstance(ann, dict):
                    word_info = ann.get("word_info")
                if not word_info:
                    continue
                for w in word_info:
                    d = w if isinstance(w, dict) else w.model_dump()
                    start_s = d.get("start_offset") or d.get("start_time")
                    end_s = d.get("end_offset") or d.get("end_time")
                    word_text = d.get("word")
                    if word_text is None and text:
                        start_idx = d.get("start_index")
                        end_idx = d.get("end_index")
                        if start_idx is not None and end_idx is not None:
                            word_text = text.encode("utf-8")[start_idx:end_idx].decode(
                                "utf-8", errors="replace"
                            )
                    words.append(
                        {
                            "word": (word_text or "").strip(),
                            "start": str(start_s) if start_s is not None else "",
                            "end": str(end_s) if end_s is not None else "",
                        }
                    )
    return words


def translate_segments(
    client: genai.Client,
    transcript: str,
    words: list[dict[str, Any]],
) -> list[dict[str, Any]]:
    prompt = f"""You are a professional Yoruba-to-English video caption editor and translator.

Given a verbatim transcript (which may be in Yoruba, English, or code-switched Yoruba + English)
and optional word-level timing entries, produce clean, readable, accurately timed English caption
segments suitable for short-form video subtitles.

Rules:
- Preserve exact Yoruba diacritics in `originalText` when possible.
- Translate every Yoruba or mixed Yoruba/English phrase naturally and accurately into `englishText`.
- If a segment is already pure English, keep `englishText` faithful and punchy.
- Keep each caption short (max ~12 words, 1–2 lines) and align `startMs`/`endMs` faithfully to the timings.
- Do NOT overlap segments. Ensure `endMs > startMs`.
- Return ONLY a valid JSON array of objects with keys:
  `startMs` (int), `endMs` (int), `originalText` (string), `englishText` (string), `language` ("yo" | "en" | "yo-en").

Transcript:
{transcript}

Word timings (JSON):
{json.dumps(words[:2000], ensure_ascii=False)}
"""
    response = client.interactions.create(
        model="gemini-helium",
        input=prompt,
        response_format={"type": "text"},
    )
    raw = (response.output_text or "").strip()
    if raw.startswith("```"):
        raw = raw.split("\n", 1)[-1].rsplit("```", 1)[0].strip()
    data = json.loads(raw)
    if not isinstance(data, list):
        raise ValueError("Expected JSON array of caption segments")
    return data


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path, help="Input video or audio file")
    parser.add_argument(
        "-o",
        "--out-dir",
        type=Path,
        default=Path("public/media"),
        help="Output directory for captions JSON and SRT files",
    )
    parser.add_argument(
        "--languages",
        nargs="*",
        default=None,
        help="Optional BCP-47 hints (e.g. yo-NG en-NG). Omit for auto-detect.",
    )
    args = parser.parse_args()

    if not os.environ.get("GEMINI_API_KEY"):
        print("Error: GEMINI_API_KEY environment variable is not set.", file=sys.stderr)
        return 1

    args.out_dir.mkdir(parents=True, exist_ok=True)
    client = genai.Client(http_options={"api_version": "v1beta"})

    with tempfile.TemporaryDirectory() as tmpdir:
        audio_path = args.input
        if args.input.suffix.lower() not in {".mp3", ".wav", ".m4a", ".flac", ".ogg"}:
            audio_path = Path(tmpdir) / "extracted.mp3"
            print(f"Extracting audio from {args.input} ...")
            extract_audio_mp3(args.input, audio_path)

        print(f"Uploading {audio_path} to Gemini Files API ...")
        audio_file = client.files.upload(file=str(audio_path))

        transcription_config: dict[str, Any] = {
            "mode": {
                "type": "verbatim",
                "timestamp_granularities": ["word"],
            }
        }
        if args.languages:
            transcription_config["language_codes"] = args.languages

        print("Transcribing with gemini-transcribe-1 ...")
        tx = client.interactions.create(
            model="gemini-transcribe-1",
            input=[
                {
                    "type": "audio",
                    "uri": audio_file.uri,
                    "mime_type": audio_file.mime_type,
                }
            ],
            generation_config={"transcription_config": transcription_config},
        )
        transcript = (tx.output_text or "").strip()
        words = extract_words_from_interaction(tx)

        raw_transcript_path = args.out_dir / f"{args.input.stem}.transcript.txt"
        raw_transcript_path.write_text(transcript + "\n", encoding="utf-8")
        print(f"Saved raw transcript: {raw_transcript_path}")

        print("Translating Yoruba/mixed segments to English captions with gemini-helium ...")
        segments = translate_segments(client, transcript, words)

        json_path = args.out_dir / f"{args.input.stem}.captions.json"
        srt_en_path = args.out_dir / f"{args.input.stem}.en.srt"
        srt_bi_path = args.out_dir / f"{args.input.stem}.bilingual.srt"

        json_path.write_text(
            json.dumps(segments, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )
        write_srt(segments, srt_en_path, bilingual=False)
        write_srt(segments, srt_bi_path, bilingual=True)

        print(f"Saved Remotion captions JSON: {json_path}")
        print(f"Saved English SRT:            {srt_en_path}")
        print(f"Saved bilingual SRT:          {srt_bi_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
