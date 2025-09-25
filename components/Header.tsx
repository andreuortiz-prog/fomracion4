

import React from 'react';
import { SparklesIcon, LayoutDashboardIcon, CheckIcon } from './icons/Icons';

type SaveStatus = 'idle' | 'saving' | 'saved';

interface HeaderProps {
    onGoToDashboard: () => void;
    saveStatus: SaveStatus;
    appState: string;
}

const SaveStatusIndicator: React.FC<{ status: SaveStatus }> = ({ status }) => {
    if (status === 'idle') return null;

    return (
        <div className="flex items-center text-sm text-slate-500 transition-opacity duration-300">
            {status === 'saving' && (
                <>
                    <div className="w-4 h-4 border-2 border-slate-400 border-t-transparent rounded-full animate-spin mr-2"></div>
                    <span>Guardando...</span>
                </>
            )}
            {status === 'saved' && (
                <>
                    <CheckIcon className="w-4 h-4 text-green-500 mr-1.5" />
                    <span className="font-medium text-slate-600">Guardado</span>
                </>
            )}
        </div>
    );
};

export const Header: React.FC<HeaderProps> = ({ onGoToDashboard, saveStatus, appState }) => {
  return (
    <header className="bg-white shadow-md sticky top-0 z-10 border-b border-slate-200">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center py-4">
          <div className="flex items-center space-x-3">
            <SparklesIcon className="w-8 h-8 text-blue-600" />
            <h1 className="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight">
              Generador de Formación AI
            </h1>
          </div>
          <div className="flex items-center space-x-4">
              <div className="hidden sm:block">
                {appState === 'editor' && <SaveStatusIndicator status={saveStatus} />}
              </div>
               <button
                  onClick={onGoToDashboard}
                  className="flex items-center space-x-2 bg-slate-100 text-slate-700 font-semibold px-4 py-2 rounded-lg hover:bg-slate-200 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-slate-500">
                  <LayoutDashboardIcon className="w-5 h-5" />
                  <span>Panel</span>
               </button>
          </div>
        </div>
      </div>
    </header>
  );
};
