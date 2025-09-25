import { GoogleGenAI, Type, Modality } from "@google/genai";
import type { TrainingParameters, GeneratedOutput, TrainingFormat, Slide, ActivityDetail, AlternativeActivity } from '../types';

// FIX: Switched from `import.meta.env.VITE_API_KEY` to `process.env.API_KEY` to align with coding guidelines and fix the TypeScript error.
const apiKey = process.env.API_KEY;
if (!apiKey) {
  throw new Error("The API_KEY environment variable is not set. Please ensure it is configured in your environment.");
}
const ai = new GoogleGenAI({ apiKey });

const responseSchema = {
    type: Type.OBJECT,
    properties: {
        title: { type: Type.STRING },
        presentation: {
            type: Type.OBJECT,
            properties: {
                slides: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            title: { type: Type.STRING },
                            suggestedContent: { type: Type.STRING },
                            facilitatorNotes: { type: Type.STRING },
                            durationMinutes: { type: Type.INTEGER },
                            activity: { type: Type.STRING },
                        },
                         required: ['title', 'facilitatorNotes', 'durationMinutes']
                    },
                },
            },
            required: ['slides']
        },
        facilitatorGuide: {
            type: Type.OBJECT,
            properties: {
                overview: { type: Type.STRING },
                learningObjectives: { type: Type.ARRAY, items: { type: Type.STRING } },
                modules: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            title: { type: Type.STRING },
                            content: { type: Type.STRING },
                            activities: { type: Type.ARRAY, items: { type: Type.STRING } },
                        },
                        required: ['title', 'content', 'activities']
                    }
                }
            },
            required: ['overview', 'learningObjectives', 'modules']
        },
        sessionPlan: {
            type: Type.OBJECT,
            properties: {
                agenda: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            time: { type: Type.STRING },
                            activity: { type: Type.STRING },
                            objective: { type: Type.STRING },
                        },
                        required: ['time', 'activity', 'objective']
                    }
                }
            },
            required: ['agenda']
        },
        materials: {
            type: Type.OBJECT,
            properties: {
                required: { type: Type.ARRAY, items: { type: Type.STRING } },
                links: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ['required', 'links']
        },
        evaluation: {
            type: Type.OBJECT,
            properties: {
                preTraining: { type: Type.ARRAY, items: { type: Type.STRING } },
                postTraining: { type: Type.ARRAY, items: { type: Type.STRING } },
                rubric: { type: Type.STRING },
            },
            required: ['preTraining', 'postTraining']
        },
    },
     required: ['title', 'presentation', 'facilitatorGuide', 'sessionPlan', 'materials', 'evaluation']
};


const buildPrompt = (content: string, params: TrainingParameters, iterationInstruction?: string): string => {
  let baseInstructions = `
Eres un diseñador instruccional experto y un facilitador corporativo de clase mundial.
Tu tarea es crear un paquete de formación completo y profesional basado en el contenido en bruto y los parámetros específicos proporcionados.

**CONTENIDO EN BRUTO:**
---
${content}
---

**PARÁMETROS DE LA FORMACIÓN:**
---
${JSON.stringify(params, null, 2)}
---

**INSTRUCCIONES GENERALES:**
Analiza a fondo el contenido y los parámetros. Genera un plan de formación integral que siga estas directrices al pie de la letra.
El resultado DEBE ser un único objeto JSON que se ajuste estrictamente al esquema proporcionado. No incluyas texto o explicaciones fuera del objeto JSON.

1.  **Título de la Formación:** Crea un título conciso y atractivo.
2.  **Presentación (Esquema de Diapositivas):**
    *   Diseña un esquema diapositiva por diapositiva.
    *   Cada diapositiva debe tener un título claro, una duración estimada en minutos y, si aplica, una actividad sugerida.
    *   Para cada diapositiva, proporciona 'suggestedContent', que es el texto o los puntos clave que deberían aparecer visualmente en la propia diapositiva (en formato de viñetas concisas si es posible).
    *   Además, proporciona 'facilitatorNotes', que son las notas para el orador (puntos clave a expandir, preguntas para la audiencia, transiciones). Esto es diferente y complementario al 'suggestedContent'.
    *   Comienza con una agenda y objetivos, y finaliza con un resumen y sesión de preguntas y respuestas.
    *   La suma de las duraciones de las diapositivas debe aproximarse a la duración total solicitada.
3.  **Guía del Facilitador:**
    *   Escribe una guía detallada. Incluye un resumen general, los objetivos de aprendizaje enumerados y módulos detallados.
    *   Cada módulo debe describir el contenido a cubrir, las instrucciones para las actividades y preguntas clave para fomentar la participación.
4.  **Plan de Sesión (Agenda):**
    *   Crea una agenda detallada con horarios (p. ej., 09:00-09:15).
    *   Cada punto de la agenda debe describir la actividad y el objetivo que cubre.
5.  **Materiales y Actividades:**
    *   Enumera todos los materiales necesarios (p. ej., rotafolios, acceso a Miro, proyector).
    *   Proporciona descripciones detalladas de todas las actividades sugeridas (rompehielos, estudios de caso, rol-plays, etc.).
6.  **Evaluación:**
    *   Propón métodos de evaluación para medir el logro de los objetivos de aprendizaje. Incluye preguntas para antes y después de la formación y, opcionalmente, una rúbrica simple si es relevante.

**CRITERIOS DE CALIDAD:**
*   **Coherencia:** El plan debe ser coherente y lógicamente secuenciado.
*   **Relevancia:** Todas las actividades y contenidos deben estar alineados con los objetivos de aprendizaje.
*   **Duración:** El tiempo total debe estar dentro de un margen del ±10% de la duración solicitada.
*   **Tono:** Adopta un tono "${params.tone}" en todo el contenido generado.
*   **Idioma:** Todo el contenido generado debe estar en el idioma especificado: "${params.language}".
`;

  if (iterationInstruction) {
    return `
**INSTRUCCIÓN PRIORITARIA DE ITERACIÓN:** ${iterationInstruction}

Basado en esta instrucción, ajusta y vuelve a generar el plan de formación. El objetivo es refinar el plan anterior. Vuelve a generar el paquete completo con los cambios solicitados, manteniendo los mismos parámetros y contenido base a menos que la instrucción especifique lo contrario.

--- CONTEXTO ORIGINAL PARA LA GENERACIÓN ---
${baseInstructions}
    `;
  }

  return baseInstructions;
};

export const generateTrainingPlan = async (
  content: string,
  params: TrainingParameters,
  iterationInstruction?: string
): Promise<GeneratedOutput> => {
  const prompt = buildPrompt(content, params, iterationInstruction);
  
  try {
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
            responseMimeType: 'application/json',
            responseSchema: responseSchema,
            temperature: 0.7,
        },
    });

    const jsonText = response.text.trim();
    // A veces, el JSON puede estar envuelto en markdown ```json ... ```
    const cleanedJsonText = jsonText.replace(/^```json\s*|```$/g, '');
    
    return JSON.parse(cleanedJsonText) as GeneratedOutput;

  } catch (error) {
    console.error("Error al llamar a la API de Gemini:", error);
    throw new Error("No se pudo generar el plan de formación. Revisa la consola para más detalles.");
  }
};

export const generateIcebreaker = async (
    topic: string,
    groupSize: number,
    format: TrainingFormat
): Promise<string> => {
    const prompt = `
Eres un facilitador experto y creativo. Tu tarea es generar ideas de rompehielos.

**Contexto de la Formación:**
*   **Tema:** ${topic}
*   **Tamaño del Grupo:** ${groupSize} personas
*   **Formato:** ${format}

**Instrucción:**
Sugiere 3 actividades rompehielos (icebreakers) originales y efectivas para este contexto.
Para cada idea, proporciona:
1.  Un nombre para la actividad.
2.  Una descripción clara de 2-3 frases sobre cómo llevarla a cabo.
3.  Por qué es adecuada para el tema y el formato.

La respuesta debe estar en español y formateada de manera clara y legible.
    `;
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
        });
        return response.text;
    } catch (error) {
        console.error("Error al generar ideas de rompehielos:", error);
        throw new Error("No se pudieron generar las ideas para el rompehielos.");
    }
};

export const generateImage = async (prompt: string): Promise<string> => {
    try {
        const response = await ai.models.generateImages({
            model: 'imagen-4.0-generate-001',
            prompt: prompt,
            config: {
              numberOfImages: 1,
            },
        });
        const base64ImageBytes = response.generatedImages[0].image.imageBytes;
        return base64ImageBytes;
    } catch (error) {
        console.error("Error al generar la imagen:", error);
        throw new Error("No se pudo generar la imagen.");
    }
};

export const editImage = async (base64ImageData: string, prompt: string): Promise<string> => {
    try {
        const pureBase64 = base64ImageData.split(',').pop() || '';

        const imagePart = {
            inlineData: {
                data: pureBase64,
                mimeType: 'image/png',
            },
        };

        const textPart = {
            text: prompt,
        };

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image-preview',
            contents: {
                parts: [imagePart, textPart],
            },
            config: {
                responseModalities: [Modality.IMAGE, Modality.TEXT],
            },
        });

        for (const part of response.candidates[0].content.parts) {
            if (part.inlineData && part.inlineData.mimeType.startsWith('image/')) {
                return part.inlineData.data;
            }
        }

        throw new Error("El modelo no devolvió una imagen editada.");

    } catch (error) {
        console.error("Error al editar la imagen:", error);
        throw new Error("No se pudo editar la imagen.");
    }
};

const imagePromptsSchema = {
    type: Type.OBJECT,
    properties: {
        prompts: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "An array of 3 distinct and creative image prompts."
        }
    },
    required: ['prompts']
};

export const generateImagePrompts = async (slideTitle: string, slideContent: string): Promise<string[]> => {
    const prompt = `
Eres un director de arte creativo y experto en IA. Tu tarea es generar ideas de prompts para un modelo de generación de imágenes.

**Contexto de la Diapositiva:**
*   **Título:** ${slideTitle}
*   **Contenido / Notas:** ${slideContent.substring(0, 300)}...

**Instrucción:**
Genera 3 prompts de imagen creativos y visualmente distintos para este contexto. Los prompts deben ser concisos, descriptivos e inspiradores. Describe tanto el sujeto como el estilo visual deseado (ej. "fotografía minimalista", "ilustración de acuarela", "arte conceptual ciberpunk").
La respuesta debe ser un objeto JSON que se ajuste al esquema proporcionado y estar en español.

Ejemplos de buenos prompts:
- "Un diagrama de Venn abstracto con colores pastel que representa la intersección de la tecnología y la creatividad, estilo de diseño plano."
- "Fotografía de un equipo diverso colaborando enérgicamente alrededor de una pizarra digital iluminada en una oficina moderna."
- "Una ilustración isométrica de una ruta de crecimiento desde una pequeña semilla hasta un árbol frondoso, simbolizando el desarrollo profesional."
    `;
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                responseMimeType: 'application/json',
                responseSchema: imagePromptsSchema,
            },
        });
        const jsonText = response.text.trim().replace(/^```json\s*|```$/g, '');
        const result = JSON.parse(jsonText);
        return result.prompts || [];
    } catch (error) {
        console.error("Error al generar prompts de imagen:", error);
        return [
            `Una ilustración conceptual sobre "${slideTitle}"`,
            `Una fotografía profesional relacionada con "${slideTitle}"`,
            `Un icono minimalista que simbolice "${slideTitle}"`
        ];
    }
};

const activityDetailSchema = {
    type: Type.OBJECT,
    properties: {
        name: { type: Type.STRING },
        objective: { type: Type.STRING },
        materials: { type: Type.ARRAY, items: { type: Type.STRING } },
        instructions: { type: Type.STRING, description: "Instrucciones detalladas paso a paso para el facilitador, en formato de texto con saltos de línea." },
        estimatedTime: { type: Type.STRING },
    },
    required: ['name', 'objective', 'materials', 'instructions', 'estimatedTime']
};

export const generateActivityDetails = async (activity: Slide['activity'], slide: Slide, params: TrainingParameters): Promise<ActivityDetail> => {
    const prompt = `
Eres un diseñador instruccional experto. Tu tarea es detallar una actividad de formación.

**Contexto de la Formación:**
*   **Tema de la Diapositiva:** "${slide.title}"
*   **Notas del Facilitador:** "${slide.facilitatorNotes}"
*   **Perfil del Participante:** "${params.participantProfile}"
*   **Formato:** "${params.format}"
*   **Tamaño del Grupo:** ${params.groupSize} personas

**Actividad a Detallar:** "${activity}"

**Instrucción:**
Desarrolla esta actividad en un plan completo para el facilitador. Proporciona una respuesta en JSON que se ajuste al esquema.
- **name:** Mantén o mejora ligeramente el nombre de la actividad.
- **objective:** Describe el objetivo de aprendizaje específico de esta actividad en una frase.
- **materials:** Enumera los materiales necesarios (p. ej., "Pizarra virtual (Miro)", "Notas adhesivas virtuales", "Cronómetro"). Si no se necesita nada, devuelve un array vacío.
- **instructions:** Proporciona instrucciones claras y secuenciales (paso a paso) para el facilitador. Sé detallado y práctico. Usa \\n para los saltos de línea.
- **estimatedTime:** Indica un tiempo estimado realista (p. ej., "15-20 minutos").
`;
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                responseMimeType: 'application/json',
                responseSchema: activityDetailSchema,
            },
        });
        const jsonText = response.text.trim().replace(/^```json\s*|```$/g, '');
        return JSON.parse(jsonText) as ActivityDetail;
    } catch (error) {
        console.error("Error al generar detalles de la actividad:", error);
        throw new Error("No se pudieron generar los detalles de la actividad.");
    }
};

const alternativeActivitiesSchema = {
    type: Type.ARRAY,
    items: {
        type: Type.OBJECT,
        properties: {
            name: { type: Type.STRING },
            description: { type: Type.STRING, description: "Una breve descripción de la actividad alternativa." },
            suitability: { type: Type.STRING, description: "Por qué esta alternativa es adecuada para el contexto de la diapositiva." },
        },
        required: ['name', 'description', 'suitability']
    }
};

export const generateAlternativeActivities = async (activity: Slide['activity'], slide: Slide, params: TrainingParameters): Promise<AlternativeActivity[]> => {
     const prompt = `
Eres un facilitador y diseñador instruccional altamente creativo.

**Contexto de la Formación:**
*   **Tema de la Diapositiva:** "${slide.title}"
*   **Notas del Facilitador:** "${slide.facilitatorNotes}"
*   **Actividad Original Propuesta:** "${activity}"
*   **Perfil del Participante:** "${params.participantProfile}"
*   **Formato:** "${params.format}"
*   **Tamaño del Grupo:** ${params.groupSize} personas

**Instrucción:**
Genera 3 alternativas creativas y distintas a la "Actividad Original Propuesta". Las alternativas deben ser relevantes para el contexto de la diapositiva y los parámetros de la formación.
La respuesta debe ser un array de objetos JSON que se ajuste al esquema proporcionado.
`;
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                responseMimeType: 'application/json',
                responseSchema: alternativeActivitiesSchema,
            },
        });
        const jsonText = response.text.trim().replace(/^```json\s*|```$/g, '');
        return JSON.parse(jsonText) as AlternativeActivity[];
    } catch (error) {
        console.error("Error al generar actividades alternativas:", error);
        throw new Error("No se pudieron generar las actividades alternativas.");
    }
};
