import { Chapter } from './chapter';
import { Character } from './character';
import { Setting } from './setting';
import { WorldSetting } from './world';

export interface Foreshadowing {
  id: string;
  content: string;
  status: 'open' | 'resolved';
  chapterId: string;
  resolvedChapterId?: string;
  createdAt?: number;
}

export interface Scrap {
  id: string;
  content: string;
  createdAt: number;
}

export interface Story {
  id: string;
  title: string;
  background: string;
  outline: string;
  genre: string;
  characters: Character[];
  chapters: Chapter[];
  settings?: Setting[];
  worldSettings?: WorldSetting[];
  foreshadowings?: Foreshadowing[];
  scraps?: Scrap[];
  updatedAt: number;
}
