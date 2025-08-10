



import React, { useState, useEffect, useMemo, useCallback } from 'react';
import type { Report, User, Project, Role, Employee } from '../types.ts';
import { ROLES } from '../constants.ts';
import { useAuth } from '../contexts/AuthContext.tsx';
import { 
    getReports, getUsers, addUser, updateUser, deleteUser, 
    getProjectNames, addProjectName, updateProjectName, deleteProjectName,
    getEmployees, addEmployee, updateEmployee, deleteEmployee
} from '../services/mockApiService.ts';
import { Spinner } from '../components/Spinner.tsx';
import { Modal } from '../components/Modal.tsx';
import { Calendar as CalendarComponent, ReportDetailModal } from '../components/AdminShared.tsx';
import { IconCard } from '../components/IconCard.tsx';
import { Calendar as CalendarIcon, Users, Home, Edit, Trash2, UserPlus, Building, Briefcase } from '../components/Icons.tsx';

type AdminView = 'home' | 'reports' | 'users' | 'projects' | 'employees';

const AdminPage: React.FC = () => {
    const [view, setView] = useState<AdminView>('home');

    const renderView = () => {
        switch (view) {
            case 'reports':
                return <ReportsView />;
            case 'users':
                return <UsersView />;
            case 'projects':
                return <ProjectsView />;
            case 'employees':
                return <EmployeesView />;
            case 'home':
            default:
                return <HomeView setView={setView} />;
        }
    };

    return (
        <div className="flex flex-col md:flex-row gap-8">
            <nav className="md:w-64 flex-shrink-0">
                <ul className="space-y-2">
                    <NavItem icon={<Home />} label="Inicio" isActive={view === 'home'} onClick={() => setView('home')} />
                    <NavItem icon={<CalendarIcon />} label="Todos los informes" isActive={view === 'reports'} onClick={() => setView('reports')} />
                    <NavItem icon={<Users />} label="Usuarios" isActive={view === 'users'} onClick={() => setView('users')} />
                    <NavItem icon={<Building />} label="Proyectos" isActive={view === 'projects'} onClick={() => setView('projects')} />
                    <NavItem icon={<Briefcase />} label="Empleados" isActive={view === 'employees'} onClick={() => setView('employees')} />
                </ul>
            </nav>
            <div className="flex-grow min-w-0">
                {renderView()}
            </div>
        </div>
    );
};

interface NavItemProps {
    icon: React.ReactNode;
    label: string;
    isActive: boolean;
    onClick: () => void;
}
const NavItem: React.FC<NavItemProps> = ({ icon, label, isActive, onClick }) => (
    <li>
        <button
            onClick={onClick}
            className={`w-full flex items-center p-3 text-base font-normal rounded-lg transition duration-75 group ${isActive ? 'bg-indigo-600 text-white' : 'text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-700'}`}
        >
            <span className={`w-6 h-6 ${isActive ? 'text-white' : 'text-gray-500 dark:text-gray-400 group-hover:text-gray-900 dark:group-hover:text-white'}`}>{icon}</span>
            <span className="ml-3">{label}</span>
        </button>
    </li>
);

const HomeView: React.FC<{ setView: (view: AdminView) => void }> = ({ setView }) => (
    <div>
        <h2 className="text-3xl font-bold mb-6 text-gray-800 dark:text-white">Panel de administración</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <IconCard icon={<CalendarIcon />} title="Todos los informes" description="Ver informes por fecha" onClick={() => setView('reports')} />
            <IconCard icon={<Users />} title="Usuarios" description="Gestionar acceso de capataces y administradores" onClick={() => setView('users')} />
            <IconCard icon={<Building />} title="Proyectos" description="Editar la lista de proyectos" onClick={() => setView('projects')} />
            <IconCard icon={<Briefcase />} title="Empleados" description="Gestionar la lista de empleados" onClick={() => setView('employees')} />
        </div>
    </div>
);


const ReportsView: React.FC = () => {
    const [reports, setReports] = useState<Report[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedDate, setSelectedDate] = useState<Date>(new Date());
    const [selectedReport, setSelectedReport] = useState<Report | null>(null);

    useEffect(() => {
        const fetchReports = async () => {
            setLoading(true);
            try {
                const data = await getReports();
                setReports(data);
            } catch (error) {
                console.error("Failed to fetch reports:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchReports();
    }, []);

    const reportsByDate = useMemo(() => {
        const map = new Map<string, Report[]>();
        reports.forEach(report => {
            const date = report.reportDate.split('T')[0];
            if (!map.has(date)) {
                map.set(date, []);
            }
            map.get(date)!.push(report);
        });
        return map;
    }, [reports]);

    const highlightedDates = useMemo(() => new Set(reportsByDate.keys()), [reportsByDate]);
    
    const reportsForSelectedDate = useMemo(() => {
        // Use local date string for lookup to avoid timezone issues.
        const dateString = selectedDate.toLocaleDateString('sv-SE');
        return reportsByDate.get(dateString) || [];
    }, [selectedDate, reportsByDate]);
    
    if (loading) {
        return <div className="flex justify-center items-center h-64"><Spinner size="lg" /></div>;
    }

    return (
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-lg">
            <h2 className="text-2xl font-bold mb-4">Informes por día</h2>
            <div className="flex flex-col lg:flex-row gap-6">
                <div className="lg:w-1/2">
                    <CalendarComponent
                        highlightedDates={highlightedDates}
                        onDateClick={date => setSelectedDate(date)}
                        currentDate={selectedDate}
                    />
                </div>
                <div className="lg:w-1/2">
                    <h3 className="text-lg font-semibold mb-3">
                        Informes del: {selectedDate.toLocaleDateString('es-ES')}
                    </h3>
                    {reportsForSelectedDate.length > 0 ? (
                        <ul className="space-y-3 max-h-96 overflow-y-auto pr-2">
                           {reportsForSelectedDate.map(report => (
                                <li key={report.reportId}
                                    onClick={() => setSelectedReport(report)}
                                    className={`p-3 rounded-md cursor-pointer transition-colors ${report.hasOvertime ? 'bg-yellow-50 dark:bg-yellow-900/30 hover:bg-yellow-100 dark:hover:bg-yellow-900/50 border border-yellow-200 dark:border-yellow-800' : 'bg-gray-50 dark:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600'}`}
                                >
                                    <div className="flex justify-between items-center">
                                        <div>
                                            <p className="font-semibold text-gray-800 dark:text-gray-100">{report.projectName}</p>
                                            <p className="text-sm text-gray-600 dark:text-gray-400">Informe de: {report.brigadirUsername}</p>
                                        </div>
                                        <div className="text-right flex-shrink-0 ml-2">
                                            <span className={`text-sm font-bold px-2 py-1 rounded-full ${report.hasOvertime ? 'bg-yellow-200 text-yellow-800 dark:bg-yellow-500/50 dark:text-yellow-100' : 'bg-gray-200 dark:bg-gray-600'}`}>
                                                {report.totalHoursWorked} h
                                            </span>
                                            {report.hasOvertime && <p className="text-xs text-yellow-600 dark:text-yellow-400 mt-1">Horas extras</p>}
                                        </div>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-gray-500 dark:text-gray-400 mt-4">No hay informes para el día seleccionado.</p>
                    )}
                </div>
            </div>
            {selectedReport && (
                <ReportDetailModal report={selectedReport} onClose={() => setSelectedReport(null)} />
            )}
        </div>
    );
};

const UserFormModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    onSave: () => void;
    userToEdit: User | null;
}> = ({ isOpen, onClose, onSave, userToEdit }) => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [role, setRole] = useState<Role>(ROLES.BRIGADIR);
    const [employeeId, setEmployeeId] = useState<string>(''); // use string for select value
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (isOpen) {
            getEmployees().then(setEmployees).catch(e => console.error("Failed to load employees", e));

            if (userToEdit) {
                setUsername(userToEdit.username);
                setRole(userToEdit.role);
                setEmployeeId(userToEdit.employeeId?.toString() || '');
                setPassword(''); 
            } else {
                setUsername('');
                setPassword('');
                setRole(ROLES.BRIGADIR);
                setEmployeeId('');
            }
            setError('');
        }
    }, [userToEdit, isOpen]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!username.trim()) {
            setError('El nombre de usuario no puede estar vacío.');
            return;
        }
        if (!password && !userToEdit) {
            setError('La contraseña es obligatoria para un usuario nuevo.');
            return;
        }
        setError('');
        setLoading(true);
        try {
            const selectedEmployeeId = employeeId ? parseInt(employeeId, 10) : null;
            if (userToEdit) {
                const payload: { username: string, password_hash?: string, employeeId?: number | null } = { username, employeeId: selectedEmployeeId };
                if (password) {
                    payload.password_hash = password;
                }
                await updateUser(userToEdit.id, payload);
            } else {
                await addUser(username, password, role, selectedEmployeeId);
            }
            onSave();
            onClose();
        } catch (err) {
             if (err instanceof Error) {
                setError(err.message);
            } else {
                setError('Ocurrió un error desconocido');
            }
        } finally {
            setLoading(false);
        }
    };
    
    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={userToEdit ? 'Editar usuario' : 'Añadir nuevo usuario'}
        >
            <form onSubmit={handleSubmit} className="space-y-6">
                 <div>
                    <label htmlFor="user_role" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Rol</label>
                    <select
                        id="user_role"
                        name="role"
                        value={role}
                        onChange={(e) => setRole(e.target.value as Role)}
                        disabled={!!userToEdit}
                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white disabled:bg-gray-200 dark:disabled:bg-gray-600"
                    >
                        <option value={ROLES.BRIGADIR}>Capataz</option>
                        <option value={ROLES.ADMIN}>Administrador</option>
                    </select>
                </div>
                <div>
                    <label htmlFor="user_employeeId" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Empleado (asociado)</label>
                    <select
                        id="user_employeeId"
                        name="employeeId"
                        value={employeeId}
                        onChange={(e) => setEmployeeId(e.target.value)}
                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    >
                        <option value="">No asociado</option>
                        {employees.map(emp => (
                            <option key={emp.id} value={emp.id}>{emp.name}</option>
                        ))}
                    </select>
                </div>
                <div>
                    <label htmlFor="user_username" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Usuario</label>
                    <input
                        id="user_username"
                        name="username"
                        type="text"
                        autoComplete="username"
                        required
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                        placeholder="Nombre de usuario"
                    />
                </div>
                <div>
                    <label htmlFor="user_password" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Contraseña</label>
                    <input
                        id="user_password"
                        name="password"
                        type="password"
                        autoComplete="new-password"
                        required={!userToEdit}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                        placeholder={userToEdit ? "Nueva contraseña (dejar en blanco)" : "Contraseña"}
                    />
                </div>

                {error && <p className="text-sm text-center text-red-500">{error}</p>}

                <div className="pt-2 flex justify-end gap-3">
                     <button
                        type="button"
                        onClick={onClose}
                        className="w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:w-auto sm:text-sm dark:bg-gray-700 dark:text-gray-300 dark:border-gray-500 dark:hover:bg-gray-600"
                    >
                        Cancelar
                    </button>
                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-indigo-600 text-base font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:w-auto sm:text-sm disabled:bg-indigo-400"
                    >
                        {loading ? <Spinner /> : 'Guardar'}
                    </button>
                </div>
            </form>
        </Modal>
    );
};


const UsersView: React.FC = () => {
    const { user: currentUser } = useAuth();
    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [userToEdit, setUserToEdit] = useState<User | null>(null);
    const [activeTab, setActiveTab] = useState<Role>(ROLES.BRIGADIR);

    const fetchUsers = useCallback(async () => {
        setLoading(true);
        try {
            const allUsers = await getUsers();
            setUsers(allUsers);
        } catch (error) {
            console.error("Failed to fetch users:", error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchUsers();
    }, [fetchUsers]);
    
    const handleAddUserClick = () => {
        setUserToEdit(null);
        setIsModalOpen(true);
    };

    const handleEditUserClick = (user: User) => {
        setUserToEdit(user);
        setIsModalOpen(true);
    };

    const handleDeleteUser = async (userToDelete: User) => {
        if (currentUser && userToDelete.id === currentUser.id) {
            alert('No puede eliminar su propia cuenta.');
            return;
        }
        if (window.confirm(`¿Está seguro de que desea eliminar al usuario ${userToDelete.username}?`)) {
            try {
                await deleteUser(userToDelete.id);
                fetchUsers();
            } catch (error) {
                alert('No se pudo eliminar el usuario.');
                console.error(error);
            }
        }
    };
    
    if (loading) {
        return <div className="flex justify-center items-center h-64"><Spinner size="lg" /></div>;
    }
    
    const usersToShow = users.filter(u => u.role === activeTab);
    
    return (
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-lg">
            <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold">Gestión de usuarios</h2>
                <button onClick={handleAddUserClick} className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500">
                    <UserPlus className="w-5 h-5 mr-2" /> Añadir
                </button>
            </div>
            
             <div className="border-b border-gray-200 dark:border-gray-700 mb-4">
                <nav className="-mb-px flex space-x-8" aria-label="Tabs">
                    <button
                        onClick={() => setActiveTab(ROLES.BRIGADIR)}
                        className={`${activeTab === ROLES.BRIGADIR ? 'border-indigo-500 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
                    >
                        Capataces
                    </button>
                    <button
                        onClick={() => setActiveTab(ROLES.ADMIN)}
                        className={`${activeTab === ROLES.ADMIN ? 'border-indigo-500 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
                    >
                        Administradores
                    </button>
                </nav>
            </div>

            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                        <tr>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">ID</th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Usuario</th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Rol</th>
                            <th scope="col" className="relative px-6 py-3"><span className="sr-only">Acciones</span></th>
                        </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                        {usersToShow.map((user) => (
                            <tr key={user.id}>
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{user.id}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{user.username}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">
                                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${user.role === ROLES.ADMIN ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' : 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'}`}>
                                        {user.role === ROLES.ADMIN ? 'Administrador' : 'Capataz'}
                                    </span>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                                    <button onClick={() => handleEditUserClick(user)} className="text-indigo-600 hover:text-indigo-900 dark:text-indigo-400 dark:hover:text-indigo-200 p-1"><Edit className="w-5 h-5"/></button>
                                    <button onClick={() => handleDeleteUser(user)} className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-200 p-1"><Trash2 className="w-5 h-5"/></button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
             <UserFormModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSave={fetchUsers}
                userToEdit={userToEdit}
            />
        </div>
    );
};

const ProjectFormModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    onSave: () => void;
    projectToEdit: Project | null;
}> = ({ isOpen, onClose, onSave, projectToEdit }) => {
    const [name, setName] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (isOpen) {
            setName(projectToEdit ? projectToEdit.name : '');
            setError('');
        }
    }, [projectToEdit, isOpen]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!name.trim()) {
            setError('El nombre del proyecto no puede estar vacío.');
            return;
        }
        setError('');
        setLoading(true);
        try {
            if (projectToEdit) {
                await updateProjectName(projectToEdit.id, name);
            } else {
                await addProjectName(name);
            }
            onSave();
            onClose();
        } catch (err) {
            if (err instanceof Error) {
                setError(err.message);
            } else {
                setError('Ocurrió un error desconocido');
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={projectToEdit ? 'Editar proyecto' : 'Añadir nuevo proyecto'}
        >
            <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                    <label htmlFor="project_name" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Nombre del proyecto</label>
                    <input
                        id="project_name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                        placeholder="Por ejemplo, Residencial 'Nuevo Barrio'"
                    />
                </div>
                 {error && <p className="text-sm text-center text-red-500">{error}</p>}
                <div className="pt-2 flex justify-end gap-3">
                    <button type="button" onClick={onClose} className="w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:w-auto sm:text-sm dark:bg-gray-700 dark:text-gray-300 dark:border-gray-500 dark:hover:bg-gray-600">
                        Cancelar
                    </button>
                    <button type="submit" disabled={loading} className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-indigo-600 text-base font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:w-auto sm:text-sm disabled:bg-indigo-400">
                        {loading ? <Spinner /> : 'Guardar'}
                    </button>
                </div>
            </form>
        </Modal>
    );
};

const ProjectsView: React.FC = () => {
    const [projects, setProjects] = useState<Project[]>([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [projectToEdit, setProjectToEdit] = useState<Project | null>(null);

    const fetchProjects = useCallback(async () => {
        setLoading(true);
        try {
            const data = await getProjectNames();
            setProjects(data);
        } catch (error) {
            console.error("Failed to fetch projects:", error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchProjects();
    }, [fetchProjects]);

    const handleAddClick = () => {
        setProjectToEdit(null);
        setIsModalOpen(true);
    };

    const handleEditClick = (project: Project) => {
        setProjectToEdit(project);
        setIsModalOpen(true);
    };

    const handleDelete = async (project: Project) => {
        if (window.confirm(`¿Está seguro de que desea eliminar el proyecto "${project.name}"?`)) {
            try {
                await deleteProjectName(project.id);
                fetchProjects();
            } catch (error) {
                alert('No se pudo eliminar el proyecto.');
                console.error(error);
            }
        }
    };
    
    if (loading) {
        return <div className="flex justify-center items-center h-64"><Spinner size="lg" /></div>;
    }

    return (
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-lg">
             <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold">Proyectos de construcción</h2>
                <button onClick={handleAddClick} className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500">
                    <UserPlus className="w-5 h-5 mr-2" /> Añadir proyecto
                </button>
            </div>
            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                        <tr>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">ID</th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Nombre</th>
                            <th scope="col" className="relative px-6 py-3"><span className="sr-only">Acciones</span></th>
                        </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                        {projects.map((project) => (
                            <tr key={project.id}>
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{project.id}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{project.name}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                                    <button onClick={() => handleEditClick(project)} className="text-indigo-600 hover:text-indigo-900 dark:text-indigo-400 dark:hover:text-indigo-200 p-1"><Edit className="w-5 h-5"/></button>
                                    <button onClick={() => handleDelete(project)} className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-200 p-1"><Trash2 className="w-5 h-5"/></button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
             <ProjectFormModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSave={fetchProjects}
                projectToEdit={projectToEdit}
            />
        </div>
    )
}

const EmployeeFormModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    onSave: () => void;
    employeeToEdit: Employee | null;
}> = ({ isOpen, onClose, onSave, employeeToEdit }) => {
    const [name, setName] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (isOpen) {
            setName(employeeToEdit ? employeeToEdit.name : '');
            setError('');
        }
    }, [employeeToEdit, isOpen]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!name.trim()) {
            setError('El nombre del empleado no puede estar vacío.');
            return;
        }
        setError('');
        setLoading(true);
        try {
            if (employeeToEdit) {
                await updateEmployee(employeeToEdit.id, name);
            } else {
                await addEmployee(name);
            }
            onSave();
            onClose();
        } catch (err) {
            if (err instanceof Error) setError(err.message);
            else setError('Ocurrió un error desconocido');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={employeeToEdit ? 'Editar empleado' : 'Añadir empleado'}>
            <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                    <label htmlFor="employee_name" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Nombre completo del empleado</label>
                    <input id="employee_name" type="text" required value={name} onChange={(e) => setName(e.target.value)} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white" placeholder="García Pérez, Juan"/>
                </div>
                {error && <p className="text-sm text-center text-red-500">{error}</p>}
                <div className="pt-2 flex justify-end gap-3">
                    <button type="button" onClick={onClose} className="w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 sm:w-auto sm:text-sm dark:bg-gray-700 dark:text-gray-300 dark:border-gray-500 dark:hover:bg-gray-600">Cancelar</button>
                    <button type="submit" disabled={loading} className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-indigo-600 text-base font-medium text-white hover:bg-indigo-700 sm:w-auto sm:text-sm disabled:bg-indigo-400">{loading ? <Spinner /> : 'Guardar'}</button>
                </div>
            </form>
        </Modal>
    );
};

const EmployeesView: React.FC = () => {
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [employeeToEdit, setEmployeeToEdit] = useState<Employee | null>(null);

    const fetchEmployees = useCallback(async () => {
        setLoading(true);
        try {
            const data = await getEmployees();
            setEmployees(data);
        } catch (error) {
            console.error("Failed to fetch employees:", error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { fetchEmployees(); }, [fetchEmployees]);

    const handleAddClick = () => {
        setEmployeeToEdit(null);
        setIsModalOpen(true);
    };

    const handleEditClick = (employee: Employee) => {
        setEmployeeToEdit(employee);
        setIsModalOpen(true);
    };

    const handleDelete = async (employee: Employee) => {
        if (window.confirm(`¿Está seguro de que desea eliminar al empleado "${employee.name}"? Esto también lo desvinculará de todos los usuarios.`)) {
            try {
                await deleteEmployee(employee.id);
                fetchEmployees();
            } catch (error) {
                alert('No se pudo eliminar al empleado.');
                console.error(error);
            }
        }
    };
    
    if (loading) return <div className="flex justify-center items-center h-64"><Spinner size="lg" /></div>;

    return (
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-lg">
             <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold">Empleados</h2>
                <button onClick={handleAddClick} className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700">
                    <UserPlus className="w-5 h-5 mr-2" /> Añadir empleado
                </button>
            </div>
            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                        <tr>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">ID</th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Nombre completo</th>
                            <th scope="col" className="relative px-6 py-3"><span className="sr-only">Acciones</span></th>
                        </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                        {employees.map((employee) => (
                            <tr key={employee.id}>
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{employee.id}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">{employee.name}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                                    <button onClick={() => handleEditClick(employee)} className="text-indigo-600 hover:text-indigo-900 dark:text-indigo-400 p-1"><Edit className="w-5 h-5"/></button>
                                    <button onClick={() => handleDelete(employee)} className="text-red-600 hover:text-red-900 dark:text-red-400 p-1"><Trash2 className="w-5 h-5"/></button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
             <EmployeeFormModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} onSave={fetchEmployees} employeeToEdit={employeeToEdit}/>
        </div>
    )
}


export default AdminPage;