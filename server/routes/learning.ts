import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { getDb } from '../db.ts';
import { requireAuth, type AuthedRequest } from '../middleware/auth.ts';
import {
  GeminiServiceError,
  generateChatResponse,
  generateDocumentSummary,
  generateQuizQuestions,
  generateTopicExplanation,
} from '../services/gemini.ts';
import {
  computeStudyRecommendations,
  gradeQuizAttempt,
} from '../utils/analytics.ts';
import {
  MAX_UPLOAD_BYTES,
  computeTextMetrics,
  extractDocumentText,
  validateUploadedFile,
} from '../utils/documents.ts';
import { generateId, sanitizeText } from '../utils/security.ts';

const router = Router();
router.use(requireAuth);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES },
});

function logActivity(
  userId: string,
  activityType: 'chat' | 'topic' | 'quiz' | 'summary',
  title: string,
  subject: string,
  summaryText: string,
  referenceId: string | null = null,
  scorePercentage: number | null = null
): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO learning_activity (id, user_id, activity_type, title, subject, summary_text, reference_id, score_percentage)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    generateId('act'),
    userId,
    activityType,
    sanitizeText(title, 160),
    sanitizeText(subject, 80),
    sanitizeText(summaryText, 300),
    referenceId,
    scorePercentage
  );
}

function sendAiError(res: { status: (code: number) => { json: (body: unknown) => void } }, err: unknown) {
  if (err instanceof GeminiServiceError) {
    res.status(err.status).json({ error: err.message, code: err.code });
    return;
  }
  const msg = err instanceof Error ? err.message : 'An unexpected error occurred.';
  res.status(500).json({ error: msg });
}

/* ---------------- DASHBOARD ---------------- */

router.get('/dashboard/stats', (req: AuthedRequest, res) => {
  const db = getDb();
  const userId = req.user!.id;

  const questionsRow = db
    .prepare("SELECT COUNT(*) AS count FROM chat_history WHERE user_id = ? AND role = 'user'")
    .get(userId);
  const quizzesRow = db
    .prepare(
      "SELECT COUNT(*) AS count, AVG(score_percentage) AS avg_score FROM quiz_attempts WHERE user_id = ? AND status = 'completed'"
    )
    .get(userId);
  const topicsRow = db
    .prepare('SELECT COUNT(*) AS count FROM topics_studied WHERE user_id = ?')
    .get(userId);
  const summariesRow = db
    .prepare('SELECT COUNT(*) AS count FROM study_summaries WHERE user_id = ?')
    .get(userId);

  const scoreTrendRows = db
    .prepare(
      `SELECT topic, subject, score_percentage, difficulty, completed_at
       FROM quiz_attempts
       WHERE user_id = ? AND status = 'completed'
       ORDER BY completed_at ASC
       LIMIT 12`
    )
    .all(userId);

  const breakdownRows = db
    .prepare(
      `SELECT activity_type, COUNT(*) AS count
       FROM learning_activity
       WHERE user_id = ?
       GROUP BY activity_type`
    )
    .all(userId);

  const avgRaw = quizzesRow?.avg_score;
  const averageQuizScore =
    typeof avgRaw === 'number' && Number.isFinite(avgRaw)
      ? Math.round(avgRaw * 10) / 10
      : null;

  res.json({
    totalQuestions: Number(questionsRow?.count ?? 0),
    totalQuizzesCompleted: Number(quizzesRow?.count ?? 0),
    averageQuizScore,
    topicsStudiedCount: Number(topicsRow?.count ?? 0),
    documentsSummarizedCount: Number(summariesRow?.count ?? 0),
    scoreTrend: scoreTrendRows.map((r, i) => ({
      index: i + 1,
      label: String(r.topic).slice(0, 18),
      topic: String(r.topic),
      subject: String(r.subject),
      score: Number(r.score_percentage ?? 0),
      difficulty: String(r.difficulty),
      date: String(r.completed_at ?? ''),
    })),
    activityBreakdown: breakdownRows.map((r) => ({
      type: String(r.activity_type),
      count: Number(r.count ?? 0),
    })),
  });
});

router.get('/dashboard/activity', (req: AuthedRequest, res) => {
  const db = getDb();
  const userId = req.user!.id;
  const limit = Math.min(20, Math.max(1, Number(req.query.limit) || 8));

  const rows = db
    .prepare(
      `SELECT id, activity_type, title, subject, summary_text, reference_id, score_percentage, created_at
       FROM learning_activity
       WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT ?`
    )
    .all(userId, limit);

  res.json({
    items: rows.map((r) => ({
      id: String(r.id),
      type: String(r.activity_type),
      title: String(r.title),
      subject: String(r.subject),
      summary: String(r.summary_text),
      referenceId: r.reference_id ? String(r.reference_id) : null,
      scorePercentage: r.score_percentage !== null && r.score_percentage !== undefined ? Number(r.score_percentage) : null,
      createdAt: String(r.created_at),
    })),
  });
});

/* ---------------- AI CHATBOT ---------------- */

const chatSchema = z.object({
  message: z.string().trim().min(1, 'Please enter a question.').max(4000),
  sessionId: z.string().trim().optional(),
});

router.get('/chat/sessions', (req: AuthedRequest, res) => {
  const db = getDb();
  const userId = req.user!.id;
  const rows = db
    .prepare(
      `SELECT cs.id, cs.title, cs.created_at, cs.updated_at,
              (SELECT COUNT(*) FROM chat_history ch WHERE ch.session_id = cs.id) AS message_count
       FROM chat_sessions cs
       WHERE cs.user_id = ?
       ORDER BY cs.updated_at DESC
       LIMIT 50`
    )
    .all(userId);

  res.json({
    sessions: rows.map((r) => ({
      id: String(r.id),
      title: String(r.title),
      messageCount: Number(r.message_count ?? 0),
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
    })),
  });
});

router.get('/chat/history', (req: AuthedRequest, res) => {
  const db = getDb();
  const userId = req.user!.id;
  const sessionId = typeof req.query.sessionId === 'string' ? req.query.sessionId.trim() : '';

  if (sessionId) {
    const owned = db
      .prepare('SELECT id, title FROM chat_sessions WHERE id = ? AND user_id = ?')
      .get(sessionId, userId);
    if (!owned) {
      res.status(404).json({ error: 'Conversation not found.' });
      return;
    }

    const rows = db
      .prepare(
        `SELECT id, session_id, role, content, created_at
         FROM chat_history
         WHERE session_id = ? AND user_id = ?
         ORDER BY created_at ASC`
      )
      .all(sessionId, userId);

    res.json({
      sessionId,
      title: String(owned.title),
      messages: rows.map((r) => ({
        id: String(r.id),
        sessionId: String(r.session_id),
        role: String(r.role),
        content: String(r.content),
        createdAt: String(r.created_at),
      })),
    });
    return;
  }

  const rows = db
    .prepare(
      `SELECT id, session_id, role, content, created_at
       FROM chat_history
       WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT 100`
    )
    .all(userId);

  res.json({
    messages: rows.map((r) => ({
      id: String(r.id),
      sessionId: String(r.session_id),
      role: String(r.role),
      content: String(r.content),
      createdAt: String(r.created_at),
    })),
  });
});

router.post('/chat', async (req: AuthedRequest, res) => {
  const parsed = chatSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid message.' });
    return;
  }

  const db = getDb();
  const userId = req.user!.id;
  const userMessage = sanitizeText(parsed.data.message, 4000);

  let sessionId = parsed.data.sessionId?.trim() || '';
  let sessionTitle = userMessage.length > 64 ? `${userMessage.slice(0, 61).trim()}...` : userMessage;
  let isNewSession = false;

  if (sessionId) {
    const owned = db
      .prepare('SELECT id, title FROM chat_sessions WHERE id = ? AND user_id = ?')
      .get(sessionId, userId);
    if (!owned) {
      res.status(404).json({ error: 'Conversation session not found.' });
      return;
    }
    sessionTitle = String(owned.title);
  } else {
    isNewSession = true;
    sessionId = generateId('chat');
  }

  // Load prior messages for context before calling Gemini
  const priorRows = isNewSession
    ? []
    : db
        .prepare(
          `SELECT role, content FROM chat_history
           WHERE session_id = ? AND user_id = ?
           ORDER BY created_at ASC`
        )
        .all(sessionId, userId);

  const history = [
    ...priorRows.map((r) => ({
      role: (String(r.role) === 'assistant' ? 'assistant' : 'user') as 'user' | 'assistant',
      content: String(r.content),
    })),
    { role: 'user' as const, content: userMessage },
  ];

  try {
    const assistantReply = await generateChatResponse(history, {
      academicLevel: req.user!.academicLevel,
      fullName: req.user!.fullName,
    });

    if (isNewSession) {
      db.prepare('INSERT INTO chat_sessions (id, user_id, title) VALUES (?, ?, ?)').run(
        sessionId,
        userId,
        sessionTitle
      );
    } else {
      db.prepare("UPDATE chat_sessions SET updated_at = datetime('now') WHERE id = ? AND user_id = ?").run(
        sessionId,
        userId
      );
    }

    const userMsgId = generateId('msg');
    const aiMsgId = generateId('msg');
    const insertMsg = db.prepare(
      'INSERT INTO chat_history (id, session_id, user_id, role, content) VALUES (?, ?, ?, ?, ?)'
    );
    insertMsg.run(userMsgId, sessionId, userId, 'user', userMessage);
    insertMsg.run(aiMsgId, sessionId, userId, 'assistant', assistantReply);

    logActivity(
      userId,
      'chat',
      sessionTitle,
      'Tutor Session',
      userMessage,
      sessionId
    );

    res.json({
      sessionId,
      title: sessionTitle,
      userMessage: {
        id: userMsgId,
        sessionId,
        role: 'user',
        content: userMessage,
        createdAt: new Date().toISOString(),
      },
      assistantMessage: {
        id: aiMsgId,
        sessionId,
        role: 'assistant',
        content: assistantReply,
        createdAt: new Date().toISOString(),
      },
    });
  } catch (err) {
    sendAiError(res, err);
  }
});

router.delete('/chat/history', (req: AuthedRequest, res) => {
  const db = getDb();
  const userId = req.user!.id;
  const sessionId = typeof req.query.sessionId === 'string' ? req.query.sessionId.trim() : '';

  if (sessionId) {
    db.prepare('DELETE FROM chat_sessions WHERE id = ? AND user_id = ?').run(sessionId, userId);
  } else {
    db.prepare('DELETE FROM chat_sessions WHERE user_id = ?').run(userId);
    db.prepare("DELETE FROM learning_activity WHERE user_id = ? AND activity_type = 'chat'").run(userId);
  }
  res.json({ ok: true });
});

/* ---------------- TOPIC EXPLAINER ---------------- */

const explainSchema = z.object({
  topic: z.string().trim().min(2, 'Please enter a topic name.').max(140),
  subject: z.string().trim().min(2, 'Please enter a subject.').max(80).default('General'),
  level: z.enum(['Beginner', 'Intermediate', 'Advanced']).default('Intermediate'),
});

router.post('/explain', async (req: AuthedRequest, res) => {
  const parsed = explainSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid topic request.' });
    return;
  }

  const db = getDb();
  const userId = req.user!.id;
  const { topic, subject, level } = parsed.data;

  try {
    const explanation = await generateTopicExplanation(topic, subject, level);
    const id = generateId('top');

    db.prepare(
      `INSERT INTO topics_studied (id, user_id, topic, subject, level, content_json)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(id, userId, topic, subject, level, JSON.stringify(explanation));

    logActivity(
      userId,
      'topic',
      topic,
      subject,
      `${level} explanation saved · ${explanation.keyTakeaways.length} takeaways`,
      id
    );

    res.json({
      id,
      topic,
      subject,
      level,
      content: explanation,
      createdAt: new Date().toISOString(),
    });
  } catch (err) {
    sendAiError(res, err);
  }
});

router.get('/explain/history', (req: AuthedRequest, res) => {
  const db = getDb();
  const userId = req.user!.id;

  const rows = db
    .prepare(
      `SELECT id, topic, subject, level, content_json, created_at
       FROM topics_studied
       WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT 50`
    )
    .all(userId);

  res.json({
    items: rows.map((r) => ({
      id: String(r.id),
      topic: String(r.topic),
      subject: String(r.subject),
      level: String(r.level),
      content: JSON.parse(String(r.content_json)),
      createdAt: String(r.created_at),
    })),
  });
});

router.delete('/explain/:id', (req: AuthedRequest, res) => {
  const db = getDb();
  const userId = req.user!.id;
  const id = String(req.params.id);
  db.prepare('DELETE FROM topics_studied WHERE id = ? AND user_id = ?').run(id, userId);
  db.prepare("DELETE FROM learning_activity WHERE reference_id = ? AND user_id = ? AND activity_type = 'topic'").run(id, userId);
  res.json({ ok: true });
});

/* ---------------- QUIZ GENERATOR ---------------- */

const quizGenerateSchema = z.object({
  subject: z.string().trim().min(2, 'Please enter a subject.').max(80),
  topic: z.string().trim().min(2, 'Please enter a topic.').max(140),
  difficulty: z.enum(['Beginner', 'Intermediate', 'Advanced']).default('Intermediate'),
  questionCount: z.number().int().min(3).max(15).default(5),
});

const quizSubmitSchema = z.object({
  attemptId: z.string().trim().min(1),
  answers: z.array(
    z.object({
      questionId: z.string().trim().min(1),
      selectedIndex: z.number().int().min(0).max(3).nullable(),
    })
  ),
});

router.post('/quiz/generate', async (req: AuthedRequest, res) => {
  const parsed = quizGenerateSchema.safeParse({
    ...req.body,
    questionCount: Number(req.body?.questionCount ?? 5),
  });
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid quiz parameters.' });
    return;
  }

  const db = getDb();
  const userId = req.user!.id;
  const { subject, topic, difficulty, questionCount } = parsed.data;

  try {
    const questions = await generateQuizQuestions(subject, topic, difficulty, questionCount);
    const attemptId = generateId('qz');

    db.prepare(
      `INSERT INTO quiz_attempts (id, user_id, subject, topic, difficulty, total_questions, status)
       VALUES (?, ?, ?, ?, ?, ?, 'in_progress')`
    ).run(attemptId, userId, subject, topic, difficulty, questions.length);

    const insertQ = db.prepare(
      `INSERT INTO quiz_questions (id, attempt_id, question_index, question_text, options_json, correct_index, explanation)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );

    const clientQuestions = questions.map((q, index) => {
      const qId = generateId('qq');
      insertQ.run(
        qId,
        attemptId,
        index,
        q.question,
        JSON.stringify(q.options),
        q.correctIndex,
        q.explanation
      );
      // Do NOT send correctIndex or explanation before submission!
      return {
        id: qId,
        index,
        question: q.question,
        options: q.options,
      };
    });

    res.status(201).json({
      attemptId,
      subject,
      topic,
      difficulty,
      totalQuestions: clientQuestions.length,
      questions: clientQuestions,
    });
  } catch (err) {
    sendAiError(res, err);
  }
});

router.post('/quiz/submit', (req: AuthedRequest, res) => {
  const parsed = quizSubmitSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid quiz submission payload.' });
    return;
  }

  const db = getDb();
  const userId = req.user!.id;
  const { attemptId, answers } = parsed.data;

  const attempt = db
    .prepare(
      'SELECT id, subject, topic, difficulty, status FROM quiz_attempts WHERE id = ? AND user_id = ?'
    )
    .get(attemptId, userId);

  if (!attempt) {
    res.status(404).json({ error: 'Quiz attempt not found.' });
    return;
  }

  if (String(attempt.status) === 'completed') {
    res.status(409).json({ error: 'This quiz has already been submitted.' });
    return;
  }

  const questionRows = db
    .prepare(
      `SELECT id, question_index, question_text, options_json, correct_index, explanation
       FROM quiz_questions
       WHERE attempt_id = ?
       ORDER BY question_index ASC`
    )
    .all(attemptId);

  const answerMap = new Map<string, number | null>();
  for (const a of answers) {
    answerMap.set(a.questionId, a.selectedIndex);
  }

  const scoringInput = questionRows.map((row) => ({
    id: String(row.id),
    correctIndex: Number(row.correct_index),
    selectedIndex: answerMap.has(String(row.id)) ? (answerMap.get(String(row.id)) ?? null) : null,
  }));

  const scored = gradeQuizAttempt(scoringInput);

  const updateQ = db.prepare(
    'UPDATE quiz_questions SET selected_index = ?, is_correct = ? WHERE id = ? AND attempt_id = ?'
  );

  const review = questionRows.map((row, idx) => {
    const qId = String(row.id);
    const selectedIndex = answerMap.has(qId) ? (answerMap.get(qId) ?? null) : null;
    const isCorrect = scored.questionResults[idx]?.isCorrect ?? false;
    updateQ.run(selectedIndex, isCorrect ? 1 : 0, qId, attemptId);

    return {
      id: qId,
      index: Number(row.question_index),
      question: String(row.question_text),
      options: JSON.parse(String(row.options_json)) as string[],
      selectedIndex,
      correctIndex: Number(row.correct_index),
      isCorrect,
      explanation: String(row.explanation),
    };
  });

  db.prepare(
    `UPDATE quiz_attempts
     SET correct_answers = ?, score_percentage = ?, status = 'completed', feedback = ?, completed_at = datetime('now')
     WHERE id = ? AND user_id = ?`
  ).run(
    scored.correctAnswers,
    scored.scorePercentage,
    scored.feedback,
    attemptId,
    userId
  );

  logActivity(
    userId,
    'quiz',
    `${String(attempt.topic)} Quiz`,
    String(attempt.subject),
    `Scored ${scored.correctAnswers}/${scored.totalQuestions} (${scored.scorePercentage}%) · ${String(attempt.difficulty)}`,
    attemptId,
    scored.scorePercentage
  );

  res.json({
    attemptId,
    subject: String(attempt.subject),
    topic: String(attempt.topic),
    difficulty: String(attempt.difficulty),
    totalQuestions: scored.totalQuestions,
    correctAnswers: scored.correctAnswers,
    scorePercentage: scored.scorePercentage,
    feedback: scored.feedback,
    review,
  });
});

router.get('/quiz/history', (req: AuthedRequest, res) => {
  const db = getDb();
  const userId = req.user!.id;
  const rows = db
    .prepare(
      `SELECT id, subject, topic, difficulty, total_questions, correct_answers, score_percentage, status, feedback, created_at, completed_at
       FROM quiz_attempts
       WHERE user_id = ? AND status = 'completed'
       ORDER BY completed_at DESC
       LIMIT 50`
    )
    .all(userId);

  res.json({
    items: rows.map((r) => ({
      id: String(r.id),
      subject: String(r.subject),
      topic: String(r.topic),
      difficulty: String(r.difficulty),
      totalQuestions: Number(r.total_questions),
      correctAnswers: Number(r.correct_answers ?? 0),
      scorePercentage: Number(r.score_percentage ?? 0),
      feedback: String(r.feedback ?? ''),
      createdAt: String(r.created_at),
      completedAt: String(r.completed_at ?? r.created_at),
    })),
  });
});

router.get('/quiz/:id', (req: AuthedRequest, res) => {
  const db = getDb();
  const userId = req.user!.id;
  const attemptId = String(req.params.id);

  const attempt = db
    .prepare(
      `SELECT id, subject, topic, difficulty, total_questions, correct_answers, score_percentage, status, feedback, completed_at
       FROM quiz_attempts WHERE id = ? AND user_id = ?`
    )
    .get(attemptId, userId);

  if (!attempt) {
    res.status(404).json({ error: 'Quiz attempt not found.' });
    return;
  }

  const completed = String(attempt.status) === 'completed';
  const rows = db
    .prepare(
      `SELECT id, question_index, question_text, options_json, correct_index, explanation, selected_index, is_correct
       FROM quiz_questions WHERE attempt_id = ? ORDER BY question_index ASC`
    )
    .all(attemptId);

  res.json({
    attemptId: String(attempt.id),
    subject: String(attempt.subject),
    topic: String(attempt.topic),
    difficulty: String(attempt.difficulty),
    status: String(attempt.status),
    totalQuestions: Number(attempt.total_questions),
    correctAnswers: completed ? Number(attempt.correct_answers ?? 0) : null,
    scorePercentage: completed ? Number(attempt.score_percentage ?? 0) : null,
    feedback: completed ? String(attempt.feedback ?? '') : null,
    completedAt: completed ? String(attempt.completed_at ?? '') : null,
    review: rows.map((row) => ({
      id: String(row.id),
      index: Number(row.question_index),
      question: String(row.question_text),
      options: JSON.parse(String(row.options_json)) as string[],
      selectedIndex: row.selected_index !== null && row.selected_index !== undefined ? Number(row.selected_index) : null,
      ...(completed
        ? {
            correctIndex: Number(row.correct_index),
            isCorrect: Number(row.is_correct) === 1,
            explanation: String(row.explanation),
          }
        : {}),
    })),
  });
});

/* ---------------- STUDY MATERIAL SUMMARIZER ---------------- */

router.post('/summarizer/upload', (req: AuthedRequest, res) => {
  upload.single('file')(req, res, async (uploadErr) => {
    if (uploadErr) {
      if (uploadErr instanceof multer.MulterError && uploadErr.code === 'LIMIT_FILE_SIZE') {
        res.status(413).json({ error: 'File exceeds the 10 MB maximum upload limit.' });
        return;
      }
      res.status(400).json({ error: 'Failed to process uploaded file.' });
      return;
    }

    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'Please select a PDF or TXT file to upload.' });
      return;
    }

    const validation = validateUploadedFile(file.originalname, file.mimetype, file.size);
    if (!validation.valid) {
      res.status(400).json({ error: validation.error });
      return;
    }

    try {
      const extracted = await extractDocumentText(file.buffer, validation.extension);
      res.json({
        fileName: file.originalname,
        fileType: validation.extension.replace('.', '').toUpperCase(),
        pageCount: extracted.pageCount,
        wordCount: extracted.wordCount,
        charCount: extracted.charCount,
        preview: extracted.preview,
        extractedText: extracted.text,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to extract text from the uploaded document.';
      res.status(422).json({ error: message });
    }
  });
});

const summarizeSchema = z.object({
  fileName: z.string().trim().min(1).max(160),
  fileType: z.string().trim().min(1).max(16).default('TXT'),
  text: z.string().trim().min(30, 'Please provide at least 30 characters of study material to summarize.').max(60000),
});

router.post('/summarizer/summarize', async (req: AuthedRequest, res) => {
  const parsed = summarizeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid summarization input.' });
    return;
  }

  const db = getDb();
  const userId = req.user!.id;
  const { fileName, fileType, text } = parsed.data;
  const metrics = computeTextMetrics(text);

  try {
    const summary = await generateDocumentSummary(fileName, text);
    const id = generateId('sum');

    db.prepare(
      `INSERT INTO study_summaries (id, user_id, file_name, file_type, word_count, char_count, extracted_preview, summary_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      userId,
      sanitizeText(fileName, 160),
      sanitizeText(fileType, 16),
      metrics.wordCount,
      metrics.charCount,
      metrics.preview,
      JSON.stringify(summary)
    );

    logActivity(
      userId,
      'summary',
      fileName,
      'Document Summary',
      `${fileType} · ${metrics.wordCount.toLocaleString()} words summarized`,
      id
    );

    res.json({
      id,
      fileName,
      fileType,
      wordCount: metrics.wordCount,
      charCount: metrics.charCount,
      preview: metrics.preview,
      summary,
      createdAt: new Date().toISOString(),
    });
  } catch (err) {
    sendAiError(res, err);
  }
});

router.get('/summarizer/history', (req: AuthedRequest, res) => {
  const db = getDb();
  const userId = req.user!.id;
  const rows = db
    .prepare(
      `SELECT id, file_name, file_type, word_count, char_count, extracted_preview, summary_json, created_at
       FROM study_summaries
       WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT 30`
    )
    .all(userId);

  res.json({
    items: rows.map((r) => ({
      id: String(r.id),
      fileName: String(r.file_name),
      fileType: String(r.file_type),
      wordCount: Number(r.word_count),
      charCount: Number(r.char_count),
      preview: String(r.extracted_preview),
      summary: JSON.parse(String(r.summary_json)),
      createdAt: String(r.created_at),
    })),
  });
});

router.delete('/summarizer/:id', (req: AuthedRequest, res) => {
  const db = getDb();
  const userId = req.user!.id;
  const id = String(req.params.id);
  db.prepare('DELETE FROM study_summaries WHERE id = ? AND user_id = ?').run(id, userId);
  db.prepare("DELETE FROM learning_activity WHERE reference_id = ? AND user_id = ? AND activity_type = 'summary'").run(id, userId);
  res.json({ ok: true });
});

/* ---------------- STUDY RECOMMENDATIONS ---------------- */

router.get('/recommendations', (req: AuthedRequest, res) => {
  const db = getDb();
  const userId = req.user!.id;

  const quizRows = db
    .prepare(
      `SELECT subject, topic, difficulty, score_percentage, created_at
       FROM quiz_attempts
       WHERE user_id = ? AND status = 'completed'
       ORDER BY completed_at DESC`
    )
    .all(userId);

  const topicRows = db
    .prepare(
      `SELECT topic, subject, level, created_at
       FROM topics_studied
       WHERE user_id = ?
       ORDER BY created_at DESC`
    )
    .all(userId);

  const result = computeStudyRecommendations(
    quizRows.map((r) => ({
      subject: String(r.subject),
      topic: String(r.topic),
      difficulty: String(r.difficulty),
      scorePercentage: Number(r.score_percentage ?? 0),
      createdAt: String(r.created_at),
    })),
    topicRows.map((r) => ({
      topic: String(r.topic),
      subject: String(r.subject),
      level: String(r.level),
      createdAt: String(r.created_at),
    }))
  );

  res.json(result);
});

/* ---------------- LEARNING HISTORY ---------------- */

router.get('/history', (req: AuthedRequest, res) => {
  const db = getDb();
  const userId = req.user!.id;
  const type = typeof req.query.type === 'string' ? req.query.type.trim() : 'all';
  const query = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

  let sql = `
    SELECT id, activity_type, title, subject, summary_text, reference_id, score_percentage, created_at
    FROM learning_activity
    WHERE user_id = ?
  `;
  const params: Array<string> = [userId];

  if (type !== 'all' && ['chat', 'topic', 'quiz', 'summary'].includes(type)) {
    sql += ' AND activity_type = ?';
    params.push(type);
  }

  if (query) {
    sql += ' AND (LOWER(title) LIKE ? OR LOWER(subject) LIKE ? OR LOWER(summary_text) LIKE ?)';
    const pattern = `%${query}%`;
    params.push(pattern, pattern, pattern);
  }

  sql += ' ORDER BY created_at DESC LIMIT 200';

  const rows = db.prepare(sql).all(...params);

  res.json({
    items: rows.map((r) => ({
      id: String(r.id),
      type: String(r.activity_type),
      title: String(r.title),
      subject: String(r.subject),
      summary: String(r.summary_text),
      referenceId: r.reference_id ? String(r.reference_id) : null,
      scorePercentage:
        r.score_percentage !== null && r.score_percentage !== undefined
          ? Number(r.score_percentage)
          : null,
      createdAt: String(r.created_at),
    })),
  });
});

router.delete('/history', (req: AuthedRequest, res) => {
  const db = getDb();
  const userId = req.user!.id;
  const scope = typeof req.query.scope === 'string' ? req.query.scope : 'all';

  if (scope === 'all' || scope === 'chat') {
    db.prepare('DELETE FROM chat_sessions WHERE user_id = ?').run(userId);
  }
  if (scope === 'all' || scope === 'topic') {
    db.prepare('DELETE FROM topics_studied WHERE user_id = ?').run(userId);
  }
  if (scope === 'all' || scope === 'quiz') {
    db.prepare('DELETE FROM quiz_attempts WHERE user_id = ?').run(userId);
  }
  if (scope === 'all' || scope === 'summary') {
    db.prepare('DELETE FROM study_summaries WHERE user_id = ?').run(userId);
  }

  if (scope === 'all') {
    db.prepare('DELETE FROM learning_activity WHERE user_id = ?').run(userId);
  } else if (['chat', 'topic', 'quiz', 'summary'].includes(scope)) {
    db.prepare('DELETE FROM learning_activity WHERE user_id = ? AND activity_type = ?').run(
      userId,
      scope
    );
  }

  res.json({ ok: true });
});

export default router;
