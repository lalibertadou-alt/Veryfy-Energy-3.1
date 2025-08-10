


import { GoogleGenAI, Type } from "@google/genai";
import type { NewReportData, Report, MockUser, User, Project, Role, Employee } from '../types.ts';
import { ROLES } from '../constants.ts';

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  console.warn("API_KEY environment variable not set. Mock API will return static data.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

// --- Employee Management State ---
let employees: Employee[] = [
    { id: 1, name: 'García Pérez, Juan' },
    { id: 2, name: 'Rodríguez López, María' },
    { id: 3, name: 'Martínez Sánchez, Carlos' },
    { id: 4, name: 'González Fernández, Ana' },
];
let nextEmployeeId = 5;

export const getEmployees = async (): Promise<Employee[]> => [...employees];

export const addEmployee = async (name: string): Promise<Employee> => {
    if (employees.some(e => e.name.toLowerCase() === name.toLowerCase())) {
        throw new Error(`Un empleado con el nombre '${name}' ya existe.`);
    }
    const newEmployee = { id: nextEmployeeId++, name };
    employees.push(newEmployee);
    return newEmployee;
};

export const updateEmployee = async (id: number, name: string): Promise<Employee> => {
    const employeeIndex = employees.findIndex(e => e.id === id);
    if (employeeIndex === -1) throw new Error("Empleado no encontrado.");
    if (employees.some(e => e.name.toLowerCase() === name.toLowerCase() && e.id !== id)) {
        throw new Error(`Un empleado con el nombre '${name}' ya existe.`);
    }
    employees[employeeIndex].name = name;
    return employees[employeeIndex];
};

export const deleteEmployee = async (id: number): Promise<{ success: boolean }> => {
    const initialLength = employees.length;
    employees = employees.filter(e => e.id !== id);
    if (users.length === initialLength) throw new Error("Empleado no encontrado.");
    // Unlink users from deleted employee
    users.forEach(user => {
        if (user.employeeId === id) {
            user.employeeId = null;
        }
    });
    return { success: true };
};


// --- Project Management State ---
let projects: Project[] = [
    { id: 1, name: 'Residencial "Ciudad del Sol"' },
    { id: 2, name: 'Centro de Negocios "Altura"' },
    { id: 3, name: 'Centro Comercial "Galaxia"' },
    { id: 4, name: 'Casa particular, Calle Mayor, 10' },
];
let nextProjectId = 5;

export const getProjectNames = async (): Promise<Project[]> => {
    return [...projects];
};

export const addProjectName = async (name: string): Promise<Project> => {
    if (projects.some(p => p.name.toLowerCase() === name.toLowerCase())) {
        throw new Error(`Un proyecto con el nombre '${name}' ya existe.`);
    }
    const newProject = { id: nextProjectId++, name };
    projects.push(newProject);
    return newProject;
};

export const updateProjectName = async (id: number, name: string): Promise<Project> => {
    const projectIndex = projects.findIndex(p => p.id === id);
    if (projectIndex === -1) {
        throw new Error("Proyecto no encontrado.");
    }
    if (projects.some(p => p.name.toLowerCase() === name.toLowerCase() && p.id !== id)) {
        throw new Error(`Un proyecto con el nombre '${name}' ya existe.`);
    }
    projects[projectIndex].name = name;
    return projects[projectIndex];
};

export const deleteProjectName = async (id: number): Promise<{ success: boolean }> => {
    const initialLength = projects.length;
    projects = projects.filter(p => p.id !== id);
    if (projects.length === initialLength) {
        throw new Error("Proyecto no encontrado.");
    }
    return { success: true };
};

// --- User Management State ---
let users: MockUser[] = [
    { id: 1, username: 'admin', password_hash: 'admin123', role: ROLES.ADMIN, employeeId: 1 },
    { id: 2, username: 'garcia_capataz', password_hash: 'pass123', role: ROLES.BRIGADIR, employeeId: 2 },
    { id: 3, username: 'martinez_capataz', password_hash: 'pass456', role: ROLES.BRIGADIR, employeeId: 3 },
];
let nextUserId = 4;

// For Login
export const findUserByCredentials = async (username: string, password_raw: string): Promise<MockUser | undefined> => {
    return users.find(u => u.username === username && u.password_hash === password_raw);
};

// For User Management in Admin Panel
export const getUsers = async (): Promise<User[]> => {
    return users.map(({ password_hash, ...user }) => user);
};

export const getBrigadirUsers = async (): Promise<User[]> => {
    return users
        .filter(u => u.role === ROLES.BRIGADIR)
        .map(({ password_hash, ...user }) => user);
};

export const getAdminUsers = async (): Promise<User[]> => {
    return users
        .filter(u => u.role === ROLES.ADMIN)
        .map(({ password_hash, ...user }) => user);
};

export const addUser = async (username: string, password_hash: string, role: Role, employeeId: number | null): Promise<User> => {
    if (users.some(u => u.username === username)) {
        throw new Error(`Un usuario con el nombre de usuario '${username}' ya existe.`);
    }
    const newUser: MockUser = {
        id: nextUserId++,
        username,
        password_hash,
        role,
        employeeId: employeeId || null,
    };
    users.push(newUser);
    const { password_hash: _, ...publicUser } = newUser;
    return publicUser;
};

export const updateUser = async (userId: number, data: { username: string, password_hash?: string, employeeId?: number | null }): Promise<User> => {
    const userIndex = users.findIndex(u => u.id === userId);
    if (userIndex === -1) {
        throw new Error("Usuario no encontrado.");
    }
    if (data.username && users.some(u => u.username === data.username && u.id !== userId)) {
         throw new Error(`Un usuario con el nombre de usuario '${data.username}' ya existe.`);
    }
    
    const passwordData = data.password_hash ? { password_hash: data.password_hash } : {};

    users[userIndex] = { ...users[userIndex], ...data, ...passwordData };
    const { password_hash: _, ...publicUser } = users[userIndex];
    return publicUser;
};

export const deleteUser = async (userId: number): Promise<{ success: boolean }> => {
    const initialLength = users.length;
    users = users.filter(u => u.id !== userId);
    if (users.length === initialLength) {
        throw new Error("Usuario no encontrado.");
    }
    return { success: true };
};
// --- End User Management ---


// --- Report Management State ---
let reports: Report[] = [];
let reportsInitialized = false;
let nextReportId = 100;

const fileToDataURL = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = error => reject(error);
        reader.readAsDataURL(file);
    });
};

const generateStaticReports = (): Report[] => {
    const staticReports: Report[] = [];
    const today = new Date();
    const projectNames = projects.map(p => p.name);
    const brigadirUsernames = users.filter(u => u.role === ROLES.BRIGADIR).map(u => u.username);

    if (brigadirUsernames.length === 0) brigadirUsernames.push('capataz_test');

    for (let i = 0; i < 15; i++) {
        const date = new Date();
        date.setDate(today.getDate() - Math.floor(Math.random() * 30));
        const reportDate = date.toLocaleDateString('sv-SE');

        const reportEmployees = employees.slice(0, Math.floor(Math.random() * 3) + 1);
        const employeeHours = reportEmployees.map(emp => ({
            employeeId: emp.id,
            employeeName: emp.name,
            hours: i % 3 === 0 ? 9 : 8,
        }));
        const totalHoursWorked = employeeHours.reduce((sum, item) => sum + item.hours, 0);
        const hasOvertime = employeeHours.some(e => e.hours > 8);

        staticReports.push({
            reportId: `static_${i + 1}`,
            submissionTimestamp: new Date().toISOString(),
            reportDate: reportDate,
            brigadirUsername: brigadirUsernames[i % brigadirUsernames.length],
            projectName: projectNames[i % projectNames.length],
            workDescription: `Trabajos realizados de ${i % 2 === 0 ? 'albañilería' : 'revoco de paredes'}.`,
            employeeHours,
            totalHoursWorked,
            hasOvertime,
            materialsUsed: `Ladrillos - ${i * 10} uds, Cemento - ${i * 2} sacos`,
            photoURLs: [`https://picsum.photos/seed/${i}/400/300`],
            issuesNotes: i % 5 === 0 ? 'Retraso en la entrega de materiales.' : 'Sin problemas.',
        });
    }
    return staticReports;
};

export const getReports = async (): Promise<Report[]> => {
    if (!reportsInitialized) {
        reports = generateStaticReports();
        reportsInitialized = true;
    }
    return [...reports];
};

export const getReportsByBrigadir = async (username: string): Promise<Report[]> => {
    if (!reportsInitialized) {
        await getReports();
    }
    return reports.filter(report => report.brigadirUsername === username);
};

export const submitReport = async (reportData: NewReportData, username: string): Promise<string> => {
    const photoURLs = await Promise.all(reportData.photos.map(fileToDataURL));
    
    const employeeHours = Object.entries(reportData.employeeHours)
        .map(([employeeId, hours]) => {
            const employee = employees.find(e => e.id === parseInt(employeeId, 10));
            const hoursWorked = Number(hours) || 0;
            if (!employee || hoursWorked <= 0) return null;
            return {
                employeeId: employee.id,
                employeeName: employee.name,
                hours: hoursWorked
            };
        })
        .filter((item): item is { employeeId: number; employeeName: string; hours: number; } => item !== null);
    
    const totalHoursWorked = employeeHours.reduce((sum, item) => sum + item.hours, 0);

    if (totalHoursWorked === 0) {
        throw new Error("Es necesario indicar las horas para al menos un empleado.");
    }
    
    const hasOvertime = employeeHours.some(item => item.hours > 8);

    const newReport: Report = {
        reportId: `report_${nextReportId++}`,
        submissionTimestamp: new Date().toISOString(),
        reportDate: reportData.report_date,
        brigadirUsername: username,
        projectName: reportData.project_name,
        workDescription: reportData.work_description,
        employeeHours,
        totalHoursWorked,
        hasOvertime,
        materialsUsed: reportData.materials_used,
        photoURLs: photoURLs,
        issuesNotes: reportData.issues_notes,
    };
    
    reports.push(newReport);

    if (!API_KEY) {
        return "Informe enviado con éxito (simulación).";
    }

    const prompt = `
        A construction report was submitted by capataz (foreman) '${username}'.
        Details in Spanish:
        - Fecha: ${reportData.report_date}
        - Proyecto: ${reportData.project_name}
        - Trabajo realizado: ${reportData.work_description}
        - Horas totales: ${totalHoursWorked}
        - Materiales: ${reportData.materials_used}
        - Problemas: ${reportData.issues_notes}
        - Fotos adjuntas: ${reportData.photos.length}

        Acknowledge the successful submission in Spanish with a brief, encouraging message for the capataz.
    `;

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt
        });
        return response.text;
    } catch (error) {
        console.error("Error submitting report to Gemini:", error);
        return "El informe se guardó, pero ocurrió un error al obtener la confirmación.";
    }
};