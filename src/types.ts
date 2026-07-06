export type Role = 'admin' | 'ta' | 'student';
export type Status = 'pending' | 'approved';

export interface User {
  id?: string;
  uid: string;
  email: string;
  name: string;
  role: Role;
  status: Status;
  groupCode?: string; // Legacy or primary group
  selectedCourses?: string[]; // Array of Subject IDs for staff
  selectedGroups?: string[]; // Array of Group IDs for staff
  createdAt?: any;
  updatedAt?: any;
}

export interface Group {
  id: string;
  name: string;
  description: string;
  createdAt?: any;
}

export interface Subject {
  id: string;
  name: string;
  code: string;
  type: 'mandatory' | 'elective';
  createdAt?: any;
}

export interface Grade {
  id?: string;
  studentUid: string;
  subjectId: string;
  groupId: string;
  studentId: string; // The physical academic ID (e.g. 69250...)
  marks: {
    midterm: number;
    coursework: number;
    practical: number;
    final: number;
  };
  updatedAt?: any;
  updatedBy?: string;
}

export interface StudentProfile {
  id?: string; // Doc ID
  uid: string;
  studentId: string;
  name: string;
  email: string;
  groupCode?: string; // Group ID
  elective?: string; // Legacy
  status: Status;
  subjects?: Record<string, any>; // Legacy inline grades
  createdAt?: any;
  updatedAt?: any;
}
