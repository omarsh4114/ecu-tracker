export interface Course {
  code: string;
  name: string;
  level: number;
  semester: number;
  major?: 'CS' | 'Cybersecurity' | 'AI' | 'Data Science' | 'Information Systems';
}

export const CURRICULUM: Course[] = [
  // Level 1: Semester 1
  { code: 'BSC1101', name: 'Mathematics I', level: 1, semester: 1 },
  { code: 'BSC1103', name: 'Discrete Mathematics', level: 1, semester: 1 },
  { code: 'BSC1105', name: 'Electronic Physics', level: 1, semester: 1 },
  { code: 'CSC1100', name: 'Computer Programming I', level: 1, semester: 1 },
  { code: 'CSC1101', name: 'Introduction to Computer Science', level: 1, semester: 1 },
  { code: 'HU1100', name: 'English', level: 1, semester: 1 },

  // Level 1: Semester 2
  { code: 'BSC1201', name: 'Mathematics II', level: 1, semester: 2 },
  { code: 'BSC1202', name: 'Probability and Statistics', level: 1, semester: 2 },
  { code: 'BSC1205', name: 'Digital Logic Design', level: 1, semester: 2 },
  { code: 'BSC1206', name: 'Operations Research', level: 1, semester: 2 },
  { code: 'CSC1200', name: 'Computer Programming II', level: 1, semester: 2 },
  { code: 'HU1200', name: 'Report Writing and Presentation Skills', level: 1, semester: 2 },

  // Level 2: Semester 1
  { code: 'INF2101', name: 'System Analysis and Design', level: 2, semester: 1 },
  { code: 'CSC2100', name: 'Data Structures', level: 2, semester: 1 },
  { code: 'CSC2104', name: 'Computer Architecture', level: 2, semester: 1 },
  { code: 'CSC2105', name: 'Artificial Intelligence', level: 2, semester: 1 },
  { code: 'HU2100', name: 'Ethical and Professional Issues in Computing', level: 2, semester: 1 },
  { code: 'BSC1301', name: 'Mathematics III', level: 2, semester: 1 },

  // Level 2: Semester 2
  { code: 'INF2201', name: 'Database Systems', level: 2, semester: 2 },
  { code: 'CSC2101', name: 'Operating Systems', level: 2, semester: 2 },
  { code: 'CSC2202', name: 'Theory of Algorithmic', level: 2, semester: 2 },
  { code: 'CSC2203', name: 'Computer Graphics', level: 2, semester: 2 },
  { code: 'CSC2204', name: 'Computer Networking', level: 2, semester: 2 },
  { code: 'HU20XX', name: 'University Elective', level: 2, semester: 2 },

  // Level 3: Semester 1 (Common)
  { code: 'CSC3101', name: 'Web and Network Programming', level: 3, semester: 1 },
  { code: 'CSC3104', name: 'Introduction to Cyber security', level: 3, semester: 1 },
  { code: 'CSC3201', name: 'Software Engineering', level: 3, semester: 1 },
  { code: 'CSC3211', name: 'Formal Languages', level: 3, semester: 1 },
  { code: 'CSC3212', name: 'Machine and deep learning', level: 3, semester: 1 },
  { code: 'INF3101', name: 'Introduction to Big Data', level: 3, semester: 1 },

  // --- CS ---
  // Level 3: Semester 2 (CS)
  { code: 'CSC4210', name: 'Distributed and Concurrent Algorithms', level: 3, semester: 2, major: 'CS' },
  { code: 'CSC40XX', name: 'Program Elective', level: 3, semester: 2, major: 'CS' },
  { code: 'CSC3210', name: 'Human Computer Interaction', level: 3, semester: 2, major: 'CS' },
  { code: 'CSC4111', name: 'Compiler Design', level: 3, semester: 2, major: 'CS' },
  { code: 'CSC4211', name: 'Neural networks', level: 3, semester: 2, major: 'CS' },
  { code: 'HU30XX', name: 'University Elective', level: 3, semester: 2, major: 'CS' },
  // Level 4: Semester 1 (CS)
  { code: 'CSC4110', name: 'High Performance Computing', level: 4, semester: 1, major: 'CS' },
  { code: 'CSC4013', name: 'Image Processing', level: 4, semester: 1, major: 'CS' },
  { code: 'CSC4112', name: 'Theory of Computation', level: 4, semester: 1, major: 'CS' },
  { code: 'CSC40XX', name: 'Program Elective', level: 4, semester: 1, major: 'CS' },
  { code: 'CSC40XX_1', name: 'Program Elective 2', level: 4, semester: 1, major: 'CS' },
  { code: 'PRO4111', name: 'Project (1)', level: 4, semester: 1, major: 'CS' },
  // Level 4: Semester 2 (CS)
  { code: 'HU30XX_1', name: 'University Elective', level: 4, semester: 2, major: 'CS' },
  { code: 'CSC4011', name: 'Quantum Computing', level: 4, semester: 2, major: 'CS' },
  { code: 'CSC4212', name: 'Computational Intelligence', level: 4, semester: 2, major: 'CS' },
  { code: 'CSC40XX', name: 'Program Elective', level: 4, semester: 2, major: 'CS' },
  { code: 'CSC40XX_2', name: 'Program Elective 2', level: 4, semester: 2, major: 'CS' },
  { code: 'PRO4211', name: 'Project (2)', level: 4, semester: 2, major: 'CS' },

  // --- Cybersecurity ---
  // Level 3: Semester 2 (Cyber)
  { code: 'INF40XX', name: 'Program Elective', level: 3, semester: 2, major: 'Cybersecurity' },
  { code: 'CSC4141', name: 'Cryptography', level: 3, semester: 2, major: 'Cybersecurity' },
  { code: 'CSC4142', name: 'Cyber crisis management', level: 3, semester: 2, major: 'Cybersecurity' },
  { code: 'CSC4245', name: 'Crypto Analysis', level: 3, semester: 2, major: 'Cybersecurity' },
  { code: 'CSC3242', name: 'Digital Forensics', level: 3, semester: 2, major: 'Cybersecurity' },
  { code: 'HU30XX', name: 'University Elective', level: 3, semester: 2, major: 'Cybersecurity' },
  // Level 4: Semester 1 (Cyber)
  { code: 'CSC4140', name: 'Software Security', level: 4, semester: 1, major: 'Cybersecurity' },
  { code: 'HU30XX_1', name: 'University Elective', level: 4, semester: 1, major: 'Cybersecurity' },
  { code: 'CSC4246', name: 'Computer Security and Privacy', level: 4, semester: 1, major: 'Cybersecurity' },
  { code: 'CSC40XX', name: 'Program Elective', level: 4, semester: 1, major: 'Cybersecurity' },
  { code: 'CSC40XX_1', name: 'Program Elective 2', level: 4, semester: 1, major: 'Cybersecurity' },
  { code: 'PRO4141', name: 'Project (1)', level: 4, semester: 1, major: 'Cybersecurity' },
  // Level 4: Semester 2 (Cyber)
  { code: 'CSC4240', name: 'Data Mining and Data Science for Cyber security', level: 4, semester: 2, major: 'Cybersecurity' },
  { code: 'CSC4241', name: 'Security Evaluation Methodologies', level: 4, semester: 2, major: 'Cybersecurity' },
  { code: 'CSC4242', name: 'Network Simulation', level: 4, semester: 2, major: 'Cybersecurity' },
  { code: 'CSC40XX', name: 'Program Elective', level: 4, semester: 2, major: 'Cybersecurity' },
  { code: 'CSC40XX_2', name: 'Program Elective 2', level: 4, semester: 2, major: 'Cybersecurity' },
  { code: 'PRO4241', name: 'Project (2)', level: 4, semester: 2, major: 'Cybersecurity' },

  // --- AI ---
  // Level 3: Semester 2 (AI)
  { code: 'INF4121', name: 'Information Security', level: 3, semester: 2, major: 'AI' },
  { code: 'INF40XX', name: 'Program Elective', level: 3, semester: 2, major: 'AI' },
  { code: 'INF4120', name: 'Big Data Analytics', level: 3, semester: 2, major: 'AI' },
  { code: 'INF4122', name: 'Distributed and Mobile Databases', level: 3, semester: 2, major: 'AI' },
  { code: 'CSC3231', name: 'Intelligent Systems', level: 3, semester: 2, major: 'AI' },
  { code: 'HU30XX', name: 'University Elective', level: 3, semester: 2, major: 'AI' },
  // Level 4: Semester 1 (AI)
  { code: 'CSC4234', name: 'Supervised and Unsupervised Learning', level: 4, semester: 1, major: 'AI' },
  { code: 'HU30XX_1', name: 'University Elective', level: 4, semester: 1, major: 'AI' },
  { code: 'CSC4230', name: 'Computer Vision', level: 4, semester: 1, major: 'AI' },
  { code: 'CSC40XX', name: 'Program Elective', level: 4, semester: 1, major: 'AI' },
  { code: 'CSC40XX_1', name: 'Program Elective 2', level: 4, semester: 1, major: 'AI' },
  { code: 'PRO4131', name: 'Project (1)', level: 4, semester: 1, major: 'AI' },
  // Level 4: Semester 2 (AI)
  { code: 'CSC4235', name: 'Reasoning & Knowledge Representation', level: 4, semester: 2, major: 'AI' },
  { code: 'CSC4211', name: 'Neural networks', level: 4, semester: 2, major: 'AI' },
  { code: 'CSC4232', name: 'Virtual and Augmented Reality', level: 4, semester: 2, major: 'AI' },
  { code: 'CSC40XX', name: 'Program Elective', level: 4, semester: 2, major: 'AI' },
  { code: 'CSC40XX_2', name: 'Program Elective 2', level: 4, semester: 2, major: 'AI' },
  { code: 'PRO4231', name: 'Project (2)', level: 4, semester: 2, major: 'AI' },

  // --- Data Science ---
  // Level 3: Semester 2 (DS)
  { code: 'CSC40XX', name: 'Program Elective', level: 3, semester: 2, major: 'Data Science' },
  { code: 'INF4150', name: 'Data Mining techniques', level: 3, semester: 2, major: 'Data Science' },
  { code: 'INF4151', name: 'Stochastic Processes', level: 3, semester: 2, major: 'Data Science' },
  { code: 'INF4254', name: 'Social Network', level: 3, semester: 2, major: 'Data Science' },
  { code: 'INF3252', name: 'Spatial Statistics', level: 3, semester: 2, major: 'Data Science' },
  { code: 'HU30XX', name: 'University Elective', level: 3, semester: 2, major: 'Data Science' },
  // Level 4: Semester 1 (DS)
  { code: 'HU30XX_1', name: 'University Elective', level: 4, semester: 1, major: 'Data Science' },
  { code: 'INF4253', name: 'Applied Data Science', level: 4, semester: 1, major: 'Data Science' },
  { code: 'INF4152', name: 'Statistical Inference', level: 4, semester: 1, major: 'Data Science' },
  { code: 'CSC40XX', name: 'Program Elective', level: 4, semester: 1, major: 'Data Science' },
  { code: 'CSC40XX_1', name: 'Program Elective 2', level: 4, semester: 1, major: 'Data Science' },
  { code: 'PRO4151', name: 'Project (1)', level: 4, semester: 1, major: 'Data Science' },
  // Level 4: Semester 2 (DS)
  { code: 'INF4250', name: 'Analysis of Time Series Data', level: 4, semester: 2, major: 'Data Science' },
  { code: 'INF4251', name: 'Data Analytics', level: 4, semester: 2, major: 'Data Science' },
  { code: 'INF4252', name: 'Spatial Data Acquisition Techniques', level: 4, semester: 2, major: 'Data Science' },
  { code: 'CSC40XX', name: 'Program Elective', level: 4, semester: 2, major: 'Data Science' },
  { code: 'CSC40XX_2', name: 'Program Elective 2', level: 4, semester: 2, major: 'Data Science' },
  { code: 'PRO4251', name: 'Project (2)', level: 4, semester: 2, major: 'Data Science' },

  // --- Information Systems ---
  // Level 3: Semester 2 (IS)
  { code: 'INF40XX', name: 'Program Elective', level: 3, semester: 2, major: 'Information Systems' },
  { code: 'INF4120', name: 'Big Data Analytics', level: 3, semester: 2, major: 'Information Systems' },
  { code: 'INF3220', name: 'Advanced Database Management Systems', level: 3, semester: 2, major: 'Information Systems' },
  { code: 'INF4025', name: 'Data Warehousing', level: 3, semester: 2, major: 'Information Systems' },
  { code: 'INF3222', name: 'Information Retrieval', level: 3, semester: 2, major: 'Information Systems' },
  { code: 'HU30XX', name: 'University Elective', level: 3, semester: 2, major: 'Information Systems' },
  // Level 4: Semester 1 (IS)
  { code: 'HU30XX_1', name: 'University Elective', level: 4, semester: 1, major: 'Information Systems' },
  { code: 'INF4121', name: 'Information Security', level: 4, semester: 1, major: 'Information Systems' },
  { code: 'INF4122', name: 'Distributed and Mobile Databases', level: 4, semester: 1, major: 'Information Systems' },
  { code: 'INF40XX', name: 'Program Elective', level: 4, semester: 1, major: 'Information Systems' },
  { code: 'INF40XX_1', name: 'Program Elective 2', level: 4, semester: 1, major: 'Information Systems' },
  { code: 'PRO4121', name: 'Project (1)', level: 4, semester: 1, major: 'Information Systems' },
  // Level 4: Semester 2 (IS)
  { code: 'INF4220', name: 'Data Mining & Machine Learning', level: 4, semester: 2, major: 'Information Systems' },
  { code: 'INF4221', name: 'Geographical Information Systems', level: 4, semester: 2, major: 'Information Systems' },
  { code: 'INF4222', name: 'Web-based Information Systems', level: 4, semester: 2, major: 'Information Systems' },
  { code: 'INF40XX', name: 'Program Elective', level: 4, semester: 2, major: 'Information Systems' },
  { code: 'INF40XX_2', name: 'Program Elective 2', level: 4, semester: 2, major: 'Information Systems' },
  { code: 'PRO4221', name: 'Project (2)', level: 4, semester: 2, major: 'Information Systems' },
];

export const getStudentSubjects = (level: number, semester: number, major?: string) => {
  return CURRICULUM.filter(c => {
    if (c.level !== level || c.semester !== semester) return false;
    
    // For levels 1, 2 and level 3 sem 1, subjects are common (no major required)
    if (!c.major) return true;
    
    // For major specific subjects
    return c.major === major;
  });
};
