
import React, { useState, useRef, useEffect } from 'react';
import type { GeneratedOutput, TrainingParameters, Slide, AgendaItem, ActivityDetail, AlternativeActivity, FacilitatorGuideModule } from '../types';
import { generateIcebreaker, generateImage, editImage, generateImagePrompts, generateActivityDetails, generateAlternativeActivities } from '../services/geminiService';
import { PresentationIcon, BookOpenIcon, ClockIcon, ClipboardListIcon, CheckCircleIcon, DownloadIcon, ChevronDownIcon, SparklesIcon, LightbulbIcon, ImageIcon, PencilIcon, DocumentTextIcon, RefreshCwIcon, BookTextIcon, PlusCircleIcon, TrashIcon } from './icons/Icons';
import { Card } from './common/Card';
import { Modal } from './common/Modal';
import { LoadingSpinner } from './common/LoadingSpinner';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import PptxGenJS from 'pptxgenjs';


interface OutputDisplayProps {
  projectTitle: string;
  output: GeneratedOutput;
  onRegenerate: (params: TrainingParameters, content: string, iterationInstruction?: string) => void;
  params: TrainingParameters;
  content: string;
  onOutputChange: (newOutput: GeneratedOutput) => void;
}

type Tab = 'presentation' | 'guide' | 'plan' | 'materials' | 'evaluation';

// Define ImageState here for state lifting
type ImageState = {
    src?: string;
    status: 'idle' | 'prompting' | 'loading' | 'editing' | 'error';
    error?: string;
    // For prompting stage
    currentPrompt: string;
    promptSuggestions: string[];
    suggestionsLoading: boolean;
};

const TabButton: React.FC<{ active: boolean; onClick: () => void; icon: React.ReactNode; label: string }> = ({ active, onClick, icon, label }) => (
    <button
        onClick={onClick}
        className={`flex items-center space-x-2 px-4 py-2 text-sm font-medium rounded-md transition-colors ${
            active
                ? 'bg-blue-100 text-blue-700'
                // eslint-disable-next-line
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-800'
        }`}
    >
        {icon}
        <span>{label}</span>
    </button>
);

export const OutputDisplay: React.FC<OutputDisplayProps> = ({ projectTitle, output, onRegenerate, params, content, onOutputChange }) => {
  const [activeTab, setActiveTab] = useState<Tab>('presentation');
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement>(null);
  const [isIcebreakerModalOpen, setIsIcebreakerModalOpen] = useState(false);
  const [icebreakerIdeas, setIcebreakerIdeas] = useState('');
  const [isGeneratingIcebreaker, setIsGeneratingIcebreaker] = useState(false);
  
  // State for images, lifted from PresentationView to be accessible by export function
  const [images, setImages] = useState<{ [key: number]: ImageState }>({});
  const [editPrompts, setEditPrompts] = useState<{ [key: number]: string }>({});

  // State for Activity Modal
  const [isActivityModalOpen, setIsActivityModalOpen] = useState(false);
  const [selectedActivity, setSelectedActivity] = useState<{ slide: Slide } | null>(null);
  const [activityDetails, setActivityDetails] = useState<ActivityDetail | null>(null);
  const [activityAlternatives, setActivityAlternatives] = useState<AlternativeActivity[]>([]);
  const [isGeneratingDetails, setIsGeneratingDetails] = useState(false);
  const [isGeneratingAlternatives, setIsGeneratingAlternatives] = useState(false);
  const [activityError, setActivityError] = useState<string | null>(null);


  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
        if (exportMenuRef.current && !exportMenuRef.current.contains(event.target as Node)) {
            setIsExportMenuOpen(false);
        }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
        document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [exportMenuRef]);

  const handleAdjustAndRegenerate = () => {
      const newDuration = prompt("Ajustar duración (horas):", params.durationHours.toString());
      if (newDuration && !isNaN(parseInt(newDuration))) {
          const updatedParams = { ...params, durationHours: parseInt(newDuration) };
          onRegenerate(updatedParams, content);
      }
  };

  const handleQuickIteration = (instruction: string) => {
    onRegenerate(params, content, instruction);
  };
  
  const handleGenerateIcebreaker = async () => {
    setIsGeneratingIcebreaker(true);
    setIcebreakerIdeas('');
    try {
        const ideas = await generateIcebreaker(output.title, params.groupSize, params.format);
        setIcebreakerIdeas(ideas);
    } catch(err) {
        const errorMessage = err instanceof Error ? err.message : 'Ocurrió un error desconocido.';
        setIcebreakerIdeas(`Error al generar ideas: ${errorMessage}`);
    } finally {
        setIsGeneratingIcebreaker(false);
    }
  };

  // Activity Modal Handlers
  const handleOpenActivityModal = (slide: Slide) => {
      setSelectedActivity({ slide });
      setIsActivityModalOpen(true);
      setActivityDetails(null);
      setActivityAlternatives([]);
      setActivityError(null);
  };

  const handleCloseActivityModal = () => {
      setIsActivityModalOpen(false);
  };

  const handleGenerateActivityDetails = async () => {
      if (!selectedActivity) return;
      setIsGeneratingDetails(true);
      setActivityError(null);
      try {
          const details = await generateActivityDetails(selectedActivity.slide.activity!, selectedActivity.slide, params);
          setActivityDetails(details);
      } catch (err) {
          setActivityError(err instanceof Error ? err.message : 'Error desconocido');
      } finally {
          setIsGeneratingDetails(false);
      }
  };

  const handleGenerateActivityAlternatives = async () => {
      if (!selectedActivity) return;
      setIsGeneratingAlternatives(true);
      setActivityError(null);
      try {
          const alternatives = await generateAlternativeActivities(selectedActivity.slide.activity!, selectedActivity.slide, params);
          setActivityAlternatives(alternatives);
      } catch (err) {
          setActivityError(err instanceof Error ? err.message : 'Error desconocido');
      } finally {
          setIsGeneratingAlternatives(false);
      }
  };
  
  // Handlers for editable content
  const handlePlanChange = (newPlan: GeneratedOutput['sessionPlan']) => {
    onOutputChange({ ...output, sessionPlan: newPlan });
  };

  const handleGuideChange = (newGuide: GeneratedOutput['facilitatorGuide']) => {
    onOutputChange({ ...output, facilitatorGuide: newGuide });
  };


  // Export Functions
  const exportFacilitatorGuideAsPDF = () => {
    const doc = new jsPDF();
    const { facilitatorGuide, title } = output;
    let y = 20;
    const margin = 15;
    const maxWidth = doc.internal.pageSize.getWidth() - margin * 2;
  
    const checkPageBreak = (currentY: number) => {
      if (currentY > 280) {
        doc.addPage();
        return 20;
      }
      return currentY;
    };
  
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text(`Guía del Facilitador: ${title}`, margin, y);
    y += 15;
  
    doc.setFontSize(14);
    doc.text('Resumen General', margin, y);
    y += 7;
    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    const overviewLines = doc.splitTextToSize(facilitatorGuide.overview, maxWidth);
    doc.text(overviewLines, margin, y);
    y += overviewLines.length * 5 + 10;
  
    y = checkPageBreak(y);
  
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Objetivos de Aprendizaje', margin, y);
    y += 7;
    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    facilitatorGuide.learningObjectives.forEach(obj => {
      y = checkPageBreak(y);
      const objectiveLines = doc.splitTextToSize(`• ${obj}`, maxWidth - 5);
      doc.text(objectiveLines, margin + 5, y);
      y += objectiveLines.length * 5 + 2;
    });
    y += 8;

    facilitatorGuide.modules.forEach((mod, index) => {
        y = checkPageBreak(y);
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.text(`Módulo ${index + 1}: ${mod.title}`, margin, y);
        y += 7;
        
        doc.setFontSize(11);
        doc.setFont('helvetica', 'normal');
        const contentLines = doc.splitTextToSize(mod.content, maxWidth);
        doc.text(contentLines, margin, y);
        y += contentLines.length * 5 + 8;
        
        y = checkPageBreak(y);

        if(mod.activities.length > 0) {
            doc.setFont('helvetica', 'bold');
            doc.text('Actividades', margin, y);
            y += 5;
            doc.setFont('helvetica', 'normal');
            mod.activities.forEach(act => {
                y = checkPageBreak(y);
                const activityLines = doc.splitTextToSize(`- ${act}`, maxWidth - 5);
                doc.text(activityLines, margin + 5, y);
                y += activityLines.length * 5 + 2;
            });
        }
        y += 10;
    });
  
    doc.save(`guia_facilitador_${title.replace(/\s/g, '_')}.pdf`);
    setIsExportMenuOpen(false);
  };
  
  const exportSessionPlanAsPDF = () => {
    const doc = new jsPDF();
    const { title, sessionPlan } = output;

    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text(`Plan de Sesión: ${title}`, 14, 20);

    autoTable(doc, {
        startY: 30,
        head: [['Hora', 'Actividad', 'Objetivo Cubierto']],
        body: sessionPlan.agenda.map(item => [item.time, item.activity, item.objective]),
        theme: 'striped',
        headStyles: { fillColor: [41, 128, 185] },
    });

    doc.save(`plan_sesion_${title.replace(/\s/g, '_')}.pdf`);
    setIsExportMenuOpen(false);
  };

  const exportPresentationAsPPTX = async () => {
    const pptx = new PptxGenJS();
    const { title, presentation } = output;

    pptx.layout = 'LAYOUT_WIDE';
    pptx.author = 'Generador de Formación AI';
    pptx.subject = title;
    pptx.title = title;

    // Title Slide
    const titleSlide = pptx.addSlide();
    titleSlide.addText(title, { x: 0.5, y: 2.5, w: '90%', h: 1.5, align: 'center', fontSize: 36, bold: true, color: '003366' });
    titleSlide.addText('Generado con IA para Consultoría', { x: 0.5, y: 4.0, w: '90%', h: 1, align: 'center', fontSize: 18, color: '333333' });

    for (const [index, slideData] of presentation.slides.entries()) {
        const slide = pptx.addSlide();

        // Slide Title
        slide.addText(slideData.title, { x: 0.5, y: 0.25, w: '90%', h: 0.75, fontSize: 24, bold: true, color: '003366' });
        
        // Speaker Notes
        const notes = `Notas del Facilitador:\n${slideData.facilitatorNotes}\n\n${slideData.activity ? `Actividad Sugerida:\n${slideData.activity}` : ''}`;
        slide.addNotes(notes.trim());
        
        const imageState = images[index];
        const hasImage = imageState && imageState.src;
        
        const contentOptions: PptxGenJS.TextPropsOptions = {
            x: 0.5,
            y: 1.2,
            w: hasImage ? '45%' : '90%', // Adjust width based on image presence
            h: 5,
            fontSize: 14,
            bullet: true,
            color: '333333'
        };
        
        if (slideData.suggestedContent) {
             slide.addText(slideData.suggestedContent, contentOptions);
        }

        if (hasImage) {
            slide.addImage({ data: imageState.src, x: 5.5, y: 1.2, w: 4, h: 3 });
        }
    }

    await pptx.writeFile({ fileName: `${title.replace(/\s/g, '_')}_presentacion.pptx` });
    setIsExportMenuOpen(false);
};

  // Image Generation Handlers (lifted from PresentationView)
    const fetchImagePromptSuggestions = (slideIndex: number, slide: Slide) => {
        setImages(prev => ({
            ...prev,
            [slideIndex]: { ...prev[slideIndex], suggestionsLoading: true }
        }));

        generateImagePrompts(slide.title, slide.facilitatorNotes)
            .then(suggestions => {
                setImages(prev => ({
                    ...prev,
                    [slideIndex]: {
                        ...prev[slideIndex],
                        promptSuggestions: suggestions,
                        suggestionsLoading: false,
                    }
                }));
            });
    }
    
    const startImageGeneration = (slideIndex: number, slide: Slide) => {
        const initialPrompt = `Una imagen de apoyo visualmente atractiva para una diapositiva de presentación titulada "${slide.title}". El estilo debe ser limpio, profesional y minimalista, adecuado para un entorno corporativo. Los conceptos clave son: ${slide.facilitatorNotes.substring(0, 150)}...`;
    
        setImages(prev => ({
            ...prev,
            [slideIndex]: {
                status: 'prompting',
                currentPrompt: initialPrompt,
                promptSuggestions: [],
                suggestionsLoading: true,
                src: prev[slideIndex]?.src, // Keep existing image if any
                error: undefined,
            }
        }));
    
        fetchImagePromptSuggestions(slideIndex, slide);
    };

    const handleGenerateImage = async (slideIndex: number, prompt: string) => {
        if (!prompt?.trim()) {
            alert("Por favor, introduce un prompt para generar la imagen.");
            return;
        }
        setImages(prev => ({ ...prev, [slideIndex]: { ...prev[slideIndex], status: 'loading' } }));

        try {
            const base64Image = await generateImage(prompt);
            setImages(prev => ({ 
                ...prev, 
                [slideIndex]: { 
                    ...prev[slideIndex],
                    status: 'idle', 
                    src: `data:image/png;base64,${base64Image}` 
                } 
            }));
        } catch (error) {
            setImages(prev => ({ 
                ...prev, 
                [slideIndex]: { 
                    ...prev[slideIndex],
                    status: 'error', 
                    error: 'Error al generar la imagen.' 
                } 
            }));
        }
    };
    
    const handleEditImage = async (slideIndex: number) => {
        const currentImage = images[slideIndex];
        const prompt = editPrompts[slideIndex];

        if (!currentImage?.src || !prompt) {
            alert("Por favor, introduce una instrucción para editar la imagen.");
            return;
        }

        setImages(prev => ({ ...prev, [slideIndex]: { ...currentImage, status: 'editing' } }));

        try {
            const editedBase64 = await editImage(currentImage.src, prompt);
            setImages(prev => ({
                ...prev,
                [slideIndex]: { ...prev[slideIndex], status: 'idle', src: `data:image/png;base64,${editedBase64}` }
            }));
            setEditPrompts(prev => ({...prev, [slideIndex]: ''}));
        } catch (error) {
            setImages(prev => ({
                ...prev,
                [slideIndex]: { ...prev[slideIndex], status: 'error', error: 'Error al editar la imagen.' }
            }));
        }
    };
    
    const handleEditPromptChange = (index: number, value: string) => {
        setEditPrompts(prev => ({ ...prev, [index]: value }));
    };

    const handlePromptTextChange = (slideIndex: number, newPrompt: string) => {
        setImages(prev => ({...prev, [slideIndex]: {...prev[slideIndex], currentPrompt: newPrompt}}));
    };

    const handleSetPromptFromSuggestion = (slideIndex: number, prompt: string) => {
        setImages(prev => ({...prev, [slideIndex]: {...prev[slideIndex], currentPrompt: prompt}}));
    };

    const handleCancelImageGeneration = (slideIndex: number) => {
        setImages(prev => ({...prev, [slideIndex]: {...prev[slideIndex], status: 'idle', error: undefined}}));
    };


  const renderContent = () => {
    const openIcebreakerModal = () => {
        setIcebreakerIdeas('');
        setIsIcebreakerModalOpen(true);
    }

    switch (activeTab) {
      case 'presentation':
        return <PresentationView 
                    slides={output.presentation.slides} 
                    images={images}
                    editPrompts={editPrompts}
                    onStartImageGeneration={startImageGeneration}
                    onGenerateImage={handleGenerateImage}
                    onEditImage={handleEditImage}
                    onEditPromptChange={handleEditPromptChange}
                    fetchImagePromptSuggestions={fetchImagePromptSuggestions}
                    onPromptTextChange={handlePromptTextChange}
                    onSetPromptFromSuggestion={handleSetPromptFromSuggestion}
                    onCancelImageGeneration={handleCancelImageGeneration}
                    onOpenActivityModal={handleOpenActivityModal}
                />;
      case 'guide':
        return <FacilitatorGuideView guide={output.facilitatorGuide} onGuideChange={handleGuideChange} onGenerateIcebreakerClick={openIcebreakerModal} />;
      case 'plan':
        return <SessionPlanView plan={output.sessionPlan} onPlanChange={handlePlanChange} />;
      case 'materials':
        return <MaterialsView materials={output.materials} />;
      case 'evaluation':
        return <EvaluationView evaluation={output.evaluation} />;
      default:
        return null;
    }
  };

  const QuickIterationButton: React.FC<{ instruction: string, children: React.ReactNode }> = ({ instruction, children }) => (
    <button 
        onClick={() => handleQuickIteration(instruction)} 
        className="flex items-center text-sm font-semibold bg-violet-100 text-violet-700 rounded-md hover:bg-violet-200 transition px-3 py-1.5"
    >
        <SparklesIcon className="w-4 h-4 mr-2" />
        {children}
    </button>
  );

  return (
    <div className="p-4 sm:p-6 lg:p-8 h-full flex flex-col">
        <div className="flex flex-col sm:flex-row justify-between sm:items-center mb-2">
            <h2 className="text-2xl font-bold text-slate-900 mb-2 sm:mb-0">{projectTitle}</h2>
            <div className="flex space-x-2">
                 <button onClick={handleAdjustAndRegenerate} className="px-4 py-2 text-sm font-semibold bg-slate-200 text-slate-700 rounded-md hover:bg-slate-300 transition">
                    Ajustar y Regenerar
                 </button>
                 <div className="relative" ref={exportMenuRef}>
                    <button 
                        onClick={() => setIsExportMenuOpen(prev => !prev)}
                        className="px-4 py-2 text-sm font-semibold bg-blue-600 text-white rounded-md hover:bg-blue-700 transition flex items-center space-x-2">
                        <DownloadIcon className="w-4 h-4" />
                        <span>Exportar</span>
                        <ChevronDownIcon className="w-4 h-4"/>
                    </button>
                    {isExportMenuOpen && (
                        <div className="absolute right-0 mt-2 w-56 rounded-md shadow-lg bg-white ring-1 ring-black ring-opacity-5 z-20">
                            <div className="py-1" role="menu" aria-orientation="vertical" aria-labelledby="options-menu">
                                <a href="#" onClick={(e) => { e.preventDefault(); exportPresentationAsPPTX(); }} className="block px-4 py-2 text-sm text-slate-700 hover:bg-slate-100" role="menuitem">
                                    Presentación (PPTX)
                                </a>
                                <a href="#" onClick={(e) => { e.preventDefault(); exportFacilitatorGuideAsPDF(); }} className="block px-4 py-2 text-sm text-slate-700 hover:bg-slate-100" role="menuitem">
                                    Guía del Facilitador (PDF)
                                </a>
                                <a href="#" onClick={(e) => { e.preventDefault(); exportSessionPlanAsPDF(); }} className="block px-4 py-2 text-sm text-slate-700 hover:bg-slate-100" role="menuitem">
                                    Plan de Sesión (PDF)
                                </a>
                            </div>
                        </div>
                    )}
                 </div>
            </div>
        </div>
        
        <div className="mb-6 bg-slate-50 border border-slate-200 rounded-lg p-3">
             <h4 className="text-sm font-semibold text-slate-600 mb-2">Iteraciones rápidas:</h4>
             <div className="flex flex-wrap gap-2">
                <QuickIterationButton instruction="Hazlo más interactivo, añade más dinámicas de grupo y encuestas.">
                    Hacer más interactivo
                </QuickIterationButton>
                <QuickIterationButton instruction="Simplifica el lenguaje y los conceptos para una audiencia principiante.">
                    Simplificar para principiantes
                </QuickIterationButton>
                <QuickIterationButton instruction="Añade más profundidad teórica y referencias a modelos de estudio.">
                    Añadir más teoría
                </QuickIterationButton>
             </div>
        </div>

        <div className="border-b border-slate-200 mb-6">
            <nav className="flex flex-wrap -mb-px space-x-1 sm:space-x-4">
                <TabButton active={activeTab === 'presentation'} onClick={() => setActiveTab('presentation')} icon={<PresentationIcon className="w-5 h-5"/>} label="Presentación"/>
                <TabButton active={activeTab === 'guide'} onClick={() => setActiveTab('guide')} icon={<BookOpenIcon className="w-5 h-5"/>} label="Guía Facilitador"/>
                <TabButton active={activeTab === 'plan'} onClick={() => setActiveTab('plan')} icon={<ClockIcon className="w-5 h-5"/>} label="Plan de Sesión"/>
                <TabButton active={activeTab === 'materials'} onClick={() => setActiveTab('materials')} icon={<ClipboardListIcon className="w-5 h-5"/>} label="Materiales"/>
                <TabButton active={activeTab === 'evaluation'} onClick={() => setActiveTab('evaluation')} icon={<CheckCircleIcon className="w-5 h-5"/>} label="Evaluación"/>
            </nav>
        </div>

      <div className="flex-grow overflow-y-auto pr-2 -mr-2">{renderContent()}</div>

      <Modal isOpen={isIcebreakerModalOpen} onClose={() => setIsIcebreakerModalOpen(false)} title="Generador de Rompehielos">
        <div className="p-6">
            {isGeneratingIcebreaker ? (
                <LoadingSpinner message="Buscando ideas creativas..." />
            ) : icebreakerIdeas ? (
                <div className="prose prose-slate max-w-none text-slate-800 whitespace-pre-wrap">
                    {icebreakerIdeas}
                </div>
            ) : (
                <div className="text-center">
                    <p className="text-slate-600 mb-6">Genera ideas de rompehielos contextuales para tu sesión basadas en el tema, formato y tamaño del grupo.</p>
                    <button 
                        onClick={handleGenerateIcebreaker}
                        className="bg-blue-600 text-white font-bold py-2 px-5 rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center mx-auto"
                    >
                         <SparklesIcon className="w-5 h-5 mr-2"/>
                         Generar Ideas
                    </button>
                </div>
            )}
        </div>
      </Modal>

      {selectedActivity && (
        <ActivityDetailModal 
            isOpen={isActivityModalOpen}
            onClose={handleCloseActivityModal}
            activityName={selectedActivity.slide.activity || 'Actividad'}
            details={activityDetails}
            alternatives={activityAlternatives}
            onGenerateDetails={handleGenerateActivityDetails}
            onGenerateAlternatives={handleGenerateActivityAlternatives}
            isGeneratingDetails={isGeneratingDetails}
            isGeneratingAlternatives={isGeneratingAlternatives}
            error={activityError}
        />
      )}

    </div>
  );
};

const AutoResizingTextarea: React.FC<React.TextareaHTMLAttributes<HTMLTextAreaElement>> = (props) => {
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        const ta = textareaRef.current;
        if (ta) {
            ta.style.height = 'auto';
            ta.style.height = `${ta.scrollHeight}px`;
        }
    }, [props.value]);

    return <textarea ref={textareaRef} {...props} className="w-full bg-transparent p-2 rounded-md focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none overflow-hidden" rows={1} />;
};

// Sub-components for each tab
interface PresentationViewProps {
    slides: Slide[];
    images: { [key: number]: ImageState };
    editPrompts: { [key: number]: string };
    onStartImageGeneration: (index: number, slide: Slide) => void;
    onGenerateImage: (index: number, prompt: string) => void;
    onEditImage: (index: number) => void;
    onEditPromptChange: (index: number, value: string) => void;
    fetchImagePromptSuggestions: (index: number, slide: Slide) => void;
    onPromptTextChange: (index: number, value: string) => void;
    onSetPromptFromSuggestion: (index: number, value: string) => void;
    onCancelImageGeneration: (index: number) => void;
    onOpenActivityModal: (slide: Slide) => void;
}


const PresentationView: React.FC<PresentationViewProps> = ({
    slides,
    images,
    editPrompts,
    onStartImageGeneration,
    onGenerateImage,
    onEditImage,
    onEditPromptChange,
    fetchImagePromptSuggestions,
    onPromptTextChange,
    onSetPromptFromSuggestion,
    onCancelImageGeneration,
    onOpenActivityModal,
}) => {
    return (
        <div className="space-y-6">
            {slides.map((slide, index) => {
                const imageState = images[index];

                return (
                <Card key={index} className="overflow-hidden">
                    <div className="p-6">
                        <div className="flex justify-between items-start gap-4">
                            <h4 className="font-bold text-xl text-slate-900">
                                <span className="text-blue-600 font-semibold mr-2">Diapositiva {index + 1}:</span>
                                {slide.title}
                            </h4>
                            <span className="text-sm font-bold bg-blue-100 text-blue-800 px-3 py-1 rounded-full whitespace-nowrap">{slide.durationMinutes} min</span>
                        </div>

                        <div className="mt-4 p-4 bg-slate-50 rounded-lg border space-y-4">
                            <p className="font-semibold text-sm text-slate-700">Imagen de Apoyo</p>
                            
                            <div className="max-w-lg mx-auto">
                                <div className="aspect-[4/3] bg-slate-200 rounded-md flex items-center justify-center relative">
                                    {(!imageState || (imageState.status === 'idle' && !imageState.src)) && (
                                        <button 
                                            onClick={() => onStartImageGeneration(index, slide)}
                                            className="flex items-center space-x-2 bg-white text-slate-700 font-semibold px-4 py-2 rounded-lg hover:bg-slate-100 transition-colors border border-slate-300 shadow-sm"
                                        >
                                            <ImageIcon className="w-5 h-5 text-blue-600" />
                                            <span>Generar Imagen</span>
                                        </button>
                                    )}
                                    {(imageState?.status === 'loading' || imageState?.status === 'editing') && (
                                        <div className="absolute inset-0 bg-slate-200/50 flex flex-col items-center justify-center z-10 rounded-md">
                                            <LoadingSpinner />
                                            <span className="text-sm font-medium text-slate-600 mt-2">
                                                {imageState?.status === 'editing' ? 'Aplicando edición...' : 'Generando imagen...'}
                                            </span>
                                        </div>
                                    )}
                                    {imageState?.src && (
                                        <img 
                                            src={imageState?.src} 
                                            alt={`Imagen para ${slide.title}`} 
                                            className={`object-cover w-full h-full rounded-md transition-opacity duration-300 ${imageState?.status === 'editing' ? 'opacity-50' : 'opacity-100'}`}
                                        />
                                    )}
                                    {imageState?.status === 'error' && !imageState.src && (
                                        <div className="text-center p-4">
                                            <p className="text-red-600 text-sm font-bold mb-2">{imageState?.error}</p>
                                            <button onClick={() => onStartImageGeneration(index, slide)} className="text-sm font-semibold bg-slate-200 text-slate-700 rounded-md hover:bg-slate-300 transition px-3 py-1.5">
                                                Reintentar
                                            </button>
                                        </div>
                                    )}
                                    {imageState?.status === 'prompting' && (
                                        <div className="text-slate-500 p-4 text-center">
                                            <ImageIcon className="w-10 h-10 mx-auto mb-2" />
                                            <p className="font-semibold">Define tu imagen a continuación</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                            
                            {imageState?.status === 'prompting' && (
                                <div className="border-t border-slate-200 pt-4">
                                    <h5 className="font-semibold text-slate-700 mb-2 text-sm">Define la imagen a generar</h5>
                                    <textarea
                                        rows={3}
                                        className="block w-full px-3 py-2 bg-white border border-slate-300 rounded-md shadow-sm placeholder-slate-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                                        placeholder="Ej: Un cerebro hecho de engranajes de reloj, estilo de arte conceptual..."
                                        value={imageState.currentPrompt}
                                        onChange={(e) => onPromptTextChange(index, e.target.value)}
                                    />
                                    <div className="mt-4">
                                        <h6 className="text-xs font-bold text-slate-500 uppercase flex items-center">
                                            Sugerencias
                                            <button onClick={() => fetchImagePromptSuggestions(index, slide)} disabled={imageState.suggestionsLoading} className="ml-2 p-1 rounded-full hover:bg-slate-200 disabled:opacity-50 disabled:cursor-wait">
                                                <RefreshCwIcon className={`w-3 h-3 text-slate-600 ${imageState.suggestionsLoading ? 'animate-spin' : ''}`} />
                                            </button>
                                        </h6>
                                        {imageState.suggestionsLoading && <p className="text-xs text-slate-500 animate-pulse mt-2">Buscando ideas creativas...</p>}
                                        {!imageState.suggestionsLoading && imageState.promptSuggestions?.length > 0 && (
                                            <div className="flex flex-wrap gap-2 mt-2">
                                                {imageState.promptSuggestions.map((p, i) => (
                                                    <button key={i} onClick={() => onSetPromptFromSuggestion(index, p)} className="text-xs bg-slate-200 text-slate-700 px-2 py-1 rounded-md hover:bg-slate-300 text-left">
                                                        {p}
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex justify-end gap-2 mt-4">
                                        <button onClick={() => onCancelImageGeneration(index)} className="px-4 py-2 text-sm font-semibold bg-slate-200 text-slate-700 rounded-md hover:bg-slate-300 transition">Cancelar</button>
                                        <button onClick={() => onGenerateImage(index, imageState.currentPrompt)} className="px-4 py-2 text-sm font-semibold bg-blue-600 text-white rounded-md hover:bg-blue-700 transition">Generar</button>
                                    </div>
                                </div>
                            )}

                             {imageState?.src && (imageState.status === 'idle' || imageState.status === 'editing' || imageState.status === 'error') && (
                                <div className="border-t border-slate-200 pt-4">
                                    <label htmlFor={`edit-prompt-${index}`} className="block text-sm font-semibold text-slate-600 mb-1">
                                        <PencilIcon className="w-4 h-4 inline-block mr-1.5 -mt-1" />
                                        Editar imagen (ej. "añade un sol", "hazlo más azul"):
                                    </label>
                                    {imageState.status === 'error' && imageState.error && (
                                        <p className="text-red-600 text-xs font-semibold mb-2">{imageState.error}</p>
                                    )}
                                    <div className="flex items-center space-x-2">
                                        <input
                                            id={`edit-prompt-${index}`}
                                            type="text"
                                            value={editPrompts[index] || ''}
                                            onChange={(e) => onEditPromptChange(index, e.target.value)}
                                            placeholder="Describe tu cambio aquí..."
                                            className="block w-full px-3 py-2 bg-white border border-slate-300 rounded-md shadow-sm placeholder-slate-400 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                                            disabled={imageState?.status === 'editing'}
                                        />
                                        <button
                                            onClick={() => onEditImage(index)}
                                            className="flex-shrink-0 px-4 py-2 bg-slate-600 text-white font-semibold rounded-lg hover:bg-slate-700 transition-colors disabled:bg-slate-400 disabled:cursor-not-allowed"
                                            disabled={imageState?.status === 'editing' || !editPrompts[index]?.trim()}
                                        >
                                            {imageState.status === 'error' ? 'Reintentar' : 'Aplicar'}
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                        
                        <div className="mt-6 space-y-4">
                             {slide.suggestedContent && (
                                 <div>
                                    <h5 className="font-semibold text-md text-slate-700 mb-2 flex items-center">
                                        <DocumentTextIcon className="w-5 h-5 mr-2 text-green-600" />
                                        Contenido Sugerido (para la diapositiva)
                                    </h5>
                                    <div className="prose prose-slate max-w-none text-slate-800 bg-green-50 p-4 rounded-md border border-green-200">
                                       <p className="whitespace-pre-wrap">{slide.suggestedContent}</p>
                                    </div>
                                </div>
                            )}

                            <div>
                                <h5 className="font-semibold text-md text-slate-700 mb-2">Notas del Facilitador</h5>
                                <div className="prose prose-slate max-w-none text-slate-800 bg-slate-50 p-4 rounded-md border border-slate-200">
                                    <p className="whitespace-pre-wrap">{slide.facilitatorNotes}</p>
                                </div>
                            </div>
                            
                            {slide.activity && (
                                 <div>
                                    <h5 className="font-semibold text-md text-slate-700 mb-2">Actividad Sugerida</h5>
                                    <div className="prose prose-slate max-w-none text-slate-800 bg-amber-50 p-4 rounded-md border border-amber-200 flex justify-between items-start">
                                       <p className="!my-0">{slide.activity}</p>
                                       <button 
                                            onClick={() => onOpenActivityModal(slide)}
                                            className="flex-shrink-0 ml-4 inline-flex items-center space-x-2 bg-white text-amber-900 font-semibold px-3 py-1.5 rounded-md hover:bg-amber-100 transition-colors border border-amber-300 shadow-sm text-sm"
                                        >
                                            <BookTextIcon className="w-4 h-4"/>
                                            <span>Ver detalles</span>
                                       </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </Card>
                );
            })}
        </div>
    );
};

const FacilitatorGuideView: React.FC<{ guide: GeneratedOutput['facilitatorGuide'], onGuideChange: (newGuide: GeneratedOutput['facilitatorGuide']) => void, onGenerateIcebreakerClick: () => void }> = ({ guide, onGuideChange, onGenerateIcebreakerClick }) => {
    
    const handleFieldChange = <T extends keyof GeneratedOutput['facilitatorGuide']>(field: T, value: GeneratedOutput['facilitatorGuide'][T]) => {
        onGuideChange({ ...guide, [field]: value });
    };

    const handleObjectiveChange = (index: number, value: string) => {
        const newObjectives = [...guide.learningObjectives];
        newObjectives[index] = value;
        onGuideChange({ ...guide, learningObjectives: newObjectives });
    };

    const handleModuleChange = (moduleIndex: number, field: keyof FacilitatorGuideModule, value: string | string[]) => {
        const newModules = [...guide.modules];
        newModules[moduleIndex] = { ...newModules[moduleIndex], [field]: value };
        onGuideChange({ ...guide, modules: newModules });
    };

    const handleActivityChange = (moduleIndex: number, activityIndex: number, value: string) => {
        const newModules = [...guide.modules];
        const newActivities = [...newModules[moduleIndex].activities];
        newActivities[activityIndex] = value;
        newModules[moduleIndex] = { ...newModules[moduleIndex], activities: newActivities };
        onGuideChange({ ...guide, modules: newModules });
    };
    
    return (
    <div className="space-y-8">
        <div>
            <h3 className="text-2xl font-bold text-slate-900 mb-3">Resumen General</h3>
            <AutoResizingTextarea
                value={guide.overview}
                onChange={(e) => handleFieldChange('overview', e.target.value)}
                className="w-full text-lg text-slate-700 bg-slate-50 p-2 rounded-md focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
        </div>
        
        <div className="my-6">
            <button 
                onClick={onGenerateIcebreakerClick}
                className="inline-flex items-center space-x-2 bg-amber-100 text-amber-800 font-semibold px-4 py-2 rounded-lg hover:bg-amber-200 transition-colors"
            >
                <LightbulbIcon className="w-5 h-5" />
                <span>¿Necesitas un rompehielos? Genera ideas aquí</span>
            </button>
        </div>


        <div>
            <h3 className="mt-10 text-2xl font-bold text-slate-900 mb-3">Objetivos de Aprendizaje</h3>
            <ul className="list-disc pl-5 space-y-2">
                {guide.learningObjectives.map((obj, i) => (
                    <li key={i}>
                        <AutoResizingTextarea
                            value={obj}
                            onChange={(e) => handleObjectiveChange(i, e.target.value)}
                            className="w-full text-lg text-slate-700 bg-transparent p-1 rounded-md focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    </li>
                ))}
            </ul>
        </div>

        {guide.modules.map((mod, i) => (
            <div key={i} className="mt-12 pt-8 border-t border-slate-200">
                <h3 className="mt-0 text-2xl font-bold text-slate-900 mb-2 flex items-center">
                    Módulo {i + 1}: 
                    <input 
                        type="text"
                        value={mod.title}
                        onChange={(e) => handleModuleChange(i, 'title', e.target.value)}
                        className="font-bold text-2xl ml-2 w-full bg-transparent p-1 rounded-md focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                </h3>
                <AutoResizingTextarea
                    value={mod.content}
                    onChange={(e) => handleModuleChange(i, 'content', e.target.value)}
                    className="w-full text-lg text-slate-700 bg-slate-50 p-2 rounded-md focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />

                {mod.activities.length > 0 && (
                    <div className="mt-4">
                        <h4 className="text-xl font-semibold text-slate-800">Actividades</h4>
                        <ul className="list-disc pl-5 space-y-1 mt-2">
                            {mod.activities.map((act, j) => (
                                <li key={j}>
                                    <AutoResizingTextarea
                                        value={act}
                                        onChange={(e) => handleActivityChange(i, j, e.target.value)}
                                        className="w-full text-lg text-slate-700 bg-transparent p-1 rounded-md focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>
        ))}
    </div>
)};

const SessionPlanView: React.FC<{ plan: GeneratedOutput['sessionPlan'], onPlanChange: (newPlan: GeneratedOutput['sessionPlan']) => void }> = ({ plan, onPlanChange }) => {

    const handleItemChange = (index: number, field: keyof AgendaItem, value: string) => {
        const newAgenda = [...plan.agenda];
        newAgenda[index] = { ...newAgenda[index], [field]: value };
        onPlanChange({ agenda: newAgenda });
    };

    return (
        <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
                <thead className="bg-slate-100">
                    <tr>
                        <th className="py-4 px-6 font-bold text-slate-700 uppercase text-sm tracking-wider border-b-2 border-slate-200 w-1/6">Hora</th>
                        <th className="py-4 px-6 font-bold text-slate-700 uppercase text-sm tracking-wider border-b-2 border-slate-200 w-2/5">Actividad</th>
                        <th className="py-4 px-6 font-bold text-slate-700 uppercase text-sm tracking-wider border-b-2 border-slate-200 w-2/5">Objetivo Cubierto</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                    {plan.agenda.map((item, index) => (
                        <tr key={index} className="even:bg-slate-50 hover:bg-blue-50 group">
                            <td className="py-2 px-3 align-top">
                                <input
                                    type="text"
                                    value={item.time}
                                    onChange={(e) => handleItemChange(index, 'time', e.target.value)}
                                    className="w-full bg-transparent p-2 rounded-md font-mono text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </td>
                            <td className="py-2 px-3 align-top">
                                <AutoResizingTextarea
                                    value={item.activity}
                                    onChange={(e) => handleItemChange(index, 'activity', e.target.value)}
                                    className="text-slate-900"
                                />
                            </td>
                            <td className="py-2 px-3 align-top">
                                 <AutoResizingTextarea
                                    value={item.objective}
                                    onChange={(e) => handleItemChange(index, 'objective', e.target.value)}
                                    className="text-slate-600"
                                />
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};

const MaterialsView: React.FC<{ materials: GeneratedOutput['materials'] }> = ({ materials }) => (
     <div className="prose prose-slate prose-lg max-w-none">
        <h3 className="!text-2xl !font-bold !text-slate-900">Materiales Requeridos</h3>
        <ul className="list-disc pl-5 space-y-1">
            {materials.required.map((mat, i) => <li key={i}>{mat}</li>)}
        </ul>
        {materials.links.length > 0 && (
            <>
                <h3 className="!mt-10 !text-2xl !font-bold !text-slate-900">Enlaces Útiles</h3>
                <ul className="list-disc pl-5 space-y-1">
                    {materials.links.map((link, i) => (
                        <li key={i}><a href={link} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">{link}</a></li>
                    ))}
                </ul>
            </>
        )}
    </div>
);

const EvaluationView: React.FC<{ evaluation: GeneratedOutput['evaluation'] }> = ({ evaluation }) => (
     <div className="prose prose-slate prose-lg max-w-none">
        <h3 className="!text-2xl !font-bold !text-slate-900">Cuestionario Pre-Formación</h3>
        <ul className="list-disc pl-5 space-y-1">
            {evaluation.preTraining.map((q, i) => <li key={i}>{q}</li>)}
        </ul>

        <h3 className="!mt-10 !text-2xl !font-bold !text-slate-900">Cuestionario Post-Formación</h3>
        <ul className="list-disc pl-5 space-y-1">
            {evaluation.postTraining.map((q, i) => <li key={i}>{q}</li>)}
        </ul>

        {evaluation.rubric && (
            <>
                <h3 className="!mt-10 !text-2xl !font-bold !text-slate-900">Rúbrica de Evaluación</h3>
                <div className="not-prose bg-slate-50 p-4 rounded-md border border-slate-200">
                    <p className="whitespace-pre-wrap font-mono text-sm text-slate-800">{evaluation.rubric}</p>
                </div>
            </>
        )}
    </div>
);

interface ActivityDetailModalProps {
    isOpen: boolean;
    onClose: () => void;
    activityName: string;
    details: ActivityDetail | null;
    alternatives: AlternativeActivity[];
    onGenerateDetails: () => void;
    onGenerateAlternatives: () => void;
    isGeneratingDetails: boolean;
    isGeneratingAlternatives: boolean;
    error: string | null;
}

const ActivityDetailModal: React.FC<ActivityDetailModalProps> = ({
    isOpen, onClose, activityName, details, alternatives, onGenerateDetails, onGenerateAlternatives, isGeneratingDetails, isGeneratingAlternatives, error
}) => {
    return (
        <Modal isOpen={isOpen} onClose={onClose} title={`Detalles de Actividad: ${activityName}`}>
            <div className="p-6 space-y-6">
                 {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative" role="alert">{error}</div>}

                {/* Details Section */}
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                    <h3 className="text-lg font-bold text-slate-800 mb-3">Plan Detallado</h3>
                    {isGeneratingDetails ? <LoadingSpinner message="Generando detalles..."/> : details ? (
                        <div className="prose prose-slate max-w-none">
                            <h4 className="!font-semibold">Objetivo:</h4>
                            <p>{details.objective}</p>
                            <h4 className="!font-semibold">Tiempo Estimado:</h4>
                            <p>{details.estimatedTime}</p>
                             {details.materials.length > 0 && <>
                                <h4 className="!font-semibold">Materiales:</h4>
                                <ul>{details.materials.map((m, i) => <li key={i}>{m}</li>)}</ul>
                             </>}
                            <h4 className="!font-semibold">Instrucciones para el Facilitador:</h4>
                            <p className="whitespace-pre-wrap">{details.instructions}</p>
                        </div>
                    ) : (
                        <div className="text-center py-4">
                            <p className="text-slate-600 mb-4">Genera un plan detallado para esta actividad.</p>
                             <button onClick={onGenerateDetails} disabled={isGeneratingDetails} className="flex items-center mx-auto space-x-2 bg-blue-600 text-white font-semibold px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:bg-slate-400">
                                <SparklesIcon className="w-5 h-5"/>
                                <span>Generar Detalles</span>
                            </button>
                        </div>
                    )}
                </div>

                {/* Alternatives Section */}
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                     <h3 className="text-lg font-bold text-slate-800 mb-3">Alternativas Creativas</h3>
                      {isGeneratingAlternatives ? <LoadingSpinner message="Buscando alternativas..."/> : alternatives.length > 0 ? (
                        <div className="space-y-4">
                            {alternatives.map((alt, i) => (
                                <div key={i} className="border-t border-slate-200 pt-3">
                                    <h4 className="font-bold text-slate-700">{alt.name}</h4>
                                    <p className="text-sm text-slate-600 mt-1">{alt.description}</p>
                                    <p className="text-xs text-slate-500 mt-2 italic"><strong>Por qué funciona:</strong> {alt.suitability}</p>
                                </div>
                            ))}
                        </div>
                    ) : (
                         <div className="text-center py-4">
                            <p className="text-slate-600 mb-4">¿No te convence esta actividad? Genera 3 ideas alternativas.</p>
                             <button onClick={onGenerateAlternatives} disabled={isGeneratingAlternatives} className="flex items-center mx-auto space-x-2 bg-violet-600 text-white font-semibold px-4 py-2 rounded-lg hover:bg-violet-700 transition-colors disabled:bg-slate-400">
                                <LightbulbIcon className="w-5 h-5"/>
                                <span>Sugerir Alternativas</span>
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </Modal>
    );
};