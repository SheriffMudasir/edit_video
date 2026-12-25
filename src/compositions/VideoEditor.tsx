import React from "react";
import {
  AbsoluteFill,
  Audio,
  OffthreadVideo,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { VideoEditorProps } from "../types/captions";

export const VideoEditor: React.FC<VideoEditorProps> = ({
  videoFile,
  bgmFile,
  bgmVolume,
  videoVolume,
  captions,
  showOriginalCaption,
  title,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const currentMs = (frame / fps) * 1000;

  const progress = Math.min(1, Math.max(0, frame / Math.max(1, durationInFrames - 1)));

  // Subtle slow zoom centered slightly above middle so the speaker's head/cap stays framed
  const subtleScale = interpolate(frame, [0, durationInFrames], [1.0, 1.055], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Gentle fade-in and fade-out
  const sceneOpacity = interpolate(
    frame,
    [0, 10, durationInFrames - 15, durationInFrames],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const activeCaption = captions.find(
    (c) => currentMs >= c.startMs && currentMs <= c.endMs
  );

  const titleEnter = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 160 },
  });
  const titleExit = interpolate(
    frame,
    [fps * 3.8, fps * 4.5],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );
  const titleOpacity = title ? Math.min(titleEnter, titleExit) : 0;

  const captionElapsedFrames = activeCaption
    ? Math.max(0, Math.round(((currentMs - activeCaption.startMs) / 1000) * fps))
    : 0;

  const captionPop = activeCaption
    ? spring({
        frame: captionElapsedFrames,
        fps,
        config: { damping: 20, stiffness: 240, mass: 0.55 },
      })
    : 0;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#0a0a0c",
        fontFamily: "'Noto Sans', 'Liberation Sans', sans-serif",
      }}
    >
      <AbsoluteFill style={{ opacity: sceneOpacity, overflow: "hidden" }}>
        {videoFile ? (
          <OffthreadVideo
            src={staticFile(`media/${videoFile}`)}
            volume={(f) =>
              videoVolume *
              interpolate(
                f,
                [0, 8, durationInFrames - 15, durationInFrames],
                [0, 1, 1, 0],
                { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
              )
            }
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              transform: `scale(${subtleScale})`,
              transformOrigin: "50% 30%",
            }}
          />
        ) : (
          <AbsoluteFill
            style={{
              background:
                "radial-gradient(circle at 30% 25%, #1e293b 0%, #0a0a0f 70%)",
              justifyContent: "center",
              alignItems: "center",
              color: "#e2e8f0",
              padding: 64,
              textAlign: "center",
            }}
          >
            <div style={{ fontSize: 56, fontWeight: 800, letterSpacing: -1 }}>
              edit_video
            </div>
            <div style={{ fontSize: 28, opacity: 0.75, marginTop: 18 }}>
              Remotion + FFmpeg + Yoruba→English Captions Ready
            </div>
          </AbsoluteFill>
        )}

        {/* Warm subtle top & bottom gradient scrims for crisp legibility */}
        <AbsoluteFill
          style={{
            background:
              "linear-gradient(180deg, rgba(0,0,0,0.38) 0%, rgba(0,0,0,0) 18%, rgba(0,0,0,0) 56%, rgba(10,10,14,0.68) 100%)",
            pointerEvents: "none",
          }}
        />
      </AbsoluteFill>

      {bgmFile ? (
        <Audio
          src={staticFile(`media/${bgmFile}`)}
          volume={(f) =>
            bgmVolume *
            interpolate(
              f,
              [0, fps * 2, durationInFrames - fps * 2, durationInFrames],
              [0, 1, 1, 0],
              { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
            )
          }
          loop
        />
      ) : null}

      {/* Sleek top gold progress bar */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          height: 7,
          width: `${progress * 100}%`,
          background: "linear-gradient(90deg, #d97706 0%, #fbbf24 65%, #fef08a 100%)",
          boxShadow: "0 0 12px rgba(251, 191, 36, 0.65)",
        }}
      />

      {/* Opening title badge */}
      {title && titleOpacity > 0.01 ? (
        <div
          style={{
            position: "absolute",
            top: 42,
            left: 36,
            right: 36,
            display: "flex",
            justifyContent: "flex-start",
            opacity: titleOpacity,
            transform: `translateY(${(1 - titleEnter) * -18}px)`,
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              backgroundColor: "rgba(12, 12, 16, 0.78)",
              borderLeft: "5px solid #fbbf24",
              color: "#ffffff",
              padding: "10px 22px",
              borderRadius: "0 12px 12px 0",
              boxShadow: "0 10px 28px rgba(0,0,0,0.4)",
              backdropFilter: "blur(8px)",
            }}
          >
            <div
              style={{
                fontSize: 16,
                fontWeight: 700,
                letterSpacing: 2.2,
                textTransform: "uppercase",
                color: "#fbbf24",
                marginBottom: 2,
              }}
            >
              Featured Excerpt
            </div>
            <div
              style={{
                fontSize: 28,
                fontWeight: 800,
                lineHeight: 1.15,
              }}
            >
              {title}
            </div>
          </div>
        </div>
      ) : null}

      {/* Animated lower-third caption card */}
      {activeCaption ? (
        <div
          style={{
            position: "absolute",
            bottom: 190,
            left: 44,
            right: 44,
            display: "flex",
            justifyContent: "center",
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              transform: `translateY(${(1 - captionPop) * 14}px) scale(${0.95 + 0.05 * captionPop})`,
              backgroundColor: "rgba(10, 10, 14, 0.78)",
              borderTop: "3px solid rgba(251, 191, 36, 0.85)",
              borderRadius: 18,
              padding: "20px 30px",
              maxWidth: "96%",
              textAlign: "center",
              boxShadow: "0 12px 36px rgba(0, 0, 0, 0.52)",
              backdropFilter: "blur(10px)",
            }}
          >
            {showOriginalCaption &&
            activeCaption.originalText &&
            activeCaption.originalText.trim() !==
              activeCaption.englishText.trim() ? (
              <div
                style={{
                  color: "#fbbf24",
                  fontSize: 28,
                  fontWeight: 600,
                  marginBottom: 10,
                  lineHeight: 1.3,
                }}
              >
                {activeCaption.originalText}
              </div>
            ) : null}
            <div
              style={{
                color: "#ffffff",
                fontSize: 40,
                fontWeight: 800,
                lineHeight: 1.28,
                letterSpacing: -0.2,
                textShadow: "0 2px 8px rgba(0,0,0,0.65)",
              }}
            >
              {activeCaption.englishText}
            </div>
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
