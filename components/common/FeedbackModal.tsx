
import React, { useState } from 'react';
import { Modal } from './Modal';
import { LoadingSpinner } from './LoadingSpinner';
import { CheckCircleIcon, MessageSquareIcon } from '../icons/Icons';

interface FeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (feedback: string) => Promise<void>;
}

export const FeedbackModal: React.FC<FeedbackModalProps> = ({ isOpen, onClose, onSubmit }) => {
  const [feedback, setFeedback] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'success'>('idle');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedback.trim()) return;

    setStatus('sending');
    await onSubmit(feedback);
    setStatus('success');
  };

  const handleClose = () => {
    onClose();
    // Reset state after a short delay to allow for closing animation
    setTimeout(() => {
        setFeedback('');
        setStatus('idle');
    }, 300);
  }

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Enviar Feedback">
      <div className="p-6">
        {status === 'success' ? (
            <div className="text-center py-10">
                <CheckCircleIcon className="w-16 h-16 text-green-500 mx-auto mb-4" />
                <h3 className="text-xl font-bold text-slate-800">¡Gracias por tu ayuda!</h3>
                <p className="text-slate-600 mt-2">Tu feedback es muy valioso para mejorar la herramienta.</p>
                <button
                    onClick={handleClose}
                    className="mt-6 bg-blue-600 text-white font-bold py-2 px-5 rounded-lg hover:bg-blue-700 transition-colors"
                >
                    Cerrar
                </button>
            </div>
        ) : status === 'sending' ? (
            <div className="min-h-[200px]">
                <LoadingSpinner message="Enviando tu feedback..." />
            </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <p className="text-slate-600 mb-4 text-sm">
                ¿Has encontrado un error, tienes alguna sugerencia o quieres compartir tu opinión? ¡Te escuchamos!
            </p>
            <textarea
              rows={6}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="Describe tu experiencia aquí..."
              className="block w-full px-3 py-2 bg-white border border-slate-300 rounded-md shadow-sm placeholder-slate-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
              required
            />
            <div className="mt-6 flex justify-end">
              <button
                type="submit"
                disabled={!feedback.trim()}
                className="flex items-center space-x-2 bg-blue-600 text-white font-bold py-2 px-5 rounded-lg hover:bg-blue-700 transition-colors disabled:bg-slate-400 disabled:cursor-not-allowed"
              >
                <MessageSquareIcon className="w-5 h-5" />
                <span>Enviar Feedback</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
};
