

import React from 'react';
import type { Project } from '../types';
import { Card } from './common/Card';
import { PlusCircleIcon, PencilIcon, TrashIcon, CopyIcon } from './icons/Icons';

interface DashboardProps {
    projects: Project[];
    onSelectProject: (projectId: string) => void;
    onCreateNew: () => void;
    onDeleteProject: (projectId: string) => void;
    onDuplicateProject: (projectId: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ projects, onSelectProject, onCreateNew, onDeleteProject, onDuplicateProject }) => {
    
    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleString('es-ES', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    return (
        <div className="container mx-auto p-4 md:p-6 lg:p-8">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-3xl font-bold text-slate-800">Mis Proyectos</h2>
                <button
                    onClick={onCreateNew}
                    className="flex items-center space-x-2 bg-blue-600 text-white font-semibold px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                    <PlusCircleIcon className="w-5 h-5" />
                    <span>Nuevo Plan de Formación</span>
                </button>
            </div>
            
            {projects.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {projects.sort((a, b) => new Date(b.lastModified).getTime() - new Date(a.lastModified).getTime()).map(project => (
                        <Card key={project.id} className="flex flex-col justify-between hover:shadow-xl transition-shadow">
                            <div className="p-6">
                                <h3 className="font-bold text-lg text-slate-900 truncate mb-2">{project.title}</h3>
                                <p className="text-sm text-slate-500">
                                    Última modificación: {formatDate(project.lastModified)}
                                </p>
                            </div>
                            <div className="bg-slate-50 border-t border-slate-200 px-6 py-3 flex justify-end space-x-2">
                                 <button
                                    onClick={() => onDuplicateProject(project.id)}
                                    className="p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-100 rounded-full transition-colors"
                                    title="Duplicar proyecto"
                                >
                                    <CopyIcon className="w-5 h-5" />
                                </button>
                                <button
                                    onClick={(e) => { e.stopPropagation(); onDeleteProject(project.id); }}
                                    className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-100 rounded-full transition-colors"
                                    title="Eliminar proyecto"
                                >
                                    <TrashIcon className="w-5 h-5" />
                                </button>
                                <button
                                    onClick={() => onSelectProject(project.id)}
                                    className="flex items-center space-x-2 bg-slate-200 text-slate-700 font-semibold px-4 py-1.5 rounded-lg hover:bg-slate-300 transition-colors text-sm"
                                >
                                    <PencilIcon className="w-4 h-4" />
                                    <span>Editar</span>
                                </button>
                            </div>
                        </Card>
                    ))}
                </div>
            ) : (
                <div className="text-center py-20 border-2 border-dashed border-slate-300 rounded-xl">
                    <h3 className="text-xl font-semibold text-slate-700">No tienes proyectos todavía.</h3>
                    <p className="text-slate-500 mt-2 mb-6">¡Crea tu primer plan de formación para empezar!</p>
                    <button
                        onClick={onCreateNew}
                        className="flex items-center mx-auto space-x-2 bg-blue-600 text-white font-semibold px-5 py-2.5 rounded-lg hover:bg-blue-700 transition-colors"
                    >
                        <PlusCircleIcon className="w-5 h-5" />
                        <span>Crear Nuevo Plan</span>
                    </button>
                </div>
            )}
        </div>
    );
};