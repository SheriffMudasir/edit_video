import React from "react";
import { Composition } from "remotion";
import { VideoEditor } from "./compositions/VideoEditor";
import { videoEditorSchema, VideoEditorProps } from "./types/captions";

const defaultProps: VideoEditorProps = {
  bgmVolume: 0.16,
  videoVolume: 1,
  showOriginalCaption: false,
  title: "Ready to Edit",
  captions: [
    {
      startMs: 300,
      endMs: 2800,
      originalText: "Ẹ káàbọ̀ — Ready for your raw video.",
      englishText: "Welcome — ready for your raw video.",
      language: "yo-en",
    },
  ],
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="MainVideo"
        component={VideoEditor}
        schema={videoEditorSchema}
        durationInFrames={90}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={defaultProps}
      />
      <Composition
        id="LandscapeVideo"
        component={VideoEditor}
        schema={videoEditorSchema}
        durationInFrames={90}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={defaultProps}
      />
    </>
  );
};
