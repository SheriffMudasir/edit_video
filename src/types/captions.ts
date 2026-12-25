import { z } from "zod";

export const captionSegmentSchema = z.object({
  startMs: z.number(),
  endMs: z.number(),
  originalText: z.string(),
  englishText: z.string(),
  language: z.string().optional(),
});

export type CaptionSegment = z.infer<typeof captionSegmentSchema>;

export const videoEditorSchema = z.object({
  videoFile: z.string().optional(),
  bgmFile: z.string().optional(),
  bgmVolume: z.number().min(0).max(1),
  videoVolume: z.number().min(0).max(1),
  captions: z.array(captionSegmentSchema),
  showOriginalCaption: z.boolean(),
  title: z.string().optional(),
});

export type VideoEditorProps = z.infer<typeof videoEditorSchema>;
