
import React from 'react';
import { AlertTriangleIcon } from '../icons/Icons';

interface ErrorDisplayProps {
  message: string;
  onRetry: () => void;
}

export const ErrorDisplay: React.FC<ErrorDisplayProps> = ({ message, onRetry }) => {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center p-8 text-red-600">
      <AlertTriangleIcon className="w-16 h-16 mb-4" />
      <h3 className="text-2xl font-bold mb-2">¡Ups! Algo salió mal</h3>
      <p className="max-w-md mb-6 bg-red-50 text-red-800 p-4 rounded-md border border-red-200">{message}</p>
      <button
        onClick={onRetry}
        className="bg-red-600 text-white font-semibold px-6 py-2 rounded-lg hover:bg-red-700 transition-colors"
      >
        Intentar de Nuevo
      </button>
    </div>
  );
};
