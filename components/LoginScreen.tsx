
import React, { useState } from 'react';
import { Card } from './common/Card';
import { SparklesIcon } from './icons/Icons';

interface LoginScreenProps {
    onLogin: (username: string) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLogin }) => {
    const [username, setUsername] = useState('designer');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (username.trim()) {
            onLogin(username.trim());
        }
    };

    return (
        <div className="flex items-center justify-center min-h-screen bg-slate-100">
            <div className="w-full max-w-md p-4">
                <div className="text-center mb-8">
                    <SparklesIcon className="w-12 h-12 text-blue-600 mx-auto" />
                    <h1 className="text-3xl font-bold text-slate-800 mt-2">
                        Generador de Formación AI
                    </h1>
                     <p className="text-slate-600 mt-2">Inicia sesión para acceder a tus proyectos.</p>
                </div>
                <Card>
                    <form onSubmit={handleSubmit} className="p-8 space-y-6">
                        <div>
                            <label htmlFor="username" className="block text-sm font-medium text-slate-700 mb-1">
                                Nombre de Usuario
                            </label>
                            <input
                                id="username"
                                type="text"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                className="block w-full px-3 py-2 bg-white border border-slate-300 rounded-md shadow-sm placeholder-slate-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                                placeholder="Escribe tu nombre de usuario"
                            />
                        </div>
                        <div>
                            <label htmlFor="password" aria-disabled="true" className="block text-sm font-medium text-slate-400 mb-1">
                                Contraseña (deshabilitado para demo)
                            </label>
                             <input
                                id="password"
                                type="password"
                                disabled
                                className="block w-full px-3 py-2 bg-slate-100 border border-slate-300 rounded-md shadow-sm sm:text-sm cursor-not-allowed"
                                placeholder="********"
                            />
                        </div>
                        <button
                            type="submit"
                            className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-lg hover:bg-blue-700 transition-colors disabled:bg-slate-400"
                            disabled={!username.trim()}
                        >
                            Iniciar Sesión
                        </button>
                    </form>
                </Card>
            </div>
        </div>
    );
};
