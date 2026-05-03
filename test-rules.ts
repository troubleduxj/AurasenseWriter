import * as fs from 'fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, serverTimestamp, deleteDoc } from 'firebase/firestore';

const PROJECT_ID = "test-project-" + Date.now();

async function runTests() {
  const testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules: fs.readFileSync('firestore.rules', 'utf8'),
    },
  });

  const db = testEnv.authenticatedContext('YtCm4AIhGfPsgk2mAV0TkpGsMvq2', {
    email: 'xj.du@hanatech.com.cn',
    email_verified: false,
  }).firestore();

  const storyId = 'd4b8c556-0632-440d-9430-6e81dc410300';
  const storyRef = doc(db, 'stories', storyId);

  // Test Create
  try {
    console.log("Testing CREATE...");
    await assertSucceeds(setDoc(storyRef, {
      userId: 'YtCm4AIhGfPsgk2mAV0TkpGsMvq2',
      title: '未命名小说',
      background: '',
      outline: '',
      genre: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }, { merge: true }));
    console.log("CREATE succeeded!");

    console.log("Testing UPDATE...");
    await assertSucceeds(setDoc(storyRef, {
      userId: 'YtCm4AIhGfPsgk2mAV0TkpGsMvq2',
      title: '未命名小说',
      background: 'new bg',
      outline: 'new outline',
      genre: 'new genre',
      updatedAt: serverTimestamp(),
    }, { merge: true }));
    console.log("UPDATE succeeded!");
  } catch(e) {
    console.error("Test failed:", e);
  }

  await testEnv.cleanup();
}

runTests();
