// Adjust Toolkit colors, orbit radius, and animation speeds here.
export const TOOLKIT_CONFIG = {
  accentColor: '#ADFF2F',
  orbitRadius: 3.15,      // Base 3D orbit radius on desktop (scaled down on tablet)
  orbitSpeed: 0.08,       // Satellite revolution speed (rad/s)
  coreRotationSpeed: 0.16, // Central wireframe core rotation speed (rad/s)
};

export const SKILL_CATEGORIES = ['CORE', 'WEB + 3D', 'AI + TOOLS'];

// Add, remove, or edit skills here. Each item automatically appears in both
// the 3D orbital scene and the accessible HTML/mobile fallback.
export const SKILLS_DATA = [
  // 1. CORE
  {
    id: 'javascript',
    name: 'JavaScript',
    category: 'CORE',
    description: 'Interactive logic and web experiences',
    ring: 0,
  },
  {
    id: 'python',
    name: 'Python',
    category: 'CORE',
    description: 'AI, automation, and backend workflows',
    ring: 0,
  },
  {
    id: 'cpp',
    name: 'C++',
    category: 'CORE',
    description: 'Performance-focused programming',
    ring: 0,
  },
  {
    id: 'java',
    name: 'Java',
    category: 'CORE',
    description: 'Structured software development',
    ring: 0,
  },

  // 2. WEB + 3D
  {
    id: 'react',
    name: 'React',
    category: 'WEB + 3D',
    description: 'Component-driven interfaces',
    ring: 1,
  },
  {
    id: 'threejs',
    name: 'Three.js',
    category: 'WEB + 3D',
    description: 'Interactive 3D experiences',
    ring: 1,
  },
  {
    id: 'fastapi',
    name: 'FastAPI',
    category: 'WEB + 3D',
    description: 'Fast backend APIs',
    ring: 1,
  },

  // 3. AI + TOOLS
  {
    id: 'yolo',
    name: 'YOLO',
    category: 'AI + TOOLS',
    description: 'Real-time object detection',
    ring: 2,
  },
  {
    id: 'numpy',
    name: 'NumPy',
    category: 'AI + TOOLS',
    description: 'Numerical computing',
    ring: 2,
  },
  {
    id: 'pandas',
    name: 'Pandas',
    category: 'AI + TOOLS',
    description: 'Data analysis and processing',
    ring: 2,
  },
  {
    id: 'git',
    name: 'Git',
    category: 'AI + TOOLS',
    description: 'Version control and collaboration',
    ring: 2,
  },
  {
    id: 'figma',
    name: 'Figma',
    category: 'AI + TOOLS',
    description: 'Interface design and prototyping',
    ring: 2,
  },
];
