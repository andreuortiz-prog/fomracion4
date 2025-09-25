
import type { Project, TrainingParameters, GeneratedOutput } from '../types';
import { TrainingFormat, TrainingLevel, Tone } from '../types';

const exampleParams: TrainingParameters = {
  durationHours: 3,
  format: TrainingFormat.VirtualSync,
  groupSize: 12,
  language: 'Español',
  industry: 'Consultoría de Gestión',
  participantProfile: 'Consultores junior y senior que necesitan mejorar sus habilidades de comunicación con clientes y dentro de sus equipos.',
  learningObjectives: 'Al final de este taller, los participantes serán capaces de:\n- Aplicar el modelo STAR para dar feedback estructurado.\n- Utilizar técnicas de escucha activa en conversaciones difíciles.\n- Adaptar su estilo de comunicación a diferentes stakeholders.',
  level: TrainingLevel.Intermediate,
  prerequisites: 'Ninguno.',
  methodology: 'Aprendizaje experiencial con role-playing y discusión en grupo.',
  interactivity: 'Alta',
  tone: Tone.Creative,
  availableTools: 'Zoom, Miro, Google Docs',
};

const exampleOutput: GeneratedOutput = {
  title: "Comunicación Efectiva: El Arte del Feedback Constructivo",
  presentation: {
    slides: [
      { title: "Bienvenida y Rompehielos", suggestedContent: "Agenda del día\nObjetivos del taller\nActividad rompehielos: 'Dos Verdades, Una Mentira'", facilitatorNotes: "Crear un ambiente de confianza. Explicar la importancia de la comunicación en la consultoría. Mantener la energía alta.", durationMinutes: 15, activity: "Rompehielos: Dos Verdades, Una Mentira" },
      { title: "Fundamentos de la Comunicación", suggestedContent: "El modelo Emisor-Receptor\nBarreras comunes (ruido, sesgos)\nComunicación verbal vs. no verbal", facilitatorNotes: "Usar analogías simples. Pedir a los participantes que compartan ejemplos de barreras que han experimentado.", durationMinutes: 20 },
      { title: "Escucha Activa: El Superpoder Oculto", suggestedContent: "Qué es y qué no es la escucha activa\Técnicas: Parafraseo, Reflejo, Preguntas abiertas", facilitatorNotes: "Realizar una demostración de mala escucha vs. buena escucha. Dividir al grupo en parejas para una práctica rápida de parafraseo.", durationMinutes: 30, activity: "Práctica de Escucha en Parejas" },
      { title: "El Modelo STAR para Feedback", suggestedContent: "S - Situación\nT - Tarea\nA - Acción\nR - Resultado", facilitatorNotes: "Explicar cada componente con un ejemplo claro y conciso. Proporcionar una plantilla en Miro para que la usen más tarde.", durationMinutes: 25 },
      { title: "Práctica de Feedback con Role-Play", suggestedContent: "Escenarios de caso:\n1. Feedback a un compañero sobre un error en un entregable.\n2. Feedback a un manager sobre la gestión del proyecto.", facilitatorNotes: "Dividir en grupos pequeños (breakout rooms). Asignar roles (quien da feedback, quien recibe, observador). Rotar los roles. Fomentar un ambiente seguro para la práctica.", durationMinutes: 45, activity: "Role-Play de Feedback en Grupos" },
      { title: "Cierre y Plan de Acción", suggestedContent: "Resumen de aprendizajes clave\nCompromisos personales: ¿Qué vas a aplicar esta semana?\nSesión de Preguntas y Respuestas", facilitatorNotes: "Pedir a cada participante que escriba un compromiso en el chat o en Miro. Agradecer la participación y la vulnerabilidad.", durationMinutes: 15 }
    ]
  },
  facilitatorGuide: {
    overview: "Este taller de 3 horas está diseñado para equipar a los consultores con las herramientas y la confianza para tener conversaciones de feedback efectivas y constructivas. A través de una combinación de teoría y práctica intensiva, los participantes aprenderán a escuchar activamente y a estructurar su comunicación para lograr resultados positivos.",
    learningObjectives: [
      "Aplicar el modelo STAR para dar feedback estructurado.",
      "Utilizar técnicas de escucha activa en conversaciones difíciles.",
      "Adaptar su estilo de comunicación a diferentes stakeholders."
    ],
    modules: [
      { title: "Módulo 1: Introducción y Fundamentos", content: "Establecer el tono del taller, alinear las expectativas y revisar los principios básicos de la comunicación.", activities: ["Actividad rompehielos para crear un ambiente seguro.", "Discusión grupal sobre los mayores desafíos de comunicación."] },
      { title: "Módulo 2: Técnicas Clave", content: "Profundizar en las dos habilidades más críticas: la escucha activa y la estructuración del feedback a través del modelo STAR.", activities: ["Ejercicio práctico de escucha activa en parejas.", "Análisis de ejemplos de feedback (buenos y malos)."] },
      { title: "Módulo 3: Aplicación Práctica", content: "El núcleo del taller. Los participantes aplicarán lo aprendido en escenarios de role-play realistas, recibiendo feedback de sus compañeros.", activities: ["Sesión de role-play intensiva en breakout rooms con escenarios predefinidos."] }
    ]
  },
  sessionPlan: {
    agenda: [
      { time: "09:00 - 09:15", activity: "Bienvenida y Rompehielos", objective: "Establecer un ambiente de confianza" },
      { time: "09:15 - 09:35", activity: "Fundamentos de la Comunicación", objective: "Alinear conceptos básicos" },
      { time: "09:35 - 10:05", activity: "Escucha Activa (Teoría y Práctica)", objective: "Desarrollar habilidad de escucha" },
      { time: "10:05 - 10:20", activity: "Pausa", objective: "Descanso y networking" },
      { time: "10:20 - 10:45", activity: "Modelo STAR de Feedback", objective: "Aprender un modelo estructurado" },
      { time: "10:45 - 11:30", activity: "Role-Play de Feedback en Grupos", objective: "Aplicar el modelo en un entorno seguro" },
      { time: "11:30 - 11:45", activity: "Cierre y Plan de Acción", objective: "Consolidar aprendizaje y fomentar la aplicación" }
    ]
  },
  materials: {
    required: ["Acceso a Zoom con breakout rooms habilitados", "Pizarra virtual (Miro o similar)", "Documento compartido (Google Docs) con los escenarios de role-play"],
    links: []
  },
  evaluation: {
    preTraining: ["En una escala del 1 al 10, ¿qué tan cómodo te sientes dando feedback difícil?", "Describe una situación reciente donde la comunicación fue un desafío para ti."],
    postTraining: ["Describe cómo usarías el modelo STAR en la situación que mencionaste antes de la formación.", "¿Cuál es la técnica de escucha activa que te parece más útil y por qué?"],
    rubric: "Evaluación basada en la participación en el role-play, la calidad del feedback dado (usando el modelo STAR) y el plan de acción personal creado."
  }
};

const exampleContent = "Contenido base sobre la importancia del feedback en el entorno laboral. Modelos de comunicación como el de Shannon-Weaver. El feedback como regalo. Barreras a la comunicación efectiva. La escucha activa como pilar fundamental. Casos prácticos de conversaciones de feedback que salieron mal y bien. Necesidad de un modelo estructurado para evitar percepciones personales.";

export const exampleProjects: Project[] = [
    {
        id: 'example_proj_1',
        title: exampleOutput.title,
        lastModified: new Date().toISOString(),
        data: exampleOutput,
        params: exampleParams,
        content: exampleContent,
    }
];
