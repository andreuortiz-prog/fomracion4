
import React, { useState, useEffect, useCallback } from 'react';
import * as mammoth from 'mammoth';
import { TrainingFormat, TrainingLevel, Tone, type TrainingParameters } from '../types';
import { Input, Select, Textarea } from './common/FormControls';
import { UploadIcon, TrashIcon } from './icons/Icons';
import { Card } from './common/Card';

interface GuidedDialogueProps {
  onGenerate: (params: TrainingParameters, content: string) => void;
  isLoading: boolean;
  initialParams?: TrainingParameters | null;
  initialContent?: string;
}

interface UploadedFile {
    id: string;
    file: File;
    content: string;
    status: 'processing' | 'success' | 'error';
    error?: string;
}

const defaultParams: TrainingParameters = {
  durationHours: 4,
  format: TrainingFormat.VirtualSync,
  groupSize: 15,
  language: 'Español',
  industry: 'Tecnología',
  participantProfile: 'Jefes de equipo con 1-3 años de experiencia.',
  learningObjectives: 'Al final de la sesión, los participantes serán capaces de:\n1. Aplicar el modelo de feedback STAR.\n2. Identificar 3 barreras comunes en la comunicación.\n3. Crear un plan de desarrollo para un miembro de su equipo.',
  level: TrainingLevel.Intermediate,
  prerequisites: 'Haber completado el curso de "Liderazgo 101".',
  methodology: '70-20-10 (muy práctico y experiencial)',
  interactivity: 'Alta (uso de breakout rooms, encuestas y debates)',
  tone: Tone.Formal,
  availableTools: 'Zoom, Miro, Google Docs',
};

export const GuidedDialogue: React.FC<GuidedDialogueProps> = ({ onGenerate, isLoading, initialParams, initialContent }) => {
  const [params, setParams] = useState<TrainingParameters>(initialParams || defaultParams);
  const [content, setContent] = useState<string>(initialContent || '');
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);

  useEffect(() => {
    setParams(initialParams || defaultParams);
    setContent(initialContent || '');
    // Reset files when project changes
    setUploadedFiles([]);
  }, [initialParams, initialContent]);

  const processFile = useCallback(async (file: File): Promise<{content: string, error?: string}> => {
      try {
        const fileExtension = file.name.split('.').pop()?.toLowerCase();
        let textContent = '';

        if (fileExtension === 'txt') {
            textContent = await file.text();
        } else if (fileExtension === 'docx') {
            const arrayBuffer = await file.arrayBuffer();
            const result = await mammoth.extractRawText({ arrayBuffer });
            textContent = result.value;
        } else {
            return { content: '', error: 'Tipo de archivo no soportado.'};
        }
        return { content: textContent };
      } catch (error) {
        console.error('Error procesando el archivo:', error);
        return { content: '', error: 'Error al leer el archivo.' };
      }
  }, []);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = e.target.files;
    if (!selectedFiles || selectedFiles.length === 0) return;

    // FIX: Explicitly type `file` as `File` to resolve type inference errors.
    const newFiles: UploadedFile[] = Array.from(selectedFiles).map((file: File) => ({
        id: `${file.name}-${file.lastModified}`,
        file,
        content: '',
        status: 'processing',
    }));

    setUploadedFiles(prev => [...prev, ...newFiles]);

    for (const newFile of newFiles) {
        const { content, error } = await processFile(newFile.file);
        setUploadedFiles(prev => prev.map(uf => 
            uf.id === newFile.id 
                ? { ...uf, content, status: error ? 'error' : 'success', error: error }
                : uf
        ));
    }
    
    e.target.value = ''; // Reset input
  };

  const removeFile = (id: string) => {
    setUploadedFiles(prev => prev.filter(f => f.id !== id));
  };
  
  const handleChange = <T extends keyof TrainingParameters,>(
    name: T,
    value: TrainingParameters[T]
  ) => {
    setParams(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const allContent = [
        content,
        ...uploadedFiles.filter(f => f.status === 'success').map(f => `--- Contenido de ${f.file.name} ---\n${f.content}`)
    ].filter(c => c.trim()).join('\n\n');

    if (!allContent.trim()) {
        alert("Por favor, pega o sube el contenido base para la formación.");
        return;
    }
    onGenerate(params, allContent);
  };
  
  const hasContent = content.trim().length > 0 || uploadedFiles.some(f => f.status === 'success');

  return (
    <Card>
      <div className="p-6">
        <h2 className="text-xl font-bold text-slate-800 mb-4">Define tu Formación</h2>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
               <Textarea
                label="Contenido Base"
                id="content"
                rows={8}
                placeholder="Pega aquí el contenido en bruto o sube archivos a continuación."
                value={content}
                onChange={(e) => setContent(e.target.value)}
              />
              <p className="text-xs text-slate-500 mt-1">Sube uno o más archivos (.txt, .docx) para añadir su contenido.</p>
              <div className="mt-2">
                <label htmlFor="file-upload" className="flex flex-col items-center justify-center w-full h-24 border-2 border-slate-300 border-dashed rounded-lg cursor-pointer bg-slate-50 hover:bg-slate-100">
                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                        <UploadIcon className="w-8 h-8 mb-2 text-slate-500"/>
                        <p className="text-sm text-slate-500"><span className="font-semibold">Click para subir</span> o arrastra</p>
                    </div>
                    <input id="file-upload" type="file" className="hidden" onChange={handleFileChange} multiple accept=".txt,.docx" />
                </label>
              </div>
              {uploadedFiles.length > 0 && (
                <div className="mt-4 space-y-2">
                    <h3 className="text-sm font-medium text-slate-600">Archivos Cargados:</h3>
                    {uploadedFiles.map(uf => (
                        <div key={uf.id} className="flex items-center justify-between bg-slate-100 p-2 rounded-md text-sm">
                            <span className="truncate pr-2">{uf.file.name}</span>
                            <div className="flex items-center space-x-2 flex-shrink-0">
                                {uf.status === 'processing' && <div className="w-4 h-4 border-2 border-slate-400 border-t-transparent rounded-full animate-spin"></div>}
                                {uf.status === 'success' && <span className="text-green-600 font-semibold text-xs">Listo</span>}
                                {uf.status === 'error' && <span className="text-red-600 font-semibold text-xs" title={uf.error}>Error</span>}
                                <button type="button" onClick={() => removeFile(uf.id)} className="text-slate-500 hover:text-red-600">
                                    <TrashIcon className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
              )}
          </div>
          
          <Input label="Duración (horas)" id="durationHours" type="number" value={params.durationHours} onChange={(e) => handleChange('durationHours', parseInt(e.target.value))} />
          
          <Select label="Formato" id="format" value={params.format} onChange={(e) => handleChange('format', e.target.value as TrainingFormat)}>
            {Object.values(TrainingFormat).map(f => <option key={f} value={f}>{f}</option>)}
          </Select>
          
          <Input label="Tamaño del Grupo" id="groupSize" type="number" value={params.groupSize} onChange={(e) => handleChange('groupSize', parseInt(e.target.value))} />
          
          <Input label="Idioma" id="language" type="text" value={params.language} onChange={(e) => handleChange('language', e.target.value)} />
          
          <Input label="Sector / Industria" id="industry" type="text" value={params.industry} onChange={(e) => handleChange('industry', e.target.value)} />

          <Textarea label="Perfil de Participantes" id="participantProfile" value={params.participantProfile} onChange={(e) => handleChange('participantProfile', e.target.value)} />
          
          <Textarea label="Objetivos de Aprendizaje" id="learningObjectives" rows={5} value={params.learningObjectives} onChange={(e) => handleChange('learningObjectives', e.target.value)} />

          <Select label="Nivel" id="level" value={params.level} onChange={(e) => handleChange('level', e.target.value as TrainingLevel)}>
            {Object.values(TrainingLevel).map(l => <option key={l} value={l}>{l}</option>)}
          </Select>

          <Input label="Prerrequisitos" id="prerequisites" type="text" value={params.prerequisites} onChange={(e) => handleChange('prerequisites', e.target.value)} />
          
          <Input label="Metodología (ej. ADDIE, 70-20-10)" id="methodology" type="text" value={params.methodology} onChange={(e) => handleChange('methodology', e.target.value)} />

          <Input label="Grado de Interactividad" id="interactivity" type="text" value={params.interactivity} onChange={(e) => handleChange('interactivity', e.target.value)} />

          <Select label="Tono y Estilo" id="tone" value={params.tone} onChange={(e) => handleChange('tone', e.target.value as Tone)}>
            {Object.values(Tone).map(t => <option key={t} value={t}>{t}</option>)}
          </Select>
          
          <Input label="Herramientas Disponibles (ej. Miro, Mentimeter)" id="availableTools" type="text" value={params.availableTools} onChange={(e) => handleChange('availableTools', e.target.value)} />
          
          <button type="submit" disabled={isLoading || !hasContent} className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-lg hover:bg-blue-700 transition-colors disabled:bg-slate-400 disabled:cursor-not-allowed flex items-center justify-center">
            {isLoading ? 'Generando...' : 'Generar Plan de Formación'}
          </button>
        </form>
      </div>
    </Card>
  );
};
