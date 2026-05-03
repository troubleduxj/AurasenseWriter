import { create } from "zustand";
import { v4 as uuidv4 } from "uuid";
import { dbService } from "../services/dbService";
import {
  Story,
  Chapter,
  Character,
  Setting,
  WorldSetting,
  Foreshadowing,
  Scrap,
  ChapterSnapshot
} from "../types";

interface StoryState {
  stories: Story[];
  activeStoryId: string | null;
  activeChapterId: string | null;

  setStories: (stories: Story[]) => void;
  createStory: (title?: string) => string;
  setActiveStoryId: (id: string | null) => void;
  setActiveChapterId: (id: string | null) => void;
  deleteStory: (id: string) => void;

  updateStory: (updates: Partial<Story>) => void;
  updateStoryById: (id: string, updates: Partial<Story>) => void;
  addCharacter: (character: Omit<Character, "id">) => void;
  updateCharacter: (id: string, updates: Partial<Character>) => void;
  addChapter: (chapter: Omit<Chapter, "id">) => void;
  updateChapter: (id: string, updates: Partial<Chapter>) => void;
  deleteChapter: (id: string) => void;

  addSetting: (setting: Omit<Setting, "id">) => void;
  updateSetting: (id: string, updates: Partial<Setting>) => void;

  addWorldSetting: (worldSetting: Omit<WorldSetting, "id">) => void;
  updateWorldSetting: (id: string, updates: Partial<WorldSetting>) => void;
  reorderChapters: (
    storyId: string,
    fromIndex: number,
    toIndex: number,
  ) => void;

  addForeshadowing: (foreshadowing: Omit<Foreshadowing, "id">) => void;
  updateForeshadowing: (id: string, updates: Partial<Foreshadowing>) => void;
  deleteForeshadowing: (id: string) => void;

  addScrap: (content: string) => void;
  deleteScrap: (id: string) => void;

  saveSnapshot: (chapterId: string, label: string) => void;
}

const createDefaultStory = (title: string = "未命名小说"): Story => {
  const chapterId = uuidv4();
  return {
    id: uuidv4(),
    title,
    background: "",
    genre: "奇幻",
    outline: "",
    characters: [],
    settings: [],
    worldSettings: [],
    foreshadowings: [],
    scraps: [],
    updatedAt: Date.now(),
    chapters: [
      {
        id: chapterId,
        title: "第1章",
        content: "",
        summary: "",
        order: 0,
        tension: 0,
      },
    ],
  };
};

export const useStoryStore = create<StoryState>((set, get) => ({
  stories: [],
  activeStoryId: null,
  activeChapterId: null,

  setStories: (stories: Story[]) => set({ stories }),

  createStory: (title?: string) => {
    const newStory = createDefaultStory(title);
    set((state) => ({
      stories: [newStory, ...state.stories],
      activeStoryId: newStory.id,
      activeChapterId: newStory.chapters[0].id,
    }));
    dbService.saveStory(newStory).then(() => {
      dbService.saveChapter(newStory.id, newStory.chapters[0]);
    });
    return newStory.id;
  },

  setActiveStoryId: (id) => set({ activeStoryId: id }),
  setActiveChapterId: (id) => set({ activeChapterId: id }),

  deleteStory: (id) => {
    set((state) => ({
      stories: state.stories.filter((s) => s.id !== id),
      activeStoryId: state.activeStoryId === id ? null : state.activeStoryId,
      activeChapterId:
        state.activeStoryId === id ? null : state.activeChapterId,
    }));
    dbService.deleteStory(id);
  },

  updateStory: (updates) => {
    set((state) => {
      if (!state.activeStoryId) return state;
      const newStories = state.stories.map((s) =>
        s.id === state.activeStoryId
          ? { ...s, ...updates, updatedAt: Date.now() }
          : s,
      );
      const updatedStory = newStories.find((s) => s.id === state.activeStoryId);
      if (updatedStory) dbService.saveStory(updatedStory);
      return { stories: newStories };
    });
  },

  updateStoryById: (id, updates) => {
    set((state) => {
      const newStories = state.stories.map((s) =>
        s.id === id ? { ...s, ...updates, updatedAt: Date.now() } : s,
      );
      const updatedStory = newStories.find((s) => s.id === id);
      if (updatedStory) dbService.saveStory(updatedStory);
      return { stories: newStories };
    });
  },

  addCharacter: (character) => {
    const id = uuidv4();
    set((state) => {
      if (!state.activeStoryId) return state;
      const char = { ...character, id };
      const newStories = state.stories.map((s) =>
        s.id === state.activeStoryId
          ? { ...s, characters: [...s.characters, char], updatedAt: Date.now() }
          : s,
      );
      dbService.saveCharacter(state.activeStoryId, char);
      return { stories: newStories };
    });
  },

  updateCharacter: (id, updates) => {
    set((state) => {
      if (!state.activeStoryId) return state;
      let updatedChar: Character | null = null;
      const newStories = state.stories.map((s) => {
        if (s.id === state.activeStoryId) {
          const newChars = s.characters.map((c) => {
            if (c.id === id) {
              updatedChar = { ...c, ...updates };
              return updatedChar;
            }
            return c;
          });
          return { ...s, characters: newChars, updatedAt: Date.now() };
        }
        return s;
      });
      if (state.activeStoryId && updatedChar) {
        dbService.saveCharacter(state.activeStoryId, updatedChar);
      }
      return { stories: newStories };
    });
  },

  addChapter: (chapter) => {
    const id = uuidv4();
    const newChapter = { ...chapter, id };
    set((state) => {
      if (!state.activeStoryId) return state;
      const newStories = state.stories.map((s) =>
        s.id === state.activeStoryId
          ? {
              ...s,
              chapters: [...s.chapters, newChapter],
              updatedAt: Date.now(),
            }
          : s,
      );
      dbService.saveChapter(state.activeStoryId, newChapter);
      return { activeChapterId: id, stories: newStories };
    });
  },

  updateChapter: (id, updates) => {
    set((state) => {
      if (!state.activeStoryId) return state;
      let updatedChap: Chapter | null = null;
      const newStories = state.stories.map((s) => {
        if (s.id === state.activeStoryId) {
          const newChaps = s.chapters.map((c) => {
            if (c.id === id) {
              updatedChap = { ...c, ...updates };
              return updatedChap;
            }
            return c;
          });
          return { ...s, chapters: newChaps, updatedAt: Date.now() };
        }
        return s;
      });
      if (state.activeStoryId && updatedChap) {
        dbService.saveChapter(state.activeStoryId, updatedChap);
      }
      return { stories: newStories };
    });
  },

  deleteChapter: (id) => {
    set((state) => {
      if (!state.activeStoryId) return state;
      const newStories = state.stories.map((s) => {
        if (s.id === state.activeStoryId) {
          const newChapters = s.chapters.filter((c) => c.id !== id);
          return { ...s, chapters: newChapters, updatedAt: Date.now() };
        }
        return s;
      });
      dbService.deleteChapter(state.activeStoryId, id);
      return {
        stories: newStories,
        activeChapterId:
          state.activeChapterId === id ? null : state.activeChapterId,
      };
    });
  },

  addSetting: (setting) => {
    const id = uuidv4();
    set((state) => {
      if (!state.activeStoryId) return state;
      const newSetting = { ...setting, id };
      const newStories = state.stories.map((s) =>
        s.id === state.activeStoryId
          ? {
              ...s,
              settings: [...(s.settings || []), newSetting],
              updatedAt: Date.now(),
            }
          : s,
      );
      dbService.saveSetting(state.activeStoryId, newSetting);
      return { stories: newStories };
    });
  },

  updateSetting: (id, updates) => {
    set((state) => {
      if (!state.activeStoryId) return state;
      let updatedSetting: Setting | null = null;
      const newStories = state.stories.map((s) => {
        if (s.id === state.activeStoryId) {
          const newSettings = (s.settings || []).map((c) => {
            if (c.id === id) {
              updatedSetting = { ...c, ...updates };
              return updatedSetting;
            }
            return c;
          });
          return { ...s, settings: newSettings, updatedAt: Date.now() };
        }
        return s;
      });
      if (state.activeStoryId && updatedSetting) {
        dbService.saveSetting(state.activeStoryId, updatedSetting);
      }
      return { stories: newStories };
    });
  },

  addWorldSetting: (ws) => {
    const id = uuidv4();
    set((state) => {
      if (!state.activeStoryId) return state;
      const newWs = { ...ws, id };
      const newStories = state.stories.map((s) =>
        s.id === state.activeStoryId
          ? {
              ...s,
              worldSettings: [...(s.worldSettings || []), newWs],
              updatedAt: Date.now(),
            }
          : s,
      );
      dbService.saveWorldSetting(state.activeStoryId, newWs);
      return { stories: newStories };
    });
  },

  updateWorldSetting: (id, updates) => {
    set((state) => {
      if (!state.activeStoryId) return state;
      let updatedWs: WorldSetting | null = null;
      const newStories = state.stories.map((s) => {
        if (s.id === state.activeStoryId) {
          const newWs = (s.worldSettings || []).map((c) => {
            if (c.id === id) {
              updatedWs = { ...c, ...updates };
              return updatedWs;
            }
            return c;
          });
          return { ...s, worldSettings: newWs, updatedAt: Date.now() };
        }
        return s;
      });
      if (state.activeStoryId && updatedWs) {
        dbService.saveWorldSetting(state.activeStoryId, updatedWs);
      }
      return { stories: newStories };
    });
  },

  reorderChapters: (storyId, fromIndex, toIndex) => {
    set((state) => {
      const newStories = state.stories.map((s) => {
        if (s.id === storyId) {
          const newChapters = [...s.chapters];
          const [movedItem] = newChapters.splice(fromIndex, 1);
          newChapters.splice(toIndex, 0, movedItem);

          return { ...s, chapters: newChapters, updatedAt: Date.now() };
        }
        return s;
      });

      // Persist the order in Firebase. We'll update the 'order' field.
      const updatedStory = newStories.find((s) => s.id === storyId);
      if (updatedStory) {
        updatedStory.chapters.forEach((chap, idx) => {
          dbService.updateChapterOrder(storyId, chap.id, idx);
        });
      }

      return { stories: newStories };
    });
  },

  addForeshadowing: (fs) => {
    const id = uuidv4();
    set((state) => {
      if (!state.activeStoryId) return state;
      const newFs = { ...fs, id };
      const newStories = state.stories.map((s) =>
        s.id === state.activeStoryId
          ? {
              ...s,
              foreshadowings: [...(s.foreshadowings || []), newFs],
              updatedAt: Date.now(),
            }
          : s,
      );
      dbService.saveForeshadowing(state.activeStoryId, newFs);
      return { stories: newStories };
    });
  },

  updateForeshadowing: (id, updates) => {
    set((state) => {
      if (!state.activeStoryId) return state;
      let updatedFs: Foreshadowing | null = null;
      const newStories = state.stories.map((s) => {
        if (s.id === state.activeStoryId) {
          const newFsList = (s.foreshadowings || []).map((f) => {
            if (f.id === id) {
              updatedFs = { ...f, ...updates };
              return updatedFs;
            }
            return f;
          });
          return { ...s, foreshadowings: newFsList, updatedAt: Date.now() };
        }
        return s;
      });
      if (state.activeStoryId && updatedFs) {
        dbService.saveForeshadowing(state.activeStoryId, updatedFs);
      }
      return { stories: newStories };
    });
  },

  deleteForeshadowing: (id) => {
    set((state) => {
      if (!state.activeStoryId) return state;
      const newStories = state.stories.map((s) => {
        if (s.id === state.activeStoryId) {
          const newFsList = (s.foreshadowings || []).filter((f) => f.id !== id);
          return { ...s, foreshadowings: newFsList, updatedAt: Date.now() };
        }
        return s;
      });
      dbService.deleteForeshadowing(state.activeStoryId, id);
      return { stories: newStories };
    });
  },

  addScrap: (content) => {
    const id = uuidv4();
    set((state) => {
      if (!state.activeStoryId) return state;
      const newScrap: Scrap = { id, content, createdAt: Date.now() };
      const newStories = state.stories.map((s) =>
        s.id === state.activeStoryId
          ? {
              ...s,
              scraps: [...(s.scraps || []), newScrap],
              updatedAt: Date.now(),
            }
          : s,
      );
      dbService.saveScrap(state.activeStoryId, newScrap);
      return { stories: newStories };
    });
  },

  deleteScrap: (id) => {
    set((state) => {
      if (!state.activeStoryId) return state;
      const newStories = state.stories.map((s) => {
        if (s.id === state.activeStoryId) {
          const newScraps = (s.scraps || []).filter((sc) => sc.id !== id);
          return { ...s, scraps: newScraps, updatedAt: Date.now() };
        }
        return s;
      });
      dbService.deleteScrap(state.activeStoryId, id);
      return { stories: newStories };
    });
  },

  saveSnapshot: (chapterId, label) => {
    const id = uuidv4();
    set((state) => {
      if (!state.activeStoryId) return state;
      let snapshotData: ChapterSnapshot | null = null;
      const newStories = state.stories.map((s) => {
        if (s.id === state.activeStoryId) {
          const newChapters = s.chapters.map((c) => {
            if (c.id === chapterId) {
              snapshotData = {
                id,
                chapterId,
                content: c.content,
                summary: c.summary,
                label,
                createdAt: Date.now()
              };
              return { ...c, snapshots: [...(c.snapshots || []), snapshotData] };
            }
            return c;
          });
          return { ...s, chapters: newChapters, updatedAt: Date.now() };
        }
        return s;
      });
      if (state.activeStoryId && snapshotData) {
        dbService.saveSnapshot(state.activeStoryId, chapterId, snapshotData);
      }
      return { stories: newStories };
    });
  },
}));
