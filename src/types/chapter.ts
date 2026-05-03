export interface ChapterSnapshot {
  id: string;
  chapterId: string;
  content: string;
  summary: string;
  label: string;
  createdAt: number;
}

export interface Chapter {
  id: string;
  title: string;
  content: string;
  summary: string;
  order?: number;
  tension?: number;
  snapshots?: ChapterSnapshot[];
}
