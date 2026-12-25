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
  const { fps } = useVideoConfig();
  const currentMs = (frame / fps) * 1000;

  const activeCaption = captions.find(
    (c) => currentMs >= c.startMs && currentMs <= c.endMs
  );

  const titleOpacity = title
    ? interpolate(frame, [0, 12, fps * 2.5, fps * 3], [0, 1, 1, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    : 0;

  const captionPop = activeCaption
    ? spring({
        frame: Math.max(0, Math.round(((currentMs - activeCaption.startMs) / 1000) * fps)),
        fps,
        config: { damping: 20, stiffness: 220, mass: 0.6 },
      })
    : 0;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#0a0a0c",
        fontFamily: "'Noto Sans', 'Liberation Sans', sans-serif",
      }}
    >
      {videoFile ? (
        <OffthreadVideo
          src={staticFile(`media/${videoFile}`)}
          volume={videoVolume}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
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

      {bgmFile ? (
        <Audio src={staticFile(`media/${bgmFile}`)} volume={bgmVolume} loop />
      ) : null}

      {title && titleOpacity > 0.01 ? (
        <AbsoluteFill
          style={{
            justifyContent: "flex-start",
            alignItems: "center",
            paddingTop: 120,
            opacity: titleOpacity,
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              backgroundColor: "rgba(0, 0, 0, 0.62)",
              color: "#ffffff",
              padding: "18px 36px",
              borderRadius: 16,
              fontSize: 44,
              fontWeight: 800,
              letterSpacing: -0.5,
              maxWidth: "85%",
              textAlign: "center",
              backdropFilter: "blur(8px)",
            }}
          >
            {title}
          </div>
        </AbsoluteFill>
      ) : null}

      {activeCaption ? (
        <AbsoluteFill
          style={{
            justifyContent: "flex-end",
            alignItems: "center",
            paddingBottom: 140,
            paddingLeft: 48,
            paddingRight: 48,
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              transform: `scale(${0.92 + 0.08 * captionPop})`,
              backgroundColor: "rgba(0, 0, 0, 0.72)",
              borderRadius: 18,
              padding: "16px 28px",
              maxWidth: "90%",
              textAlign: "center",
              boxShadow: "0 10px 30px rgba(0, 0, 0, 0.45)",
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
                  marginBottom: 8,
                  lineHeight: 1.25,
                }}
              >
                {activeCaption.originalText}
              </div>
            ) : null}
            <div
              style={{
                color: "#ffffff",
                fontSize: 42,
                fontWeight: 800,
                lineHeight: 1.25,
                textShadow: "0 2px 6px rgba(0,0,0,0.65)",
              }}
            >
              {activeCaption.englishText}
            </div>
          </div>
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};
