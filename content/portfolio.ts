export type Project = {
  id: string;
  name: string;
  category: string;
  color: "yellow" | "blue" | "accent";
  description: string;
  image: { src: string; alt: string; width: number; height: number };
  links: readonly { label: string; href: string }[];
};

export const profile = {
  name: "Aswin Panengal",
  email: "aswinpanengal@gmail.com",
  github: "https://github.com/aswin-panengal",
  linkedin: "https://www.linkedin.com/in/aswinpanengal/",
};

export const portrait = {
  src: "/images/aswin-seated.webp",
  alt: "Aswin Panengal sitting in a black office chair, playing with a yo-yo",
  width: 1146,
  height: 1372,
};

export const projects: readonly Project[] = [
  {
    id: "drift-68",
    name: "Drift 68",
    category: "VS Code Extension",
    color: "yellow",
    description: "A 3D drifting game for coding breaks. Take a solo lap offline or invite a friend to an online 1v1, right inside VS Code.",
    image: { src: "/images/projects/drift-68.webp", alt: "A yellow car drifting around a mountain switchback in Drift 68", width: 940, height: 560 },
    links: [
      { label: "Get the extension", href: "https://github.com/aswin-panengal/drift-68/releases/latest" },
      { label: "Source", href: "https://github.com/aswin-panengal/drift-68" },
    ],
  },
  {
    id: "smartops",
    name: "SmartOps",
    category: "Applied AI",
    color: "blue",
    description: "One workspace for two kinds of questions. Ask about data in a CSV or find the passages in a PDF that answer your question.",
    image: { src: "/images/projects/smartops.webp", alt: "The SmartOps workspace showing its document and data tools", width: 954, height: 620 },
    links: [
      { label: "Live app", href: "https://smart-ops-eight.vercel.app/" },
      { label: "Source", href: "https://github.com/aswin-panengal/SmartOps" },
    ],
  },
  {
    id: "guardians",
    name: "Guardians of Git",
    category: "Learning Game",
    color: "accent",
    description: "An abandoned city doubles as a Git tutorial. Explore in third person and practise real Git commands as you work through each mission.",
    image: { src: "/images/projects/guardians.webp", alt: "The first mission of Guardians of Git in an abandoned city", width: 960, height: 600 },
    links: [],
  },
];

export const experience = [
  {
    period: "Aug 2026 – Present",
    title: "Software Development & AI Intern",
    place: "JAKS & Associates",
    detail: "Workflow automation and AI tools",
    skills: ["Python", "FastAPI", "RAG"],
  },
  {
    period: "Ongoing",
    title: "Freelance Web Developer",
    place: "Independent",
    detail: "Websites for clients",
    skills: ["TypeScript", "React", "Next.js"],
  },
  {
    period: "2024 – 2026",
    title: "Master of Computer Applications",
    place: "Pondicherry University",
    detail: "Postgraduate study",
    skills: ["PostgreSQL"],
  },
] as const;
