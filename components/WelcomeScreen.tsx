
import React from 'react';
import { SparklesIcon, DocumentTextIcon, UserGroupIcon, PresentationChartBarIcon } from './icons/Icons';

export const WelcomeScreen: React.FC = () => {
    return (
        <div className="flex flex-col items-center justify-center h-full text-center p-8">
            <SparklesIcon className="w-16 h-16 text-blue-500 mb-4" />
            <h2 className="text-3xl font-bold text-slate-800 mb-2">Bienvenido al Generador de Formación AI</h2>
            <p className="max-w-2xl text-slate-600 mb-8">
                Transforma tu contenido en bruto en experiencias de aprendizaje completas. Simplemente proporciona tus materiales y define los parámetros en el panel de la izquierda para comenzar.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl w-full">
                <div className="bg-slate-50 p-6 rounded-lg border border-slate-200">
                    <DocumentTextIcon className="w-10 h-10 mx-auto text-blue-500 mb-3" />
                    <h3 className="font-semibold text-slate-800">1. Aporta Contenido</h3>
                    <p className="text-sm text-slate-600">Pega tus notas, guiones o enlaces.</p>
                </div>
                <div className="bg-slate-50 p-6 rounded-lg border border-slate-200">
                    <UserGroupIcon className="w-10 h-10 mx-auto text-blue-500 mb-3" />
                    <h3 className="font-semibold text-slate-800">2. Define Parámetros</h3>
                    <p className="text-sm text-slate-600">Ajusta la duración, audiencia y objetivos.</p>
                </div>
                <div className="bg-slate-50 p-6 rounded-lg border border-slate-200">
                    <PresentationChartBarIcon className="w-10 h-10 mx-auto text-blue-500 mb-3" />
                    <h3 className="font-semibold text-slate-800">3. Genera Materiales</h3>
                    <p className="text-sm text-slate-600">Obtén diapositivas, guías y planes al instante.</p>
                </div>
            </div>
        </div>
    );
};
