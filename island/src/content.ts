/** Every fact shown on the site. Cards and the resume page are both made from this file. */

export interface Link { label: string; href: string }
export interface Entry {
  id: string; org: string; role: string; dates: string; place?: string;
  /** Shown on the card, above the highlights. */
  intro?: string;
  highlights: string[]; links?: Link[]; now?: boolean; next?: boolean;
}

export const person = {
  name: 'Yu Xiang Luo',
  tagline: 'Vibe Coder, Linux Ricer',
  intro: 'I study Computer Science at National Taiwan University. I love building cool stuff, like this wonderful island. Enjoy it!',
  email: 'linus13514@gmail.com',
  links: [
    { label: 'GitHub', href: 'https://github.com/YuXiangLo' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/yu-xiang-luo-116793269/' },
  ] as Link[],
  funFacts: [
    'My room is usually a mess, but I consider myself a neat freak.',
    'I wish to live a life of high efficiency, yet I am lazy.',
  ],
};

export const education: Entry[] = [
  {
    id: 'cmlab', org: 'National Taiwan University', role: 'M.S. in Computer Science', dates: 'Sep 2025 – Present', place: 'Taipei, Taiwan',
    intro: 'Communication & Multimedia Lab (CMLAB), Group AIMM.',
    highlights: ['Specializing in computer vision and efficient multimodal LLM inference.', 'GPA 4.23 / 4.3'],
  },
  {
    id: 'campus', org: 'National Taiwan University', role: 'B.S. in Computer Science', dates: 'Sep 2021 – Jun 2025', place: 'Taipei, Taiwan',
    intro: 'Where it all started: data structures, algorithms, operating systems, machine learning, and a game design course that got out of hand.',
    highlights: ['GPA 3.72 / 4.3'],
  },
];

export const jobs: Entry[] = [
  {
    id: 'nvidia', org: 'NVIDIA', role: 'Incoming System Software Engineer', dates: 'Next mission', next: true,
    intro: 'My next adventure!!! More details to come.',
    highlights: [],
  },
  {
    id: 'uccapital', org: 'UC Capital', role: 'Software Engineer', dates: 'Oct 2026 – Present', now: true,
    highlights: [
      'Added ridge, quantile regression, PCA and ICIR operators to a factor analysis system.',
      'Improved its backtest reports with new statistics and configurable parameters.',
      'Rebuilt a log collector and searchable reader, raising peak I/O from 10 to 200 MB/s.',
      'Currently building a tool to improve diagnostics during trading hours.',
    ],
  },
  {
    id: 'synology', org: 'Synology Inc.', role: 'Product Developer Intern', dates: 'Jul 2026 – Aug 2026', place: 'New Taipei, Taiwan',
    highlights: [
      'Replaced a caption-then-embed image search pipeline with an 8-bit SigLIP 2 dual encoder on MLX.',
      'Cut per-image index latency from 583 ms to 21 ms, and peak memory from 4.6 GB to 0.9 GB, on Apple Silicon.',
      'Raised image retrieval Recall@5 from 48% to 72% on the XM3600 English benchmark.',
    ],
  },
  {
    id: 'yuanta', org: 'Yuanta Securities', role: 'Quantitative Trading Research Intern', dates: 'Sep 2025 – Jan 2026', place: 'Taipei, Taiwan',
    highlights: [
      'Modeled the IX0208 index to forecast 00940 ETF constituent changes with 80–90% reconstruction accuracy.',
      'Optimized a competitive bid loan model by stratifying market data and tailoring a strategy to each tier.',
      'Built a robotic process automation app with a visual workflow builder, so traders can collect data themselves.',
    ],
  },
  {
    id: 'ailabs', org: 'Taiwan AI Labs', role: 'Machine Learning Engineer Intern', dates: 'Apr 2024 – Mar 2025', place: 'Taipei, Taiwan',
    highlights: [
      'Trained VoiceCraft, a transformer-based text-to-speech model for voice synthesis and editing.',
      'Combined a custom phonemizer, VoiceCraft and a GAN-based vocoder to improve voice quality.',
      'Developed a transformer-based lyrics-to-melody model, with countdown embeddings that match notes to words.',
    ],
  },
  {
    id: 'sinica', org: 'Academia Sinica', role: 'Research Assistant, Institute of Information Science', dates: 'Jul 2023 – Apr 2024', place: 'Taipei, Taiwan',
    highlights: [
      'Co-authored a paper on extracting service demands with large language models, presented at SCC 2024.',
      'Raised input/output extraction accuracy from 56%/48% to 97%/98%, surpassing previous methods.',
    ],
  },
];

export const papers: Entry[] = [
  {
    id: 'toxictone', org: 'ToxicTone', role: 'First author, Interspeech 2025', dates: '2025',
    intro: 'Sometimes the words are fine and the tone is not.',
    highlights: [
      'Created the first large-scale Mandarin toxic speech dataset with prosodic labels.',
      'Multimodal models outperformed text-only baselines, showing why toxicity detection needs to listen, not just read.',
    ],
    links: [{ label: 'Read on arXiv', href: 'https://arxiv.org/abs/2505.15773' }],
  },
  {
    id: 'scc', org: 'Extracting Tuple-Based Service Demands with Large Language Models for Automated Service Composition',
    role: 'Co-author, SCC 2024', dates: '2024',
    highlights: ['Uses large language models to turn everyday service requests into structured inputs and outputs, replacing costly hand-written rules.'],
    links: [{ label: 'Read on Springer', href: 'https://link.springer.com/chapter/10.1007/978-3-031-77000-5_1' }],
  },
];

export const projects: Entry[] = [
  {
    id: 'arcade', org: 'Bubblo', role: 'Team lead, Unity and C#', dates: '2025',
    intro: 'A 2D platformer with original artwork. Yes, you can play it right here.',
    highlights: [
      'Led a team of four engineers and one artist.',
      'Designed a modular, low-coupling architecture and kept the team to it.',
    ],
    links: [
      { label: 'itch.io page', href: 'https://yuxiangluo.itch.io/bubblo' },
      { label: 'Source code', href: 'https://github.com/YuXiangLo/Bubblo' },
    ],
  },
  {
    id: 'volley', org: "Let's Volley", role: 'React, NestJS, PostgreSQL', dates: '2025',
    highlights: ['A web app where volleyball players create and join games, and venue owners manage their courts.'],
    links: [{ label: 'Source code', href: 'https://github.com/YuXiangLo/NTUWPA2024' }],
  },
  {
    id: 'bandwitch', org: 'BandWitch', role: 'Bash, React, Express, Python', dates: '2024',
    highlights: ['Uses several networks at once to add up their bandwidth, reaching 80% scalability in network speed.'],
    links: [{ label: 'Source code', href: 'https://github.com/YuXiangLo/bandwitch' }],
  },
  {
    id: 'xv6', org: 'xv6 operating system work', role: 'C, RISC-V', dates: '',
    highlights: ['User-level threads with preemptive scheduling, demand paging with swapping, and larger files through double indirect blocks.'],
  },
];

export const teaching: Entry[] = [
  { id: 'apcs', org: 'APCS Camp', role: 'Teaching Assistant (2022), then Instructor (2023)', dates: 'Summers 2022 and 2023', highlights: ['Taught C++ programming to high school students.'] },
];

export const skills: [string, string][] = [
  ['Languages', 'C/C++, Python, JavaScript, RISC-V assembly'],
  ['Machine learning', 'PyTorch, Scikit-Learn, Wandb'],
  ['Web', 'React, Node.js, Express, MongoDB, PHP, MySQL'],
  ['Tools', 'Docker, Kubernetes, Bash, Git, Conda'],
];

const contact: Entry = {
  id: 'contact', org: 'Hi, I am Yu Xiang!', role: person.tagline, dates: 'You have mail',
  intro: person.intro, highlights: person.funFacts,
  links: [{ label: 'Email me', href: `mailto:${person.email}` }, ...person.links],
};

const goose: Entry = {
  id: 'goose', org: 'You got the resume back!', role: 'The goose is furious', dates: 'Honk',
  intro: 'Slightly chewed, still readable.', highlights: [], links: [{ label: 'Open the resume', href: 'resume/' }],
};

/** The note in the bottle next to the pier. */
const bottle: Entry = {
  id: 'bottle', org: 'A message in a bottle', role: '', dates: 'For whoever finds this',
  intro: "You fished a stranger's bottle out of the sea, but grabbing a coffee with him is too much? Fine. Just DM, then.", highlights: [],
};

export const cards: Record<string, Entry> = Object.fromEntries(
  [contact, goose, bottle, ...education, ...jobs, ...papers, ...projects].map((e) => [e.id, e]),
);
