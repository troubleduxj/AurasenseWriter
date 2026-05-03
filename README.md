# 星光著手 (Starlight Director)

**Starlight Director** is an AI-powered novel creation application tailored for writers and aspiring authors. Acting as your personal "set director," it provides an immersive, feature-rich interface to brainstorm, outline, draft, and track your creative writing process.

## ✨ Core Features

### 🎬 The Director Desk (Editor)
- **Beat Sheet & Content Modes**: Plan the progression of your chapter using a high-level Beat Sheet, then switch to Content mode to dive into actual drafting.
- **Story Context Management**: Easily track Characters, Settings, World-building items, foreshadowing elements, and ideas within a dedicated side-panel.

### 🤖 AI-Powered Writing Assistant
- **Context-Aware Assistance**: Let the AI generate what happens next based on your current chapter and writing context.
- **Brainstorming Engine**: Hit a creative block? Ask the AI to brainstorm plot twists, scene descriptions, or character motivations.
- **Consistency Checks**: Run a consistency scan over your story assets and drafts to avoid plot holes or timeline paradoxes.

### 🌌 Immersive "Zen" Experience 
- **Focus Mode**: Hide all distractions with a clean, single-column editor overlay.
- **Ambient Themes**: Switch the visual atmosphere with our unique aesthetic skins: 
  - 🌙 Modern Dark (Default)
  - 🤖 Cyberpunk
  - 🌸 Xianxia (Ancient Fantasy)
- **Procedural White Noise**: Built-in, high-quality audio generator (Rain drops, Cafe ambiance, Mechanical keyboard tapping) to keep you perfectly in the zone.

### 📊 Gamification & Work Flow
- **Daily Goals**: Track your daily generated/written words against personal goals.
- **Version Snapshots**: Save and traverse through previous snapshots of your chapter to confidently make large edits.
- **Idea Scraps**: Keep cut content and snippets safe in a "Scraps" board for later inspiration.

## 🛠️ Technology Stack

- **Frontend**: React 18, Vite, Typecript
- **Styling**: Tailwind CSS, CSS Variables for theming
- **State Management**: Zustand
- **Icons**: Lucide React
- **AI Capabilities**: Google Gemini API (`@google/genai`)
- **Backend & Auth**: Firebase Firestore + Firebase Authentication

## 🚀 Getting Started

1. Set up your environment variables:
   Copy `.env.example` to `.env` and fill in the required variables (specifically your Gemini API key if testing without a provided backend endpoint!).
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```

## 📐 Architecture & Design

Starlight Director prioritizes atmospheric UI and responsive, interactive storytelling components. The design adopts frosted glass paneling overlaying customizable mesh gradients that adapt dynamically to different genres of storytelling (Cyberpunk, Xianxia, etc.). 
All AI interactions run continuously through context windows defined by the user's active chapter, beat sheet, and world configurations. Data is synchronized in real-time leveraging robust Firestore setups, ensuring maximum data integrity even on rapid chapter changes.
