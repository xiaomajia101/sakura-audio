/** 全局数据模型 */

export type StyleId = 'luxury' | 'ugc' | 'tech' | 'emotional' | 'sales' | 'brand';
export type Lang = 'zh' | 'en';
export type Duration = 15 | 30 | 60;
export type Beat = 'hook' | 'pain' | 'reveal' | 'feature' | 'feature2' | 'lifestyle' | 'proof' | 'cta';

export interface Brief {
  productName: string;
  rawText: string;
  audience: string;
  style: StyleId;
  duration: Duration;
  language: Lang;
  /** 甲方产品图（修饰后 data URL） */
  productImages: { url: string }[];
}

export interface CopyResult {
  headline: string;
  body: string;
  sellingPoints: string[];
  painPoints: string[];
  cta: string;
  tone: string;
}

export interface ScriptMeta {
  title: string;
  logline: string;
  bgm: string;
  voice: string;
  totalDuration: number;
}

export interface ScriptScene {
  beat: Beat;
  index: number;
  title: string;
  duration: number;
  visual: string;
  narration: string;
  subtitle: string;
  emotion: string;
  camera: string;
  cameraEn: string;
}

export type ImageStatus = 'empty' | 'generating' | 'done' | 'failed';
export type ImageSource = 'ai' | 'upload' | 'product';
export type VideoStatus = 'idle' | 'pending' | 'generating' | 'done' | 'failed';

export interface SceneImage {
  status: ImageStatus;
  url: string | null;
  source: ImageSource | null;
}

export interface SceneVideo {
  status: VideoStatus;
  progress: number;
  taskId: string | null;
  url: string | null;
  error: string | null;
}

export interface Scene extends ScriptScene {
  id: string;
  imagePrompt: string;
  videoPrompt: string;
  image: SceneImage;
  video: SceneVideo;
}

export interface Project {
  id: string;
  brief: Brief;
  copy: CopyResult;
  script: ScriptMeta;
  scenes: Scene[];
  status: 'ready';
  generatedAt: string;
}

export interface ProductImage {
  id: string;
  name: string;
  url: string;
  enhancedUrl: string | null;
  status: 'raw' | 'enhancing' | 'enhanced' | 'failed';
}

/** 视频任务查询结果（provider 返回） */
export interface VideoTaskState {
  taskId: string;
  status: VideoStatus;
  progress: number;
  url?: string | null;
  error?: string | null;
}
