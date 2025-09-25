
import React from 'react';

interface BaseProps {
  id: string;
  label: string;
}

// FIX: Changed from `interface extends ...` to a type intersection `&` to resolve the conflict on the `id` property, which is optional in HTMLAttributes but required in BaseProps.
type InputProps = BaseProps & React.InputHTMLAttributes<HTMLInputElement>;

export const Input: React.FC<InputProps> = ({ id, label, ...props }) => (
  <div>
    <label htmlFor={id} className="block text-sm font-medium text-slate-700 mb-1">
      {label}
    </label>
    <input
      id={id}
      className="block w-full px-3 py-2 bg-white border border-slate-300 rounded-md shadow-sm placeholder-slate-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
      {...props}
    />
  </div>
);

// FIX: Changed from `interface extends ...` to a type intersection `&` to resolve the conflict on the `id` property.
type SelectProps = BaseProps & React.SelectHTMLAttributes<HTMLSelectElement>;

export const Select: React.FC<SelectProps> = ({ id, label, children, ...props }) => (
  <div>
    <label htmlFor={id} className="block text-sm font-medium text-slate-700 mb-1">
      {label}
    </label>
    <select
      id={id}
      className="block w-full px-3 py-2 bg-white border border-slate-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
      {...props}
    >
      {children}
    </select>
  </div>
);

// FIX: Changed from `interface extends ...` to a type intersection `&` to resolve the conflict on the `id` property.
type TextareaProps = BaseProps & React.TextareaHTMLAttributes<HTMLTextAreaElement>;

export const Textarea: React.FC<TextareaProps> = ({ id, label, ...props }) => (
  <div>
    <label htmlFor={id} className="block text-sm font-medium text-slate-700 mb-1">
      {label}
    </label>
    <textarea
      id={id}
      rows={3}
      className="block w-full px-3 py-2 bg-white border border-slate-300 rounded-md shadow-sm placeholder-slate-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
      {...props}
    />
  </div>
);
