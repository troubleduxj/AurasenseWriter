import { db, auth } from '../lib/firebase';
import { collection, doc, setDoc, getDocs, deleteDoc, serverTimestamp, getDoc, query, where } from 'firebase/firestore';
import { Story, Chapter, Character, Setting, WorldSetting } from '../types';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export const dbService = {
  async saveStory(story: Story) {
    if (!auth.currentUser) return;
    const userId = auth.currentUser.uid;
    const path = `stories/${story.id}`;
    const storyRef = doc(db, 'stories', story.id);
    
    try {
      const snap = await getDoc(storyRef);
      const ts = serverTimestamp();
      const data = {
        userId,
        title: story.title || '未命名小说',
        background: story.background || '',
        outline: story.outline || '',
        genre: story.genre || '',
        updatedAt: ts,
      };
      
      if (!snap.exists()) {
        (data as any).createdAt = ts;
      }
      await setDoc(storyRef, data, { merge: true });
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, path);
    }
  },

  async deleteStory(storyId: string) {
    if (!auth.currentUser) return;
    const path = `stories/${storyId}`;
    try {
      await deleteDoc(doc(db, 'stories', storyId));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, path);
    }
  },

  async saveChapter(storyId: string, chapter: Chapter) {
    if (!auth.currentUser) return;
    const userId = auth.currentUser.uid;
    const path = `stories/${storyId}/chapters/${chapter.id}`;
    const ref = doc(db, `stories/${storyId}/chapters`, chapter.id);
    
    try {
      const snap = await getDoc(ref);
      const ts = serverTimestamp();
      
      const data = {
        userId,
        title: chapter.title || '',
        content: chapter.content || '',
        summary: chapter.summary || '',
        order: chapter.order || 0,
        tension: chapter.tension || 0,
        updatedAt: ts,
      };
      
      if (!snap.exists()) {
        (data as any).createdAt = ts;
      }

      await setDoc(ref, data, { merge: true });
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, path);
    }
  },

  async updateChapterOrder(storyId: string, chapterId: string, order: number) {
    if (!auth.currentUser) return;
    const path = `stories/${storyId}/chapters/${chapterId}`;
    const ref = doc(db, `stories/${storyId}/chapters`, chapterId);
    try {
      await setDoc(ref, { order, updatedAt: serverTimestamp() }, { merge: true });
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, path);
    }
  },

  async deleteChapter(storyId: string, chapterId: string) {
    if (!auth.currentUser) return;
    const path = `stories/${storyId}/chapters/${chapterId}`;
    try {
      await deleteDoc(doc(db, `stories/${storyId}/chapters`, chapterId));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, path);
    }
  },

  async saveCharacter(storyId: string, char: Character) {
    if (!auth.currentUser) return;
    const userId = auth.currentUser.uid;
    const path = `stories/${storyId}/characters/${char.id}`;
    const ref = doc(db, `stories/${storyId}/characters`, char.id);
    
    try {
      const snap = await getDoc(ref);
      const ts = serverTimestamp();
      
      const data = {
        userId,
        name: char.name || '',
        description: char.description || '',
        updatedAt: ts,
      };
      
      if (!snap.exists()) {
        (data as any).createdAt = ts;
      }

      await setDoc(ref, data, { merge: true });
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, path);
    }
  },

  async saveSetting(storyId: string, setting: Setting) {
    if (!auth.currentUser) return;
    const userId = auth.currentUser.uid;
    const path = `stories/${storyId}/settings/${setting.id}`;
    const ref = doc(db, `stories/${storyId}/settings`, setting.id);
    
    try {
      const snap = await getDoc(ref);
      const ts = serverTimestamp();
      
      const data = {
        userId,
        name: setting.name || '',
        category: setting.category || 'other',
        description: setting.description || '',
        updatedAt: ts,
      };
      
      if (!snap.exists()) {
        (data as any).createdAt = ts;
      }

      await setDoc(ref, data, { merge: true });
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, path);
    }
  },

  async saveWorldSetting(storyId: string, ws: WorldSetting) {
    if (!auth.currentUser) return;
    const userId = auth.currentUser.uid;
    const path = `stories/${storyId}/worldSettings/${ws.id}`;
    const ref = doc(db, `stories/${storyId}/worldSettings`, ws.id);
    
    try {
      const snap = await getDoc(ref);
      const ts = serverTimestamp();
      
      const data = {
        userId,
        key: ws.key || '',
        value: ws.value || '',
        updatedAt: ts,
      };
      
      if (!snap.exists()) {
        (data as any).createdAt = ts;
      }

      await setDoc(ref, data, { merge: true });
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, path);
    }
  },

  async saveForeshadowing(storyId: string, fs: any) {
    if (!auth.currentUser) return;
    const userId = auth.currentUser.uid;
    const path = `stories/${storyId}/foreshadowings/${fs.id}`;
    const ref = doc(db, `stories/${storyId}/foreshadowings`, fs.id);
    
    try {
      const snap = await getDoc(ref);
      const ts = serverTimestamp();
      
      const data = {
        userId,
        content: fs.content || '',
        status: fs.status || 'open',
        chapterId: fs.chapterId || '',
        resolvedChapterId: fs.resolvedChapterId || '',
        updatedAt: ts,
      };
      
      if (!snap.exists()) {
        (data as any).createdAt = ts;
      }

      await setDoc(ref, data, { merge: true });
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, path);
    }
  },

  async deleteForeshadowing(storyId: string, id: string) {
    if (!auth.currentUser) return;
    const path = `stories/${storyId}/foreshadowings/${id}`;
    try {
      await deleteDoc(doc(db, `stories/${storyId}/foreshadowings`, id));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, path);
    }
  },

  async saveScrap(storyId: string, scrap: any) {
    if (!auth.currentUser) return;
    const userId = auth.currentUser.uid;
    const path = `stories/${storyId}/scraps/${scrap.id}`;
    const ref = doc(db, `stories/${storyId}/scraps`, scrap.id);
    
    try {
      const ts = serverTimestamp();
      const data = {
        userId,
        content: scrap.content || '',
        createdAt: ts,
      };
      await setDoc(ref, data, { merge: true });
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, path);
    }
  },

  async deleteScrap(storyId: string, id: string) {
    if (!auth.currentUser) return;
    const path = `stories/${storyId}/scraps/${id}`;
    try {
      await deleteDoc(doc(db, `stories/${storyId}/scraps`, id));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, path);
    }
  },

  async saveSnapshot(storyId: string, chapterId: string, snapshot: any) {
    if (!auth.currentUser) return;
    const userId = auth.currentUser.uid;
    const path = `stories/${storyId}/chapters/${chapterId}/snapshots/${snapshot.id}`;
    const ref = doc(db, `stories/${storyId}/chapters/${chapterId}/snapshots`, snapshot.id);
    
    try {
      const ts = serverTimestamp();
      const data = {
        userId,
        chapterId,
        content: snapshot.content || '',
        summary: snapshot.summary || '',
        label: snapshot.label || 'Snapshot',
        createdAt: ts,
      };
      await setDoc(ref, data, { merge: true });
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, path);
    }
  },

  async fetchAllStories(): Promise<Story[]> {
    if (!auth.currentUser) return [];
    const userId = auth.currentUser.uid;
    const path = 'stories';
    
    try {
      const q = query(collection(db, 'stories'), where('userId', '==', userId));
      const storiesSnap = await getDocs(q);
      const stories: Story[] = [];
      
      for (const d of storiesSnap.docs) {
        const data = d.data();
        if (data.userId !== userId) continue;
        
        const storyId = d.id;
        
        const qChapters = query(collection(db, `stories/${storyId}/chapters`), where('userId', '==', userId));
        const chaptersSnap = await getDocs(qChapters);
        const chapters: Chapter[] = await Promise.all(chaptersSnap.docs.map(async cd => {
          const cData = cd.data();
          const chapterId = cd.id;
          
          let snapshots: any[] = [];
          try {
            const snSnap = await getDocs(query(collection(db, `stories/${storyId}/chapters/${chapterId}/snapshots`), where('userId', '==', userId)));
            snapshots = snSnap.docs.map(sn => {
                const sData = sn.data();
                return {
                    id: sn.id,
                    chapterId,
                    content: sData.content || '',
                    summary: sData.summary || '',
                    label: sData.label || 'Snapshot',
                    createdAt: sData.createdAt ? sData.createdAt.toMillis() : Date.now()
                };
            }).sort((a,b) => b.createdAt - a.createdAt);
          } catch(e) {}

          return {
            id: chapterId,
            title: cData.title || '',
            content: cData.content || '',
            summary: cData.summary || '',
            order: typeof cData.order === 'number' ? cData.order : 0,
            snapshots
          };
        }));
        chapters.sort((a,b) => (a.order || 0) - (b.order || 0));

        const qChars = query(collection(db, `stories/${storyId}/characters`), where('userId', '==', userId));
        const charsSnap = await getDocs(qChars);
        const characters: Character[] = charsSnap.docs.map(cd => {
          const cData = cd.data();
          return {
            id: cd.id,
            name: cData.name || '',
            description: cData.description || ''
          };
        });

        const qSettings = query(collection(db, `stories/${storyId}/settings`), where('userId', '==', userId));
        const settingsSnap = await getDocs(qSettings);
        const settings: Setting[] = settingsSnap.docs.map(sd => {
          const sData = sd.data();
          return {
            id: sd.id,
            name: sData.name || '',
            category: sData.category || 'other',
            description: sData.description || ''
          };
        });

        const qWorldSettings = query(collection(db, `stories/${storyId}/worldSettings`), where('userId', '==', userId));
        const worldSnap = await getDocs(qWorldSettings);
        const worldSettings: WorldSetting[] = worldSnap.docs.map(wd => {
          const wData = wd.data();
          return {
            id: wd.id,
            key: wData.key || '',
            value: wData.value || ''
          };
        });

        const qForeshadowings = query(collection(db, `stories/${storyId}/foreshadowings`), where('userId', '==', userId));
        const foreshadowingSnap = await getDocs(qForeshadowings);
        const foreshadowings = foreshadowingSnap.docs.map(fd => {
          const fData = fd.data();
          return {
            id: fd.id,
            content: fData.content || '',
            status: fData.status || 'open',
            chapterId: fData.chapterId || '',
            resolvedChapterId: fData.resolvedChapterId || '',
            createdAt: fData.createdAt ? fData.createdAt.toMillis() : Date.now()
          } as any;
        });

        let scraps: any[] = [];
        try {
          const qScraps = query(collection(db, `stories/${storyId}/scraps`), where('userId', '==', userId));
          const scrapsSnap = await getDocs(qScraps);
          scraps = scrapsSnap.docs.map(sd => {
            const sData = sd.data();
            return {
              id: sd.id,
              content: sData.content || '',
              createdAt: sData.createdAt ? sData.createdAt.toMillis() : Date.now()
            };
          }).sort((a,b) => b.createdAt - a.createdAt);
        } catch (e) {
          console.warn('Failed to fetch scraps', e);
        }

        stories.push({
          id: storyId,
          title: data.title || '',
          background: data.background || '',
          outline: data.outline || '',
          genre: data.genre || '',
          updatedAt: data.updatedAt ? data.updatedAt.toMillis() : Date.now(),
          chapters,
          characters,
          settings,
          worldSettings,
          foreshadowings,
          scraps
        });
      }
      
      return stories.sort((a,b) => b.updatedAt - a.updatedAt);
    } catch (e) {
      handleFirestoreError(e, OperationType.GET, path);
    }
  }
};
