import { ROLES } from './constants.ts';

export type Role = typeof ROLES[keyof typeof ROLES];

export interface Employee {
    id: number;
    name: string;
}

export interface User {
    id: number;
    username: string;
    role: Role;
    employeeId?: number | null;
}

export interface MockUser extends User {
    password_hash?: string;
    employeeId?: number | null;
}

export interface Project {
    id: number;
    name: string;
}

export interface Report {
    reportId: string;
    submissionTimestamp: string;
    reportDate: string;
    brigadirUsername: string;
    projectName: string;
    workDescription: string;
    employeeHours: { employeeId: number; employeeName: string; hours: number }[];
    totalHoursWorked: number;
    hasOvertime: boolean;
    materialsUsed: string;
    photoURLs: string[];
    issuesNotes: string;
}

export interface NewReportData {
    report_date: string;
    project_name: string;
    work_description: string;
    employeeHours: { [employeeId: string]: string };
    materials_used: string;
    photos: File[];
    issues_notes: string;
}
