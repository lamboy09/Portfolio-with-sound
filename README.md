# Sri Mokshith Sai — portfolio base

A personal, constellation-shaped portfolio built around a short voice-led intro, a particle portrait and an interactive 3D map of your work.

Built from scratch as a static site — **no AI assistant, no chat, no backend, no analytics**. It deploys as-is on Vercel.

## What's in the base

- **Gate** — galaxy particle scene with “Step inside, sound on” and “Skip intro”.
- **Intro film (~28s)** — your recorded voice + captions + low-fi ambient music. The particles morph from a galaxy into your portrait, into three project sparks, then a to-do list, a photo collage and a hand-games hand.
- **Constellation** — Sri Mokshith Sai, Work, Kaushalya Darshini, Hand Games, To-Do List, Image Steganography, Subscription Manager, Air Canvas, Websites and Apps and You (the blue star).
- **Project panels** — click any light or label: the camera flies to that star and opens its panel (bottom sheet on phones).
- **Explore** — a simplified index of every light.
- **Polish** — progress dots, Replay intro, sound toggle, drag to turn the map, wheel zoom, keyboard/Escape, reduced-motion support and a no-WebGL fallback.
- **Removed on purpose** — every Kerago/Ridin node, testimonials, services, AI Automation, Design Systems, Design Rewired, the AI chat/mic/guide/booking, human verification, tracking and conversations.

## Run it locally

Any static server works. From this folder:

```powershell
python -m http.server 4180 --bind 127.0.0.1
```

Then open `http://127.0.0.1:4180/`.

Useful URLs while editing:

- `/?intro` — always shows the gate (even if you've already watched the intro).
- `/?main` — jumps straight to the constellation without the gate/intro.

Your browser remembers “intro seen” and which projects you've opened in `localStorage` (`sri:intro-seen`, `sri:explored-v1`). Clear those keys in DevTools → Application → Local Storage to test as a first-time visitor again.

## Deploy to Vercel

This is a plain static site — no build command and no framework.

**Option A — Vercel dashboard:** push this folder to a Git repo, import it in Vercel, leave Framework Preset as “Other”, Build Command empty, Output Directory `.` (or root).

**Option B — CLI:**

```powershell
npx vercel
# then for production:
npx vercel --prod
```

`vercel.json` only enables clean URLs.

## Customise it

### 1. Text, projects and links — `content.js`

Open `content.js` in the root. Everything visible is there:

- `owner` — name, wordmark (top-left), role, discipline, email, bio. The email powers the contact dialog, which offers Gmail compose and copy-address instead of an OS `mailto:` app picker.
- `gate` — kicker, headline, lede, button label and skip text.
- `intro` — audio paths, volumes, captions and their start/end times.
- `hubs` — the Work and Websites and Apps panels.
- `you` — the blue You star panel.
- `projects` — the project lights. Each has:
  - `id` — keep this the same when editing.
  - `label`, `title`, `eyebrow` (e.g. Web app / Website / Browser game)
  - `tagline` — the big line in the panel.
  - `description` — the paragraph under the illustration.
  - `status` — currently “Built”.
  - `note` — the small line above the button (currently “Full case study coming soon”).
  - `tags` — chips in the panel.
  - `art` — fallback line-art: `todo`, `collage`, `hands`, `stego`, `subs` or `air`.
  - `images` — real screenshots/photos; the line-art is replaced automatically when this is non-empty:
    ```js
    images: [
      { src: "assets/img/projects/todo-cover.jpg", alt: "To-Do List home screen" },
      { src: "assets/img/projects/todo-02.jpg", alt: "Tasks and filters" }
    ],
    ```
    A plain list of paths also works; the project label is used as alt text. The first image becomes the large cover.
  - `link` — paste the live project URL and an “Open project ↗” button appears automatically.
  - `pos` — where the light sits in the constellation (desktop and mobile x, y, z). Keep values small: the desktop map spans roughly x −7.5 to 5, y −2.6 to 4.5.
- `positions` — placement of the fixed lights (Sri, Work, Websites and Apps, You).

All six projects are live and include real screenshots in `assets/img/projects/`, descriptions, tags and links. Each project panel has an “Open project ↗” button, and the Explore overlay includes the same direct link.

### 2. Replace the intro voice — `assets/audio/voice.wav`

Replace `voice.wav` with your final recording (same filename is easiest). If the new recording is a different length or wording, update:

- `intro.captions` — each `{ start, end, text }` in seconds.
- `intro.totalTime` — total length + a small pause (currently `28.35` for the 27.64s recording).

The timeline uses the audio's real `currentTime` once it starts playing, so captions stay locked to your voice.

If you want to change scene timings (when the sparks/to-do/collage/hand scenes start, when the map appears, when You appears), edit `SCENE_CUES`, `REVEAL_AT` and `YOU_AT` near the top of `assets/js/app.js`.

### 3. Music — `assets/audio/lofi-ambient.mp3`

The ambient bed is a procedurally generated low-fi loop made for this project (warm pads, soft electric-piano notes, sub bass, vinyl crackle). It plays under the intro and continues quietly behind the map. Swap the file if you want your own track. Adjust levels in `content.js`:

```js
voiceVolume: 1.0,
musicVolumeIntro: 0.62,
musicVolumeMain: 0.42,
```

Set `musicVolumeIntro` and `musicVolumeMain` to `0` for voice only.

### 4. Replace the portrait — `assets/img/portrait.png`

The particle portrait is generated live from `assets/img/portrait.png` (a transparent cut-out works best). Replace it with another cut-out portrait of the same rough proportions and the particles will rebuild automatically. `assets/img/portrait-poster.jpg` is the fallback image used when WebGL is unavailable and in `og.jpg`. No server or preprocessing is needed.

If you edit the CSS/HTML fallback, note that the cut-out was composed from your `with suit.jpeg` as the base with facial detail from `face closeup.jpg` and background removed.

### 5. Colours and fonts — `assets/css/styles.css`

At the top of the stylesheet:

```css
:root {
  --bg: #000000;
  --ink: #f4f4f5;
  --muted: #a3a6ab;
  --accent: #6b8cff;   /* periwinkle blue used for You, buttons and highlights */
  --font-display: "Funnel Display", ...;
  --font-body: "Funnel Sans", ...;
}
```

The fonts are bundled locally in `assets/fonts/` (Funnel Display + Funnel Sans, SIL Open Font License). To use different fonts, drop the files in that folder and update the two `@font-face` blocks and font variables.

## Files

```
index.html               page shell + overlays
content.js               all editable copy, projects, links, captions
vercel.json              clean URLs for Vercel
README.md
assets/
  css/styles.css         tokens, layout, panels, Explore, responsive rules
  js/app.js              UI state, intro timeline, audio, Explore, panels
  js/scene.js            Three.js stage, particles, constellation, camera
  js/scenes.js           procedural particle scenes + fallback project art
  vendor/three.module.min.js
  fonts/                 Funnel Display + Funnel Sans (latin subset)
  audio/voice.wav        your recording
  audio/lofi-ambient.mp3 generated ambient loop
  img/portrait.png       cut-out used for the particle portrait
  img/portrait-poster.jpg
  img/projects/           screenshots for Kaushalya Darshini, Hand Games, To-Do List, Image Steganography, Subscription Manager and Air Canvas
  img/og.jpg             social share image
  img/favicon.svg
```

## When you send the project details

Send for each project: final title, short description, your role, year/status, 2–4 result points, 1 cover + 2–4 images, live/repo links and any order change. They drop straight into `content.js`'s `projects` entries (images into `assets/img/projects/`, links into `link`). No redesign needed.

## Credits

- Portrait: compiled from the photos you supplied.
- Voice: the recording you supplied (`Voice full Ai.wav`).
- Ambient music: generated locally for this project.
- Funnel Display & Funnel Sans: SIL Open Font License.
- Three.js r160: MIT License.
