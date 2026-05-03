import React, { useState, useEffect } from "react";
import { Sidebar } from "./components/Sidebar";
import { InspirationLab } from "./components/InspirationLab";
import { DirectorDesk } from "./components/DirectorDesk";
import { Archive } from "./components/Archive";
import { Library } from "./components/Library";
import { Autopilot } from "./components/Autopilot";
import { Header } from "./components/Header";
import { useStoryStore } from "./store/useStoryStore";
import {
  auth,
  loginWithGoogle,
  logoutUser,
  registerWithEmail,
  loginWithEmail,
} from "./lib/firebase";
import { onAuthStateChanged, User } from "firebase/auth";
import { dbService } from "./services/dbService";

import { VisualWorkspace } from "./components/VisualWorkspace";

export type ViewType =
  | "library"
  | "inspiration"
  | "desk"
  | "archive"
  | "visualizer"
  | "autopilot";

export default function App() {
  const [currentView, setCurrentView] = useState<ViewType>("library");
  const [user, setUser] = useState<User | null>(null);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const { activeStoryId, stories, setStories } = useStoryStore();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);
  const [authError, setAuthError] = useState("");

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    try {
      if (isRegistering) {
        await registerWithEmail(email, password);
      } else {
        await loginWithEmail(email, password);
      }
    } catch (err: any) {
      if (err.code === "auth/email-already-in-use") {
        setAuthError(
          "邮箱已被注册，请直接登录 (Email already in use, please sign in)",
        );
        setIsRegistering(false);
      } else {
        setAuthError(err.message || "Authentication failed");
      }
    }
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        try {
          const userStories = await dbService.fetchAllStories();
          setStories(userStories);
        } catch (e) {
          console.error("Failed to fetch stories", e);
        }
      } else {
        setStories([]);
      }
      setLoadingInitial(false);
    });
    return unsub;
  }, [setStories]);

  useEffect(() => {
    // If we land/reload and there's an active story but we are on library view,
    // we could switch back, or just stay on library. Staying on library is fine.
    if (!activeStoryId && stories.length > 0 && currentView !== "library") {
      setCurrentView("library");
    }
  }, [activeStoryId, stories.length, currentView]);

  if (loadingInitial) {
    return (
      <div className="h-screen w-screen flex items-center justify-center text-white">
        Loading...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center p-8 text-[var(--color-glass-text)] bg-[var(--color-glass-bg)] relative overflow-hidden">
        <div className="mesh-bg"></div>
        <div className="max-w-md w-full glass-panel p-10 flex flex-col items-center z-10 text-center">
          <h1 className="text-3xl font-bold tracking-wider mb-2">NovelOS</h1>
          <p className="opacity-60 text-sm mb-6">
            Sign in to sync your stories across devices.
          </p>

          <form
            onSubmit={handleEmailAuth}
            className="w-full flex flex-col gap-4 mb-6"
          >
            {authError && (
              <div className="text-red-400 text-sm bg-[rgba(255,0,0,0.1)] p-2 rounded">
                {authError}
              </div>
            )}
            <input
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full p-3 bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.1)] rounded-xl outline-none text-white focus:border-[var(--color-glass-accent)] transition-all"
              required
            />
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full p-3 bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.1)] rounded-xl outline-none text-white focus:border-[var(--color-glass-accent)] transition-all"
              required
              minLength={6}
            />
            <button
              type="submit"
              className="w-full py-3 bg-[var(--color-glass-accent)] rounded-xl font-medium tracking-wide shadow-lg hover:brightness-110 transition-all flex items-center justify-center gap-2"
            >
              {isRegistering ? "Sign up" : "Sign in"}
            </button>
            <div className="text-sm opacity-60 mt-2">
              {isRegistering
                ? "Already have an account? "
                : "Don't have an account? "}
              <button
                type="button"
                onClick={() => setIsRegistering(!isRegistering)}
                className="text-[var(--color-glass-accent)] hover:underline"
              >
                {isRegistering ? "Sign in" : "Sign up"}
              </button>
            </div>
          </form>

          <div className="w-full flex items-center gap-4 mb-6 opacity-40">
            <div className="h-px bg-white flex-1"></div>
            <span className="text-xs">OR</span>
            <div className="h-px bg-white flex-1"></div>
          </div>

          <button
            onClick={async () => {
              try {
                await loginWithGoogle();
              } catch (err: any) {
                if (err?.code !== 'auth/popup-closed-by-user' && err?.code !== 'auth/cancelled-popup-request') {
                  setAuthError(err.message || "Google login failed");
                }
              }
            }}
            className="w-full py-3 bg-white text-black rounded-xl font-medium tracking-wide shadow-lg hover:brightness-90 transition-all flex items-center justify-center gap-2"
          >
            Sign in with Google
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen flex flex-col text-[var(--color-glass-text)] bg-[var(--color-glass-bg)] relative overflow-hidden">
      <div className="mesh-bg"></div>

      {/* Global Header */}
      <Header
        user={user}
        onLogout={logoutUser}
        onGoToLibrary={() => setCurrentView("library")}
        onGoToWorkspace={() => setCurrentView("inspiration")}
        currentView={currentView}
      />

      {/* Main Workspace */}
      <div className="flex flex-1 overflow-hidden p-4 lg:p-6 gap-4 lg:gap-6">
        {currentView !== "library" && (
          <Sidebar currentView={currentView} setCurrentView={setCurrentView} />
        )}

        <main className="flex-1 overflow-hidden relative glass-panel flex flex-col rounded-2xl border border-[rgba(255,255,255,0.05)]">
          {currentView === "library" && (
            <Library onSelectStory={() => setCurrentView("inspiration")} />
          )}
          {currentView === "inspiration" && (
            <InspirationLab onGoToDesk={() => setCurrentView("desk")} />
          )}
          {currentView === "desk" && <DirectorDesk />}
          {currentView === "archive" && <Archive />}
          {currentView === "visualizer" && <VisualWorkspace />}
          {currentView === "autopilot" && <Autopilot />}
        </main>
      </div>
    </div>
  );
}
