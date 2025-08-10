

import React, { useState } from 'react';
import type { Report } from '../types.ts';
import { Modal } from './Modal.tsx';

export const ReportDetailModal: React.FC<{ report: Report; onClose: () => void }> = ({ report, onClose }) => {
    return (
        <Modal isOpen={!!report} onClose={onClose} title={`Informe: ${report.projectName}`}>
            <div className="space-y-4 text-sm">
                <p><strong>Fecha:</strong> {new Date(report.reportDate).toLocaleDateString('es-ES', { timeZone: 'UTC' })}</p>
                <p><strong>Capataz:</strong> {report.brigadirUsername}</p>

                <div>
                    <p><strong>Horas trabajadas:</strong></p>
                    <div className="mt-2 border rounded-lg overflow-hidden dark:border-gray-600">
                        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-600">
                            <thead className="bg-gray-50 dark:bg-gray-700">
                                <tr>
                                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Empleado</th>
                                    <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Horas</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-600">
                                {report.employeeHours.map(eh => (
                                    <tr key={eh.employeeId} className={eh.hours > 8 ? 'bg-yellow-50 dark:bg-yellow-900/30' : ''}>
                                        <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-800 dark:text-gray-200">{eh.employeeName}</td>
                                        <td className={`px-4 py-2 whitespace-nowrap text-sm text-right ${eh.hours > 8 ? 'font-bold text-yellow-800 dark:text-yellow-200' : 'text-gray-500 dark:text-gray-300'}`}>{eh.hours}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                     <div className={`mt-2 p-2 rounded-md flex items-center justify-between text-base font-bold ${report.hasOvertime ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-200' : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'}`}>
                        <span>Total horas:</span>
                        <span>{report.totalHoursWorked}</span>
                     </div>
                     {report.hasOvertime && <p className="text-xs text-yellow-600 dark:text-yellow-400 mt-1 text-right">Se han detectado horas extras</p>}
                </div>

                <div>
                    <p><strong>Trabajos realizados:</strong></p>
                    <p className="p-2 bg-gray-100 dark:bg-gray-700 rounded mt-1">{report.workDescription}</p>
                </div>
                 <div>
                    <p><strong>Materiales:</strong></p>
                    <p className="p-2 bg-gray-100 dark:bg-gray-700 rounded mt-1">{report.materialsUsed || 'No especificados'}</p>
                </div>
                {report.issuesNotes && (
                    <div>
                        <p><strong>Problemas/observaciones:</strong></p>
                        <p className="p-2 bg-yellow-100 dark:bg-yellow-900/50 rounded mt-1">{report.issuesNotes}</p>
                    </div>
                )}
                <div>
                    <p><strong>Fotografías:</strong></p>
                     {report.photoURLs && report.photoURLs.length > 0 ? (
                        <div className="grid grid-cols-2 gap-4 mt-2">
                            {report.photoURLs.map((url, index) => (
                                <a key={index} href={url} target="_blank" rel="noopener noreferrer">
                                    <img src={url} alt={`report-photo-${index}`} className="rounded-lg object-cover w-full h-32 hover:opacity-80 transition-opacity" />
                                </a>
                            ))}
                        </div>
                     ) : (
                        <p className="text-gray-500 dark:text-gray-400 mt-1">No se adjuntaron fotografías.</p>
                     )}
                </div>
            </div>
        </Modal>
    );
};

export const Calendar: React.FC<{ highlightedDates: Set<string>; onDateClick: (date: Date) => void; currentDate: Date }> = ({ highlightedDates, onDateClick, currentDate }) => {
    const [displayDate, setDisplayDate] = useState(new Date(currentDate.getFullYear(), currentDate.getMonth(), 1));

    const changeMonth = (offset: number) => {
        setDisplayDate(prev => new Date(prev.getFullYear(), prev.getMonth() + offset, 1));
    };

    const daysInMonth = new Date(displayDate.getFullYear(), displayDate.getMonth() + 1, 0).getDate();
    const firstDayOfWeek = new Date(displayDate.getFullYear(), displayDate.getMonth(), 1).getDay();
    const startDayOffset = (firstDayOfWeek === 0 ? 6 : firstDayOfWeek - 1); // Monday is 0
    const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

    // Helper to compare dates without time
    const isSameDay = (d1: Date, d2: Date) => d1.toDateString() === d2.toDateString();

    return (
        <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
            <div className="flex items-center justify-between mb-4">
                <button onClick={() => changeMonth(-1)} className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-600">&lt;</button>
                <h4 className="font-semibold capitalize">{displayDate.toLocaleString('es-ES', { month: 'long', year: 'numeric' })}</h4>
                <button onClick={() => changeMonth(1)} className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-600">&gt;</button>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center text-sm">
                {['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'].map(d => <div key={d} className="font-medium text-gray-500 dark:text-gray-400">{d}</div>)}
                {Array.from({ length: startDayOffset }).map((_, i) => <div key={`empty-${i}`}></div>)}
                {days.map(day => {
                    const date = new Date(displayDate.getFullYear(), displayDate.getMonth(), day);
                    const dateString = date.toLocaleDateString('sv-SE');
                    const isHighlighted = highlightedDates.has(dateString);
                    const isSelected = isSameDay(date, currentDate);
                    return (
                        <button key={day} onClick={() => onDateClick(date)}
                            className={`w-9 h-9 flex items-center justify-center rounded-full relative transition-colors ${isSelected ? 'bg-indigo-600 text-white' : 'hover:bg-gray-200 dark:hover:bg-gray-600'}`}
                        >
                            {day}
                            {isHighlighted && <span className={`absolute bottom-1 w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-white' : 'bg-green-500'}`}></span>}
                        </button>
                    );
                })}
            </div>
        </div>
    );
};