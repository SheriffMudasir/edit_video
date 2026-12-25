#!/usr/bin/env python3
"""Generate background music with Gemini Lyria (lyria-3-clip-preview or lyria-4).

Requires GEMINI_API_KEY in the environment.
"""

from __future__ import annotations

import argparse
import base64
import os
import sys
from pathlib import Path

from google import genai
from dotenv import load_dotenv

load_dotenv(override=True)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("prompt", help="Music prompt describing genre, mood, BPM, and instrumentation")
    parser.add_argument(
        "-o",
        "--output",
        type=Path,
        default=Path("public/media/bgm.mp3"),
        help="Output audio file path (.mp3 or .wav)",
    )
    parser.add_argument(
        "--model",
        default="lyria-3-clip-preview",
        choices=["lyria-3-clip-preview", "lyria-3.5", "lyria-4"],
        help="Lyria model to use (default: lyria-3-clip-preview for 30s loopable clips)",
    )
    args = parser.parse_args()

    if not os.environ.get("GEMINI_API_KEY"):
        print("Error: GEMINI_API_KEY environment variable is not set.", file=sys.stderr)
        return 1

    client = genai.Client(http_options={"api_version": "v1beta", "timeout": 300_000})

    kwargs = {"model": args.model, "input": args.prompt}
    if args.output.suffix.lower() == ".wav":
        kwargs["response_format"] = {"type": "audio", "mime_type": "audio/wav"}

    print(f"Generating background music with {args.model} ...")
    interaction = client.interactions.create(**kwargs)

    if not interaction.output_audio or not interaction.output_audio.data:
        print("Error: No audio returned by model.", file=sys.stderr)
        if interaction.output_text:
            print(interaction.output_text, file=sys.stderr)
        return 1

    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_bytes(base64.b64decode(interaction.output_audio.data))
    print(f"Saved music track: {args.output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
