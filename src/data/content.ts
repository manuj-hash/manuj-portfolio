export interface Project {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  technologies: string[];
  status: string;
  github?: string;
  liveUrl?: string;
}

export const projects: Project[] = [
  {
    id: 'ecdat',
    title: 'ECDAT',
    subtitle: 'Enterprise Cryptographic Discovery & Analysis Tool',
    description:
      'A tool for cryptographic discovery, Cryptographic Bill of Materials (CBOM) generation, quantum-risk assessment, and dependency-aware migration planning toward Post-Quantum Cryptography (PQC) and hybrid cryptographic migration.',
    technologies: ['Cryptography', 'PQC', 'CBOM', 'Hybrid Migration', 'Quantum Risk'],
    status: 'In Development',
  },
  {
    id: 'bizinsight',
    title: 'BizInsight',
    subtitle: 'Business Analytics & Decision Support System',
    description:
      'A business analytics and decision support system featuring inventory management, sales analysis, product movement tracking, demand analysis, and business decision support capabilities.',
    technologies: ['Business Analytics', 'Inventory', 'Sales Analysis', 'Demand Forecasting'],
    status: 'In Development',
  },
  {
    id: 'kryptcom',
    title: 'Kryptcom',
    subtitle: 'Post-Quantum Cryptographical Readiness',
    description:
      'A secure communication platform focused on post-quantum cryptographic readiness. The 100% secure communication positioning reflects the project\u2019s intended goal, not a technically verified security guarantee.',
    technologies: ['Post-Quantum Cryptography', 'Secure Communication', 'Cryptography'],
    status: 'Selected to Final Round \u2014 SIH',
  },
  {
    id: 'msme-ambulance',
    title: 'MSME Ambulance Project',
    subtitle: 'MSME Innovation Project',
    description:
      'A project developed in the MSME innovation context. Details are being finalized \u2014 more information will be available soon.',
    technologies: ['MSME', 'Innovation'],
    status: 'Selected \u2014 Internal Round',
  },
];

export interface SkillCategory {
  category: string;
  skills: { name: string; note?: string }[];
}

export const skillCategories: SkillCategory[] = [
  {
    category: 'Programming',
    skills: [
      { name: 'C' },
      { name: 'C++' },
      { name: 'Java', note: 'Beginner' },
      { name: 'Python', note: 'Beginner' },
    ],
  },
  {
    category: 'Technical Interests',
    skills: [
      { name: 'Artificial Intelligence' },
      { name: 'Software Development' },
      { name: 'Cybersecurity' },
      { name: 'Cryptography' },
    ],
  },
];

export interface TimelineItem {
  period: string;
  title: string;
  org: string;
  details: string[];
}

export const timeline: TimelineItem[] = [
  {
    period: '2025 \u2014 2029',
    title: 'B.Tech \u2014 Computer Science and Business Systems',
    org: 'Karpagam Academy of Higher Education',
    details: [
      'Current CGPA: 7.78',
      'Graduation year: 2029',
      'College internal selection round for MSME and SIH projects',
      'NEUROBOTS / Kryptcom Post-Quantum Cryptographical Readiness project selected up to the final round',
    ],
  },
  {
    period: 'Prior',
    title: 'Higher Secondary',
    org: 'Alagappa Matriculation Higher Secondary School, Karaikudi',
    details: [],
  },
];

export const socials = {
  github: 'https://github.com/manuj-hash',
  linkedin: 'https://www.linkedin.com/in/manuj-u/',
  leetcode: 'https://leetcode.com/u/MANUJ_U/',
  codechef: 'https://www.codechef.com/users/spry_club_63',
};

export const navItems = [
  { label: 'Expertise', href: '#expertise' },
  { label: 'History', href: '#history' },
  { label: 'Projects', href: '#projects' },
  { label: 'Contact', href: '#contact' },
];
