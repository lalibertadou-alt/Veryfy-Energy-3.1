
import React from 'react';

interface IconCardProps {
    icon: React.ReactNode;
    title: string;
    description: string;
    onClick: () => void;
}

export const IconCard: React.FC<IconCardProps> = ({ icon, title, description, onClick }) => (
    <div onClick={onClick} className="group bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md hover:shadow-xl hover:bg-indigo-50 dark:hover:bg-gray-700 cursor-pointer transition-all flex items-center space-x-4">
        <div className="bg-indigo-100 dark:bg-indigo-900 p-4 rounded-full">
             <span className="h-8 w-8 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">{icon}</span>
        </div>
        <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{title}</h3>
            <p className="text-gray-500 dark:text-gray-400">{description}</p>
        </div>
    </div>
);
