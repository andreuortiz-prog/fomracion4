

import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Header } from './components/Header';
import { GuidedDialogue } from './components/GuidedDialogue';
import { OutputDisplay } from './components/OutputDisplay';
import { LoadingSpinner } from './components/common/LoadingSpinner';
import { ErrorDisplay } from './components/common/ErrorDisplay';
import { WelcomeScreen } from './components/WelcomeScreen';
import { Dashboard } from './components/Dashboard';
import { FeedbackModal } from './components/common/FeedbackModal';
import { MessageSquareIcon } from './components/icons/Icons';
import type { TrainingParameters, GeneratedOutput, Project } from './types';
import { generateTrainingPlan } from './services/geminiService';
import { exampleProjects } from './data/exampleProjects';

type AppState = 'dashboard' | 'editor' | 'generating' | 'error';
type SaveStatus = 'idle' | 'saving' | 'saved';

const LOCAL_STORAGE_KEY = 'training_ai_projects';

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>('dashboard');
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);

  const isInitialMount = useRef(true);
  
  // Load projects from localStorage on initial mount
  useEffect(() => {
      const savedProjects = localStorage.getItem(LOCAL_STORAGE_KEY);
      const initialProjects = savedProjects ? JSON.parse(savedProjects) : exampleProjects;
      setProjects(initialProjects);
  }, []);
  
  // Save projects to localStorage whenever they change
  useEffect(() => {
    if (isInitialMount.current) {
        isInitialMount.current = false;
        return;
    }

    setSaveStatus('saving');
    const timer = setTimeout(() => {
        if (projects.length > 0) {
            localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(projects));
        } else {
            localStorage.removeItem(LOCAL_STORAGE_KEY);
        }
        setSaveStatus('saved');
        
        const resetTimer = setTimeout(() => {
            setSaveStatus('idle');
        }, 2000);
        return () => clearTimeout(resetTimer);
    }, 500); // Debounce saving

    return () => clearTimeout(timer);
  }, [projects]);

  const handleSaveProject = (output: GeneratedOutput, params: TrainingParameters, content: string) => {
      setProjects(prevProjects => {
          const now = new Date().toISOString();
          if (activeProjectId) {
              // Update existing project
              return prevProjects.map(p => 
                  p.id === activeProjectId 
                  ? { ...p, title: output.title, lastModified: now, data: output, params, content }
                  : p
              );
          } else {
              // Create new project
              const newProject: Project = {
                  id: `proj_${Date.now()}`,
                  title: output.title,
                  lastModified: now,
                  data: output,
                  params,
                  content
              };
              setActiveProjectId(newProject.id);
              return [...prevProjects, newProject];
          }
      });
  };

  const handleGenerate = useCallback(async (params: TrainingParameters, content: string, iterationInstruction?: string) => {
    setAppState('generating');
    setError(null);
    
    const activeProject = projects.find(p => p.id === activeProjectId);
    const baseContent = activeProject?.content || content;
    const baseParams = activeProject?.params || params;

    try {
      const result = await generateTrainingPlan(baseContent, baseParams, iterationInstruction);
      handleSaveProject(result, baseParams, baseContent);
      setAppState('editor');
    } catch (err) {
      console.error(err);
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
      setError(`Error al generar el plan de formación: ${errorMessage}`);
      setAppState('error');
    }
  }, [activeProjectId, projects]);
  
  const handleSelectProject = (projectId: string) => {
      setActiveProjectId(projectId);
      setAppState('editor');
  };

  const handleCreateNewProject = () => {
      setActiveProjectId(null);
      setAppState('editor');
  };

  const handleDeleteProject = (projectId: string) => {
      if (window.confirm('¿Estás seguro de que quieres eliminar este proyecto? Esta acción no se puede deshacer.')) {
        setProjects(prev => prev.filter(p => p.id !== projectId));
        if (activeProjectId === projectId) {
            setActiveProjectId(null);
            setAppState('dashboard');
        }
      }
  };
  
  const handleDuplicateProject = (projectId: string) => {
    const projectToDuplicate = projects.find(p => p.id === projectId);
    if (!projectToDuplicate) return;

    const now = new Date().toISOString();
    const newProject: Project = {
        ...JSON.parse(JSON.stringify(projectToDuplicate)),
        id: `proj_${Date.now()}`,
        title: `${projectToDuplicate.title} (Copia)`,
        lastModified: now,
    };

    setProjects(prev => [...prev, newProject]);
  };

  const handleGoToDashboard = () => {
      setActiveProjectId(null);
      setAppState('dashboard');
  }
  
  const handleSetGeneratedOutput = (newOutput: GeneratedOutput) => {
      const activeProject = projects.find(p => p.id === activeProjectId);
      if (activeProject) {
        const now = new Date().toISOString();
        setProjects(prevProjects => 
            prevProjects.map(p => 
                p.id === activeProjectId 
                ? { ...p, data: newOutput, lastModified: now }
                : p
            )
        );
      }
  }

  const handleSubmitFeedback = async (feedback: string) => {
      console.log("Feedback recibido:", feedback);
      // Aquí se podría añadir una llamada a una API para guardar el feedback
      await new Promise(resolve => setTimeout(resolve, 1000));
  };

  const renderContent = () => {
    const activeProject = projects.find(p => p.id === activeProjectId);

    switch (appState) {
      case 'dashboard':
        return <Dashboard 
                    projects={projects} 
                    onSelectProject={handleSelectProject} 
                    onCreateNew={handleCreateNewProject}
                    onDeleteProject={handleDeleteProject}
                    onDuplicateProject={handleDuplicateProject}
                />;
      case 'editor':
        return (
            <main className="flex-grow container mx-auto p-4 md:p-6 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-4 xl:col-span-3">
                    <GuidedDialogue 
                        onGenerate={handleGenerate} 
                        isLoading={appState === 'generating'} 
                        initialParams={activeProject?.params}
                        initialContent={activeProject?.content}
                    />
                </div>
                <div className="lg:col-span-8 xl:col-span-9 bg-white rounded-xl shadow-lg border border-slate-200 min-h-[calc(100vh-200px)]">
                    {activeProject?.data ? (
                        <OutputDisplay 
                            projectTitle={activeProject.title}
                            output={activeProject.data} 
                            onRegenerate={handleGenerate} 
                            params={activeProject.params} 
                            content={activeProject.content} 
                            onOutputChange={handleSetGeneratedOutput}
                        />
                    ) : (
                        <WelcomeScreen />
                    )}
                </div>
            </main>
        );
      case 'generating':
        return <div className="flex-grow flex items-center justify-center"><LoadingSpinner message="Analizando contenido y diseñando tu formación... Este proceso puede tardar unos momentos." /></div>;
      case 'error':
        return <div className="flex-grow flex items-center justify-center"><ErrorDisplay message={error!} onRetry={() => {
            const project = projects.find(p => p.id === activeProjectId);
            if (project) {
              handleGenerate(project.params, project.content)
            } else {
              setAppState('dashboard'); // Go back to safety
            }
        }} /></div>;
      default:
        return <Dashboard 
                    projects={projects} 
                    onSelectProject={handleSelectProject} 
                    onCreateNew={handleCreateNewProject}
                    onDeleteProject={handleDeleteProject}
                    onDuplicateProject={handleDuplicateProject}
                />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Header 
        onGoToDashboard={handleGoToDashboard} 
        saveStatus={saveStatus}
        appState={appState}
      />
      {renderContent()}

      <button
        onClick={() => setIsFeedbackModalOpen(true)}
        className="fixed bottom-6 right-6 bg-blue-600 text-white rounded-full p-4 shadow-lg hover:bg-blue-700 transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 z-20"
        title="Enviar Feedback"
        aria-label="Abrir modal de feedback"
      >
        <MessageSquareIcon className="w-6 h-6" />
      </button>

      <FeedbackModal
        isOpen={isFeedbackModalOpen}
        onClose={() => setIsFeedbackModalOpen(false)}
        onSubmit={handleSubmitFeedback}
      />
    </div>
  );
};

export default App;
