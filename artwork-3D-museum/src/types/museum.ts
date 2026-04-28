// Types for the museum components
export type FramePosition = [number, number, number];
export type FrameRotation = [number, number, number];

export interface RoomDimensions {
  width: number;
  length: number;
  height: number;
  wallTiltAngle: number;
}

export interface FramePositioningResult {
  framePositions: FramePosition[];
  frameRotations: FrameRotation[];
}

export interface ImageMetadata {
  url: string;
  alphaUrl?: string; // 可选的透明遮罩 URL
  title: string;
  artist: string;
  date: string;
  description: string;
  link: string;
}
