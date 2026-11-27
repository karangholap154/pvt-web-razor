export const BRANCHES = [
  "Computer Engineering",
  "Computer Science & Engineering (CSE)",
  "Information Technology (IT)",
  "Artificial Intelligence & Machine Learning (AIML)",
  "Artificial Intelligence & Data Science (AIDS)",
  "Data Science & Analytics",
  "Cyber Security & Forensic Science",
  "Electronics & Telecommunication (EXTC)",
  "Electrical Engineering",
  "Electronics & Computer Engineering",
  "Instrumentation & Control Engineering",
  "Mechanical Engineering",
  "Robotics & Automation",
  "Mechatronics Engineering",
  "Automobile Engineering",
  "Aerospace & Aeronautical Engineering",
  "Production & Industrial Engineering",
  "Civil Engineering",
  "Chemical Engineering",
  "Biomedical Engineering",
  "Biotechnology & Bioengineering",
  "Environmental Engineering"
] as const;

export const SEMESTERS = ["1", "2", "3", "4", "5", "6", "7", "8"] as const;

export type Branch = typeof BRANCHES[number];
export type Semester = typeof SEMESTERS[number];

export type ResourceType =
  | "official_subject"
  | "supplementary_guide"
  | "chapter_module"
  | "cheatsheet"
  | "question_bank"
  | "lab_manual";

export interface Note {
  id: string;
  title: string;
  branch: Branch;
  semester: Semester;
  description: string;
  downloadUrl: string;
  videoUrl: string;
  price?: number;
  university?: string;
  subject?: string | null;
  resource_type?: ResourceType | string | null;
  coverage_scope?: string | null;
  is_community_contributed?: boolean | null;
  contributor_id?: string | null;
  contributor_username?: string | null;
  contributor_name?: string | null;
  syllabus_pattern?: string | null;
}

export interface Article {
  id: string;
  title: string;
  author?: string;
  date?: string;
  readTime: string;
  category: "Guidance" | "Tutorial" | "Project Ideas" | "Software Tips";
  summary: string;
  content: string;
}
