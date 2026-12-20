/*
 * Sri Mokshith Sai — portfolio content
 * ------------------------------------
 * Edit this file to change the name, copy, contact details, projects and links.
 * Colours, fonts and layout live in assets/css/styles.css.
 */
window.PORTFOLIO = {
  owner: {
    name: "Sri Mokshith Sai",
    first: "Sri",
    wordmark: "sri",
    role: "Student",
    discipline: "Web developer",
    email: "srimokshithsai2011@gmail.com",
    bio: "I'm Sri Mokshith Sai, a web developer who likes turning everyday ideas into things you can click, play and use.",
    intro: "Every light in here is a project I've built. Open one and take a look around."
  },

  gate: {
    kicker: "Sri Mokshith Sai, student",
    title: "Step into my world.",
    lede: "A short story in my voice. Then open any light to see what I've built.",
    enter: "Step inside, sound on",
    skip: "Skip intro",
    skipNote: "straight to the map"
  },

  intro: {
    voice: "assets/audio/voice.wav",
    music: "assets/audio/lofi-ambient.mp3",
    voiceVolume: 1.0,
    musicVolumeIntro: 0.62,
    musicVolumeMain: 0.42,
    font: "assets/fonts/funnel-display-latin.woff2",
    totalTime: 28.35,
    captions: [
      { start: 0.00, end: 1.95, text: "I'm Sri Mokshith Sai," },
      { start: 2.28, end: 5.15, text: "a web developer who likes turning everyday ideas" },
      { start: 5.22, end: 7.92, text: "into things you can click, play, and use." },
      { start: 8.42, end: 11.30, text: "Every light here represents a project I've built." },
      { start: 11.30, end: 13.06, text: "From a simple to-do list…" },
      { start: 13.20, end: 15.02, text: "…and an event photo collage…" },
      { start: 15.08, end: 17.50, text: "…to screen versions of classic hand games" },
      { start: 17.72, end: 19.44, text: "like hand cricket and chopsticks." },
      { start: 19.72, end: 22.92, text: "Take a look around, and click any light to see what's inside." },
      { start: 23.35, end: 26.62, text: "If you like what you see, or want to build something together," },
      { start: 26.72, end: 27.78, text: "let's talk." }
    ]
  },

  hubs: {
    work: {
      label: "Work",
      title: "Work",
      words: "Six projects, so far. Each one starts with a spark.",
      more: "A photo collage, a hand-gesture arcade, a to-do list, an image steganography tool, a subscription manager and an air-drawing canvas. Different ideas, same curiosity. Open any light to step inside."
    },
    websites: {
      label: "Websites and Apps",
      title: "Websites and Apps",
      words: "Things you can click, play, and actually use.",
      more: "I build websites, web apps and little browser games — from the first idea to something people can use. All six projects here live on the web."
    }
  },

  you: {
    label: "You",
    title: "You",
    words: "A new spark.",
    more: "Maybe the next light is yours. If you have an idea, a project, or just want to say hello — let's talk.",
    cta: "Let's talk"
  },

  /*
   * Projects — replace the copy, images and links whenever you're ready.
   * `pos` is where the light sits in the constellation (desktop and mobile).
   * `art` is the fallback line-art shown until you add `images`.
   */
  projects: [
    {
      id: "work-collage",
      label: "Kaushalya Darshini",
      title: "Kaushalya Darshini Photo Collage",
      eyebrow: "Website",
      tagline: "An interactive photo collage for Kaushalya Darshini — every class, every subject, every memory at Matrusri DAV Public School, in one place.",
      description:
        "A photo collage and gallery website for the Kaushalya Darshini event at Matrusri DAV Public School. The home screen opens on a featured carousel, while the gallery is split into Class 3 to Class 10 and IT with subject-wise collections inside — Math, Science, Social, English, Hindi, Telugu, Sanskrit and Art. Every photo opens in a full-screen viewer with zoom and next/previous controls, and visitors can switch between Heritage Light, Obsidian Dark and Classic themes.",
      note: "Live site · photography credits: Yuvraj Singh",
      status: "Live",
      art: "collage",
      images: [
        { src: "assets/img/projects/kaushalya/cover.jpg", alt: "Kaushalya Darshini home page in the Heritage Light theme, with the school crest, title and featured carousel" },
        { src: "assets/img/projects/kaushalya/classes.jpg", alt: "Classes section showing the class tabs and the Class 10 photo gallery" },
        { src: "assets/img/projects/kaushalya/viewer.jpg", alt: "Full-screen photo viewer open on a Class 3 chalkboard artwork welcoming visitors to Kaushalya Darshini" },
        { src: "assets/img/projects/kaushalya/obsidian.jpg", alt: "Kaushalya Darshini home page in the Obsidian Dark theme with gold accents" },
        { src: "assets/img/projects/kaushalya/classic.jpg", alt: "Kaushalya Darshini home page in the Classic theme with luminous gradient type" }
      ],
      link: "https://kaushalyadarshini.vercel.app/",
      tags: ["Website", "Photo gallery", "Three themes"],
      pos: { desktop: [1.55, 4.25, -0.15], mobile: [0.35, 4.85, -0.12] }
    },
    {
      id: "work-hand-games",
      label: "Hand Games",
      title: "Hand Cricket & Hand Games",
      eyebrow: "Browser game",
      tagline: "Hand cricket, rock-paper-scissors and hand chopsticks — played with real hand gestures through your camera.",
      description:
        "A browser arcade that turns three street classics into screen games you control with your hand. Call the toss and play a full match of hand cricket against an adaptive AI, settle a first-to-five duel in rock-paper-scissors, or outlast the AI in hand chopsticks. Camera gestures are optional — you can also play with the keyboard or by tapping, on desktop or phone.",
      note: "Live · camera gestures optional · no install needed",
      status: "Live",
      art: "hands",
      images: [
        { src: "assets/img/projects/hand-games/cover.jpg", alt: "Hand Games landing page with cards for Hand Cricket, Rock Paper Scissors and Hand Chopsticks" },
        { src: "assets/img/projects/hand-games/cricket.jpg", alt: "Hand Cricket start screen with the finger gesture rulebook" },
        { src: "assets/img/projects/hand-games/rps.jpg", alt: "Rock Paper Scissors game screen with move buttons and a camera mode option" }
      ],
      link: "https://handwithcricket.vercel.app/frontend/landing.html",
      tags: ["Browser game", "Hand gestures", "Camera play"],
      pos: { desktop: [4.05, 3.35, -0.10], mobile: [1.95, 3.15, -0.05] }
    },
    {
      id: "work-todo",
      label: "To-Do List",
      title: "To-Do List",
      eyebrow: "Web app",
      tagline: "A simple to-do list website that turns a busy day into a clear plan.",
      description:
        "A minimalist, no-login to-do app that keeps everything in your browser. Add, edit, complete and drag tasks into order, filter by all, ongoing, completed or removed, and restore anything you delete from the recycle bin. Your list saves locally with localStorage, and you can export or import it as a JSON file whenever you want.",
      note: "Live · no account needed · saves in your browser",
      status: "Live",
      art: "todo",
      images: [
        { src: "assets/img/projects/todo/cover.jpg", alt: "To-Do List app with an empty task list, usage tips and a pink sidebar" }
      ],
      link: "https://to-dolist1.vercel.app/",
      tags: ["Website", "Productivity", "Local-first"],
      pos: { desktop: [-0.80, 3.85, -0.20], mobile: [-1.42, 4.35, -0.10] }
    },
    {
      id: "work-steganography",
      label: "Image Steganography",
      title: "Image Steganography",
      eyebrow: "Web tool",
      tagline: "Hide a secret message or file inside a PNG — optionally encrypted, entirely in your browser.",
      description:
        "A client-side steganography tool that embeds text or files into the pixels of PNG images. Choose a 1–3 bit LSB density, optionally encrypt the payload with AES-256 and a password, and split large payloads across multiple cover images. Nothing is uploaded — encoding and decoding both run entirely in your browser.",
      note: "Live · private by design · nothing leaves your device",
      status: "Live",
      art: "stego",
      images: [
        { src: "assets/img/projects/steganography/cover.jpg", alt: "Image Steganography encoder with a PNG drop zone, payload field, LSB density slider and AES-256 option" }
      ],
      link: "https://imagetexthider.vercel.app/",
      tags: ["Web tool", "Privacy", "AES-256"],
      pos: { desktop: [3.15, 1.05, -0.05], mobile: [1.65, 1.30, -0.05] }
    },
    {
      id: "work-subscription-manager",
      label: "Subscription Manager",
      title: "Subscription Manager",
      eyebrow: "Web app",
      tagline: "Every subscription, renewal and cost in one clear dashboard — with reminders before you're charged.",
      description:
        "A subscription tracker built with Next.js, React and SQLite. Add, edit and delete subscriptions, see upcoming renewals on a calendar, filter by tags, and compare weekly, monthly and yearly totals in your chosen currency. Detailed summaries break spending down by payment account, while cost-trend and composition charts show where the money goes. Optional NTFY or Gotify alerts warn you before a payment is due, and the whole app can run locally with Docker so your data stays in your own database.",
      note: "Live app · Docker-ready · NTFY and Gotify alerts",
      status: "Live",
      art: "subs",
      images: [
        { src: "assets/img/projects/subscription-manager/cover.jpg", alt: "Subscription Manager dashboard with a December 2026 calendar showing subscription icons on their due dates" },
        { src: "assets/img/projects/subscription-manager/list-summary.jpg", alt: "Subscription list with Netflix, Google One and Notion Plus, plus weekly, monthly and yearly cost summaries" },
        { src: "assets/img/projects/subscription-manager/cost-trend.jpg", alt: "Detailed per-account summaries and a monthly total cost trend chart" }
      ],
      link: "https://trial-end.vercel.app/",
      tags: ["Web app", "Subscription tracker", "Next.js + SQLite"],
      pos: { desktop: [-2.60, 4.45, -0.10], mobile: [-1.80, 5.35, -0.05] }
    },
    {
      id: "work-air-canvas",
      label: "Air Canvas",
      title: "Air Canvas",
      eyebrow: "Web app",
      tagline: "Turn your webcam into a touchless drawing tablet — sketch neon strokes in the air with your hand.",
      description:
        "A browser drawing canvas powered by MediaPipe Hands that tracks one hand in real time through your webcam. Point with your index finger to draw smooth neon strokes, pinch to erase, hold an open palm to clear, and hover with two fingers to pick a colour. Five brush colours, pinch-to-resize, undo and redo, PNG export and a camera/whiteboard toggle all sit around the canvas, plus a built-in alphabet scanner that guesses a letter from the shape of your drawing. No webcam? Draw directly with a mouse or touch and use keyboard shortcuts for everything.",
      note: "Live · camera optional · mouse and touch fallback",
      status: "Live",
      art: "air",
      images: [
        { src: "assets/img/projects/air-canvas/cover.jpg", alt: "Air Canvas dark dashboard in whiteboard mode with neon purple, cyan, green, white and red doodles drawn on the canvas" },
        { src: "assets/img/projects/air-canvas/alphabet-scan.jpg", alt: "Air Canvas alphabet scanner showing a neon cyan letter A with the recognized letter card and confidence reading 80.7 percent" },
        { src: "assets/img/projects/air-canvas/gesture-guide.jpg", alt: "How to use Air Canvas help dialog listing quick-start steps, hand gestures and keyboard shortcuts" }
      ],
      link: "https://air-canvas-weld.vercel.app/web/",
      tags: ["Web app", "Air drawing", "MediaPipe Hands"],
      pos: { desktop: [-4.95, 4.62, -0.10], mobile: [1.15, 4.10, -0.05] }
    }
  ],

  /* Constellation layout for the fixed nodes (projects carry their own pos). */
  positions: {
    sri:      { desktop: [-0.25, -0.10, 0.00], mobile: [0.00, 0.15, 0.00] },
    work:     { desktop: [1.15, 2.15, -0.10],  mobile: [0.92, 2.25, -0.10] },
    websites: { desktop: [-4.55, 1.90, -0.15], mobile: [-1.42, 1.72, -0.10] },
    you:      { desktop: [-6.55, -2.60, 0.55], mobile: [-1.55, -2.95, 0.45] }
  }
};
