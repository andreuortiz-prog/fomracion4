

export enum TrainingFormat {
  InPerson = 'Presencial',
  VirtualSync = 'Virtual Síncrono',
  VirtualAsync = 'Virtual Asíncrono',
}

export enum TrainingLevel {
  Introductory = 'Introductorio',
  Intermediate = 'Intermedio',
  Advanced = 'Avanzado',
}

export enum Tone {
  Formal = 'Formal y corporativo',
  Creative = 'Creativo e informal',
  Technical = 'Directo y técnico',
}

export interface TrainingParameters {
  durationHours: number;
  format: TrainingFormat;
  groupSize: number;
  language: string;
  industry: string;
  participantProfile: string;
  learningObjectives: string;
  level: TrainingLevel;
  prerequisites: string;
  methodology: string;
  interactivity: string;
  tone: Tone;
  availableTools: string;
}

export interface Slide {
  title: string;
  suggestedContent?: string;
  facilitatorNotes: string;
  durationMinutes: number;
  activity?: string;
}

export interface FacilitatorGuideModule {
    title: string;
    content: string;
    activities: string[];
}

export interface AgendaItem {
    time: string;
    activity: string;
    objective: string;
}

export interface GeneratedOutput {
  title: string;
  presentation: {
    slides: Slide[];
  };
  facilitatorGuide: {
    overview: string;
    learningObjectives: string[];
    modules: FacilitatorGuideModule[];
  };
  sessionPlan: {
      agenda: AgendaItem[];
  };
  materials: {
      required: string[];
      links: string[];
  };
  evaluation: {
      preTraining: string[];
      postTraining: string[];
      rubric?: string;
  }
}

export interface ActivityDetail {
    name: string;
    objective: string;
    materials: string[];
    instructions: string;
    estimatedTime: string;
}

export interface AlternativeActivity {
    name: string;
    description: string;
    suitability: string;
}

export interface Project {
    id: string;
    title: string;
    lastModified: string;
    data: GeneratedOutput;
    params: TrainingParameters;
    content: string;
}
