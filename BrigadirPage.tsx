



import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext.tsx';
import type { NewReportData, Project, Report, Employee } from '../types.ts';
import { submitReport, getProjectNames, getReportsByBrigadir, getEmployees } from '../services/mockApiService.ts';
import { Spinner } from '../components/Spinner.tsx';
import { Calendar, ReportDetailModal } from '../components/AdminShared.tsx';
import { IconCard } from '../components/IconCard.tsx';
import { FilePlus, ArrowLeft, Send, ClipboardList, Plus, Trash2 } from '../components/Icons.tsx';

// Use local date string in YYYY-MM-DD format to avoid timezone issues
const getTodaysDate = (): string => new Date().toLocaleDateString('sv-SE');

const BrigadirPage: React.FC = () => {
    const [view, setView] = useState<'home' | 'form' | 'history'>('home');

    switch (view) {
        case 'form':
            return <NewReportForm goBack={() => setView('home')} />;
        case 'history':
            return <BrigadirReportsView goBack={() => setView('home')} />;
        default:
            return <BrigadirHome setView={setView} />;
    }
};

const BrigadirHome: React.FC<{ setView: (view: 'form' | 'history') => void }> = ({ setView }) => {
    return (
        <div>
            <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-6">Panel del Capataz</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                 <IconCard 
                    icon={<FilePlus className="h-8 w-8"/>} 
                    title="Crear informe diario" 
                    description="Rellene el formulario al final del día" 
                    onClick={() => setView('form')}
                 />
                 <IconCard 
                    icon={<ClipboardList className="h-8 w-8"/>} 
                    title="Mis informes" 
                    description="Ver el historial de sus informes" 
                    onClick={() => setView('history')}
                 />
            </div>
        </div>
    );
};

const BrigadirReportsView: React.FC<{ goBack: () => void }> = ({ goBack }) => {
    const { user } = useAuth();
    const [reports, setReports] = useState<Report[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedDate, setSelectedDate] = useState<Date>(new Date());
    const [selectedReport, setSelectedReport] = useState<Report | null>(null);

    useEffect(() => {
        const fetchReports = async () => {
            if (!user) return;
            setLoading(true);
            try {
                const data = await getReportsByBrigadir(user.username);
                setReports(data);
            } catch (error) {
                console.error("Failed to fetch reports:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchReports();
    }, [user]);

    const reportsByDate = useMemo(() => {
        const map = new Map<string, Report[]>();
        reports.forEach(report => {
            const date = report.reportDate.split('T')[0]; // Handle YYYY-MM-DD
            if (!map.has(date)) {
                map.set(date, []);
            }
            map.get(date)!.push(report);
        });
        return map;
    }, [reports]);

    const highlightedDates = useMemo(() => new Set(reportsByDate.keys()), [reportsByDate]);
    
    const reportsForSelectedDate = useMemo(() => {
        const dateString = selectedDate.toLocaleDateString('sv-SE');
        return reportsByDate.get(dateString) || [];
    }, [selectedDate, reportsByDate]);
    
    if (loading) {
        return <div className="flex justify-center items-center h-64"><Spinner size="lg" /></div>;
    }

    return (
         <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-lg">
            <div className="flex items-center mb-4">
                 <button onClick={goBack} className="p-2 mr-4 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
                    <ArrowLeft className="w-6 h-6"/>
                </button>
                <h2 className="text-2xl font-bold">Mis informes</h2>
            </div>
            <div className="flex flex-col lg:flex-row gap-6">
                <div className="lg:w-1/2">
                    <Calendar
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
                                        <p className="font-semibold text-gray-800 dark:text-gray-100">{report.projectName}</p>
                                        <span className={`text-sm font-bold px-2 py-1 rounded-full ${report.hasOvertime ? 'bg-yellow-200 text-yellow-800 dark:bg-yellow-500/50 dark:text-yellow-100' : 'bg-gray-200 dark:bg-gray-600'}`}>
                                            {report.totalHoursWorked} h
                                        </span>
                                    </div>
                                    {report.hasOvertime && <p className="text-xs text-yellow-600 dark:text-yellow-400 mt-1">Hay horas extras</p>}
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


const NewReportForm: React.FC<{ goBack: () => void }> = ({ goBack }) => {
    const { user } = useAuth();
    const [projects, setProjects] = useState<Project[]>([]);
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [dataLoading, setDataLoading] = useState(true);
    const [formData, setFormData] = useState<NewReportData>({
        report_date: getTodaysDate(),
        project_name: '',
        work_description: '',
        employeeHours: {},
        materials_used: '',
        photos: [],
        issues_notes: '',
    });
    const [photoPreviews, setPhotoPreviews] = useState<string[]>([]);
    const [loading, setLoading] = useState(false);
    const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
    const [selectedEmployeeToAdd, setSelectedEmployeeToAdd] = useState<string>('');

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [projectData, employeeData] = await Promise.all([getProjectNames(), getEmployees()]);
                setProjects(projectData);
                setEmployees(employeeData);
                if (projectData.length > 0) {
                    setFormData(prev => ({ ...prev, project_name: projectData[0].name }));
                }
            } catch (error) {
                console.error("Failed to fetch initial data:", error);
                setFeedback({ type: 'error', message: 'No se pudieron cargar los datos para el formulario.' });
            } finally {
                setDataLoading(false);
            }
        };
        fetchData();
    }, []);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };
    
    const handleHoursChange = (employeeId: number, hours: string) => {
        setFormData(prev => ({
            ...prev,
            employeeHours: {
                ...prev.employeeHours,
                [employeeId]: hours,
            }
        }));
    };

    const handleAddEmployee = () => {
        if (selectedEmployeeToAdd && !formData.employeeHours.hasOwnProperty(selectedEmployeeToAdd)) {
            setFormData(prev => ({
                ...prev,
                employeeHours: { ...prev.employeeHours, [selectedEmployeeToAdd]: '' }
            }));
            setSelectedEmployeeToAdd('');
        }
    };

    const handleRemoveEmployee = (employeeIdToRemove: number) => {
        setFormData(prev => {
            const { [employeeIdToRemove.toString()]: _, ...newEmployeeHours } = prev.employeeHours;
            return { ...prev, employeeHours: newEmployeeHours };
        });
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            const files = Array.from(e.target.files);
            setFormData({ ...formData, photos: files });
            const previews = files.map(file => URL.createObjectURL(file as Blob));
            setPhotoPreviews(previews);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user) return;
        setLoading(true);
        setFeedback(null);
        try {
            const responseMessage = await submitReport(formData, user.username);
            setFeedback({ type: 'success', message: responseMessage });
            setFormData({
                report_date: getTodaysDate(),
                project_name: projects.length > 0 ? projects[0].name : '',
                work_description: '',
                employeeHours: {},
                materials_used: '',
                photos: [],
                issues_notes: '',
            });
            setPhotoPreviews([]);
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Ocurrió un error.';
            setFeedback({ type: 'error', message });
        } finally {
            setLoading(false);
        }
    };
    
    const totalHours = useMemo(() => {
        return Object.values(formData.employeeHours).reduce((sum, hours) => sum + (Number(hours) || 0), 0);
    }, [formData.employeeHours]);

    const hasOvertime = useMemo(() => {
        return Object.values(formData.employeeHours).some(hours => (Number(hours) || 0) > 8);
    }, [formData.employeeHours]);

    const addedEmployeeIds = useMemo(() => Object.keys(formData.employeeHours), [formData.employeeHours]);
    const availableEmployees = useMemo(() => employees.filter(emp => !addedEmployeeIds.includes(emp.id.toString())), [employees, addedEmployeeIds]);
    
    return (
         <div className="max-w-4xl mx-auto bg-white dark:bg-gray-800 p-6 sm:p-8 rounded-lg shadow-lg">
            <div className="flex items-center mb-6">
                <button onClick={goBack} className="p-2 mr-4 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
                    <ArrowLeft className="w-6 h-6"/>
                </button>
                <h2 className="text-2xl font-bold text-gray-800 dark:text-white">Nuevo informe</h2>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <label htmlFor="report_date" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Fecha del informe</label>
                        <input type="date" name="report_date" id="report_date" value={formData.report_date} onChange={handleChange} max={getTodaysDate()} required className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white" />
                    </div>
                     <div>
                        <label htmlFor="project_name" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Nombre del proyecto</label>
                        <select id="project_name" name="project_name" value={formData.project_name} onChange={handleChange} required disabled={dataLoading} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white">
                            {dataLoading ? <option>Cargando...</option> : projects.map(proj => <option key={proj.id} value={proj.name}>{proj.name}</option>)}
                        </select>
                    </div>
                </div>

                <div>
                    <label htmlFor="work_description" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Descripción de los trabajos realizados</label>
                    <textarea id="work_description" name="work_description" rows={4} value={formData.work_description} onChange={handleChange} required className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"></textarea>
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Horas trabajadas de los empleados</label>
                    <div className="mt-2 flex items-center gap-2">
                        <select 
                            value={selectedEmployeeToAdd} 
                            onChange={e => setSelectedEmployeeToAdd(e.target.value)}
                            className="flex-grow block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                            disabled={dataLoading || availableEmployees.length === 0}
                            aria-label="Seleccione un empleado para añadir"
                        >
                            <option value="">{dataLoading ? 'Cargando...' : (availableEmployees.length > 0 ? 'Seleccione un empleado...' : 'Todos los empleados han sido añadidos')}</option>
                            {availableEmployees.map(emp => (
                                <option key={emp.id} value={emp.id}>{emp.name}</option>
                            ))}
                        </select>
                        <button
                            type="button"
                            onClick={handleAddEmployee}
                            disabled={!selectedEmployeeToAdd}
                            className="p-2 inline-flex items-center bg-indigo-600 text-white rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
                            aria-label="Añadir empleado"
                        >
                            <Plus className="w-5 h-5"/>
                        </button>
                    </div>

                    <div className="mt-4 space-y-3">
                        {dataLoading && <div className="flex justify-center"><Spinner/></div>}
                        {!dataLoading && addedEmployeeIds.length > 0 ? (
                            <div className="space-y-4 max-h-60 overflow-y-auto pr-2 border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                                {addedEmployeeIds.map(empIdStr => {
                                    const empId = parseInt(empIdStr, 10);
                                    const emp = employees.find(e => e.id === empId);
                                    if (!emp) return null;
                                    const hours = Number(formData.employeeHours[emp.id]) || 0;
                                    return (
                                        <div key={emp.id} className={`flex items-center gap-4 p-2 rounded-md ${hours > 8 ? 'bg-yellow-50 dark:bg-yellow-900/40' : ''}`}>
                                            <label htmlFor={`hours_${emp.id}`} className="flex-grow text-sm text-gray-800 dark:text-gray-200">{emp.name}</label>
                                            <input
                                                type="number"
                                                id={`hours_${emp.id}`}
                                                value={formData.employeeHours[emp.id] || ''}
                                                onChange={e => handleHoursChange(emp.id, e.target.value)}
                                                min="0" max="24"
                                                className={`block w-24 rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 dark:bg-gray-600 dark:border-gray-500 dark:text-white text-center ${hours > 8 ? 'font-bold border-yellow-400' : ''}`}
                                                placeholder="horas"
                                            />
                                            <button 
                                                type="button"
                                                onClick={() => handleRemoveEmployee(emp.id)}
                                                className="text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 p-1"
                                                aria-label={`Eliminar a ${emp.name}`}
                                            >
                                                <Trash2 className="w-5 h-5"/>
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                             !dataLoading && <p className="text-gray-500 dark:text-gray-400 text-center py-4">Añada los empleados que trabajaron este día.</p>
                        )}
                    </div>
                     <div className={`mt-2 text-right font-bold text-lg p-2 rounded-md ${hasOvertime ? 'text-yellow-800 bg-yellow-100 dark:text-yellow-200 dark:bg-yellow-900/50' : 'text-gray-800 dark:text-gray-200'}`}>
                         Total de horas: {totalHours}
                      </div>
                </div>

                <div>
                    <label htmlFor="materials_used" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Materiales utilizados</label>
                    <textarea id="materials_used" name="materials_used" rows={2} value={formData.materials_used} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"></textarea>
                </div>
                
                 <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Fotografías</label>
                    <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 dark:border-gray-600 border-dashed rounded-md">
                        <div className="space-y-1 text-center">
                            <svg className="mx-auto h-12 w-12 text-gray-400" stroke="currentColor" fill="none" viewBox="0 0 48 48" aria-hidden="true"><path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                            <div className="flex text-sm text-gray-600 dark:text-gray-400">
                                <label htmlFor="photo_upload" className="relative cursor-pointer bg-white dark:bg-gray-700 rounded-md font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-indigo-500"><span>Subir archivos</span><input id="photo_upload" name="photo_upload" type="file" className="sr-only" multiple onChange={handleFileChange} /></label>
                                <p className="pl-1">o arrastrar y soltar</p>
                            </div>
                            <p className="text-xs text-gray-500 dark:text-gray-500">PNG, JPG, GIF hasta 10MB</p>
                        </div>
                    </div>
                     {photoPreviews.length > 0 && (
                        <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                            {photoPreviews.map((src, index) => <img key={index} src={src} alt="preview" className="w-full h-24 object-cover rounded-md" />)}
                        </div>
                     )}
                </div>

                <div>
                    <label htmlFor="issues_notes" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Problemas y observaciones</label>
                    <textarea id="issues_notes" name="issues_notes" rows={3} value={formData.issues_notes} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"></textarea>
                </div>
                
                 {feedback && (
                    <div className={`p-4 rounded-md ${feedback.type === 'success' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'}`}>
                        {feedback.message}
                    </div>
                )}


                <div className="flex justify-end">
                     <button type="submit" disabled={loading} className="inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:bg-indigo-400">
                        {loading ? <Spinner/> : <Send className="w-5 h-5 mr-2"/>}
                        Enviar informe
                    </button>
                </div>
            </form>
        </div>
    );
};


export default BrigadirPage;