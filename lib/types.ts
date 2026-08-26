export type Mood = "평온" | "설렘" | "쓸쓸" | "따뜻" | "활기" | "몽환";
export type Tone = "plain" | "lyrical" | "poem";

export interface Walk {
  id: string;
  userId: string;
  imagePath: string;
  imageUrl: string;
  caption: string;
  tone: Tone;
  mood: Mood;
  tags: string[];
  lat: number | null;
  lng: number | null;
  region: string | null;
  takenAt: string;
  createdAt: string;
}

export interface CaptionResult {
  captions: [string, string, string];
  tags: string[];
  mood: Mood;
}
