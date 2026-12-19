import { GoogleGenAI } from '@google/genai';

const MODEL_NAME = 'gemini-helium';

export class GeminiServiceError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 502, code = 'GEMINI_ERROR') {
    super(message);
    this.name = 'GeminiServiceError';
    this.status = status;
    this.code = code;
  }
}

let cachedClient: GoogleGenAI | null = null;
let cachedKey: string | undefined;

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new GeminiServiceError(
      'Gemini API key is not configured on the server. Please add GEMINI_API_KEY in Settings > Secrets and try again.',
      503,
      'API_KEY_MISSING'
    );
  }
  if (!cachedClient || cachedKey !== apiKey) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    cachedKey = apiKey;
  }
  return cachedClient;
}

function handleGeminiError(err: unknown): never {
  if (err instanceof GeminiServiceError) {
    throw err;
  }
  const message = err instanceof Error ? err.message : String(err);
  const lower = message.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403') || lower.includes('401')) {
    throw new GeminiServiceError(
      'The configured Gemini API key was rejected. Please verify GEMINI_API_KEY in Settings > Secrets.',
      403,
      'API_KEY_INVALID'
    );
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    throw new GeminiServiceError(
      'Gemini API quota or rate limit exceeded. Please wait briefly or check billing settings in Settings > Secrets.',
      429,
      'RATE_LIMITED'
    );
  }
  if (lower.includes('not_found') || lower.includes('404')) {
    throw new GeminiServiceError(
      'The configured Gemini model could not be reached. Please try again later.',
      502,
      'MODEL_NOT_FOUND'
    );
  }
  throw new GeminiServiceError(
    'Unable to complete the AI request right now. Please try again in a moment.',
    502,
    'UPSTREAM_ERROR'
  );
}

function parseJsonResponse<T>(rawText: string | undefined, context: string): T {
  const cleaned = (rawText ?? '')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  if (!cleaned) {
    throw new GeminiServiceError(
      `Gemini returned an empty response while generating ${context}. Please retry.`,
      502,
      'EMPTY_RESPONSE'
    );
  }

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    throw new GeminiServiceError(
      `Could not parse the structured AI output for ${context}. Please retry.`,
      502,
      'INVALID_JSON'
    );
  }
}

export interface ChatMessageInput {
  role: 'user' | 'assistant';
  content: string;
}

export async function generateChatResponse(
  history: ChatMessageInput[],
  studentContext: { academicLevel: string; fullName: string }
): Promise<string> {
  const ai = getClient();

  const recent = history.slice(-14);
  const inputBlocks = recent.map((msg) =>
    msg.role === 'user'
      ? { type: 'user_input' as const, content: [{ type: 'text' as const, text: msg.content }] }
      : { type: 'model_output' as const, content: [{ type: 'text' as const, text: msg.content }] }
  );

  try {
    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: inputBlocks,
      system_instruction:
        `You are the AI Smart Learning Assistant, a rigorous and supportive academic tutor helping ${studentContext.fullName} (${studentContext.academicLevel} level). ` +
        `Provide accurate, well-structured explanations with clear headings, step-by-step reasoning, practical examples, and concise markdown code blocks when relevant. ` +
        `If a question is ambiguous, ask one brief clarifying follow-up question after giving a helpful answer. Never fabricate citations.`,
      store: false,
    });

    const text = interaction.output_text?.trim();
    if (!text) {
      throw new GeminiServiceError('The AI tutor returned an empty response. Please try again.', 502, 'EMPTY_RESPONSE');
    }
    return text;
  } catch (err) {
    handleGeminiError(err);
  }
}

export interface TopicExplanationResult {
  overview: string;
  detailedExplanation: string;
  importantConcepts: Array<{ title: string; description: string }>;
  practicalExamples: Array<{ title: string; explanation: string }>;
  keyTakeaways: string[];
  revisionNotes: string[];
  faqs: Array<{ question: string; answer: string }>;
}

export async function generateTopicExplanation(
  topic: string,
  subject: string,
  level: 'Beginner' | 'Intermediate' | 'Advanced'
): Promise<TopicExplanationResult> {
  const ai = getClient();

  const prompt =
    `Create a structured academic explanation for the topic "${topic}" in the subject "${subject}" calibrated strictly to the ${level} level. ` +
    `Include a concise overview, a clear multi-paragraph detailed explanation, 4-5 important concepts, 2-3 concrete practical examples, ` +
    `4-6 key takeaways, crisp bulleted revision notes, and 3-4 frequently asked questions with direct answers.`;

  try {
    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: prompt,
      system_instruction:
        'You are an expert university educator. Produce accurate, structured educational content strictly matching the requested JSON schema.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            overview: { type: 'string' },
            detailedExplanation: { type: 'string' },
            importantConcepts: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  description: { type: 'string' },
                },
                required: ['title', 'description'],
              },
            },
            practicalExamples: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  explanation: { type: 'string' },
                },
                required: ['title', 'explanation'],
              },
            },
            keyTakeaways: { type: 'array', items: { type: 'string' } },
            revisionNotes: { type: 'array', items: { type: 'string' } },
            faqs: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  question: { type: 'string' },
                  answer: { type: 'string' },
                },
                required: ['question', 'answer'],
              },
            },
          },
          required: [
            'overview',
            'detailedExplanation',
            'importantConcepts',
            'practicalExamples',
            'keyTakeaways',
            'revisionNotes',
            'faqs',
          ],
        },
      },
    });

    return parseJsonResponse<TopicExplanationResult>(interaction.output_text, 'topic explanation');
  } catch (err) {
    handleGeminiError(err);
  }
}

export interface GeneratedQuizQuestion {
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

export async function generateQuizQuestions(
  subject: string,
  topic: string,
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced',
  count: number
): Promise<GeneratedQuizQuestion[]> {
  const ai = getClient();

  const prompt =
    `Generate exactly ${count} multiple-choice assessment questions on "${topic}" (subject: "${subject}") at the ${difficulty} academic level. ` +
    `Each question must have exactly 4 distinct options, one unambiguously correct answer identified by zero-based correctIndex (0-3), ` +
    `and a clear pedagogical explanation describing why that answer is correct.`;

  try {
    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: prompt,
      system_instruction:
        'You are an academic assessment designer. Write fair, factually accurate multiple-choice questions with plausible distractors and clear explanations. Return strictly valid JSON.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            questions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  question: { type: 'string' },
                  options: {
                    type: 'array',
                    items: { type: 'string' },
                  },
                  correctIndex: { type: 'integer' },
                  explanation: { type: 'string' },
                },
                required: ['question', 'options', 'correctIndex', 'explanation'],
              },
            },
          },
          required: ['questions'],
        },
      },
    });

    const parsed = parseJsonResponse<{ questions: GeneratedQuizQuestion[] }>(
      interaction.output_text,
      'quiz generation'
    );

    if (!Array.isArray(parsed.questions) || parsed.questions.length === 0) {
      throw new GeminiServiceError('No quiz questions were returned. Please try again.', 502, 'EMPTY_QUIZ');
    }

    return parsed.questions.slice(0, count).map((q) => {
      const options = Array.isArray(q.options) ? q.options.slice(0, 4).map(String) : [];
      while (options.length < 4) {
        options.push('None of the above');
      }
      const idx =
        typeof q.correctIndex === 'number' && q.correctIndex >= 0 && q.correctIndex <= 3
          ? Math.floor(q.correctIndex)
          : 0;
      return {
        question: String(q.question || '').trim(),
        options: options as [string, string, string, string],
        correctIndex: idx,
        explanation: String(q.explanation || 'Review the core concept to verify this answer.').trim(),
      };
    });
  } catch (err) {
    handleGeminiError(err);
  }
}

export interface StudySummaryResult {
  executiveSummary: string;
  importantPoints: string[];
  chapterSummaries: Array<{ heading: string; summary: string }>;
  revisionNotes: string[];
  practiceQuestions: Array<{ question: string; hint: string }>;
}

export async function generateDocumentSummary(
  fileName: string,
  extractedText: string
): Promise<StudySummaryResult> {
  const ai = getClient();
  const truncated = extractedText.length > 40000 ? `${extractedText.slice(0, 40000)}\n\n[Document truncated at 40,000 characters]` : extractedText;

  const prompt =
    `Analyze the following academic document ("${fileName}") and generate:\n` +
    `1. A clear executive summary.\n` +
    `2. 5-8 important points grounded strictly in the provided text.\n` +
    `3. Logical section/chapter summaries based on the document structure.\n` +
    `4. Concise revision notes for exam preparation.\n` +
    `5. 4-5 open-ended practice questions with brief hints.\n\n` +
    `DOCUMENT CONTENT:\n${truncated}`;

  try {
    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: prompt,
      system_instruction:
        'You are an academic study assistant. Summarize strictly from the provided source text without inventing external facts or claims absent from the document.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            executiveSummary: { type: 'string' },
            importantPoints: { type: 'array', items: { type: 'string' } },
            chapterSummaries: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  heading: { type: 'string' },
                  summary: { type: 'string' },
                },
                required: ['heading', 'summary'],
              },
            },
            revisionNotes: { type: 'array', items: { type: 'string' } },
            practiceQuestions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  question: { type: 'string' },
                  hint: { type: 'string' },
                },
                required: ['question', 'hint'],
              },
            },
          },
          required: [
            'executiveSummary',
            'importantPoints',
            'chapterSummaries',
            'revisionNotes',
            'practiceQuestions',
          ],
        },
      },
    });

    return parseJsonResponse<StudySummaryResult>(interaction.output_text, 'document summary');
  } catch (err) {
    handleGeminiError(err);
  }
}
