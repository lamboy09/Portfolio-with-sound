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
      words: "Three projects, so far. Each one starts with a spark.",
      more: "A photo collage, a to-do list and a hand-gesture game. Different ideas, same curiosity. Open any light to step inside."
    },
    websites: {
      label: "Websites and Apps",
      title: "Websites and Apps",
      words: "Things you can click, play, and actually use.",
      more: "I build websites, web apps and little browser games — from the first idea to something people can use. All three projects here live on the web."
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
      id: "work-todo",
      label: "To-Do List",
      title: "To-Do List",
      eyebrow: "Web app",
      tagline: "A simple to-do website that turns a busy day into a clear list.",
      description: "A simple to-do list website built for everyday use. More about how it works — and what's inside — coming soon.",
      note: "Full case study coming soon",
      status: "Built",
      art: "todo",
      images: [],
      link: "",
      tags: ["Website", "Productivity"],
      pos: { desktop: [-0.80, 3.85, -0.20], mobile: [-1.42, 4.35, -0.10] }
    },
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
      title: "Hand Games",
      eyebrow: "Browser game",
      tagline: "Hand cricket, rock-paper-scissors and chopsticks — played with hand gestures.",
      description: "A game that turns local street classics into screen versions played with hand gestures — hand cricket, rock-paper-scissors and chopsticks. More details coming soon.",
      note: "Full case study coming soon",
      status: "Built",
      art: "hands",
      images: [],
      link: "",
      tags: ["Game", "Hand gestures"],
      pos: { desktop: [4.05, 3.35, -0.10], mobile: [1.95, 3.15, -0.05] }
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
