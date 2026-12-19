export interface QuizQuestionForScoring {
  id: string;
  correctIndex: number;
  selectedIndex: number | null;
}

export interface QuizScoreResult {
  totalQuestions: number;
  correctAnswers: number;
  scorePercentage: number;
  feedback: string;
  questionResults: Array<{ id: string; isCorrect: boolean }>;
}

export function gradeQuizAttempt(questions: QuizQuestionForScoring[]): QuizScoreResult {
  const totalQuestions = questions.length;
  if (totalQuestions === 0) {
    return {
      totalQuestions: 0,
      correctAnswers: 0,
      scorePercentage: 0,
      feedback: 'No questions were found for this quiz attempt.',
      questionResults: [],
    };
  }

  let correctAnswers = 0;
  const questionResults = questions.map((question) => {
    const isCorrect =
      question.selectedIndex !== null && question.selectedIndex === question.correctIndex;
    if (isCorrect) {
      correctAnswers += 1;
    }
    return { id: question.id, isCorrect };
  });

  const scorePercentage = Math.round((correctAnswers / totalQuestions) * 1000) / 10;

  let feedback: string;
  if (scorePercentage >= 90) {
    feedback =
      'Strong mastery demonstrated across this topic. Consider advancing to the next difficulty level or practicing application problems.';
  } else if (scorePercentage >= 75) {
    feedback =
      'Solid understanding of the core concepts. Review the explanations for missed questions to close any remaining gaps.';
  } else if (scorePercentage >= 50) {
    feedback =
      'Developing comprehension. Revisit the Topic Explainer for missed subtopics and try a follow-up quiz after revision.';
  } else {
    feedback =
      'Foundational review recommended. Start with a Beginner-level explanation of this topic and review your study notes before retaking.';
  }

  return {
    totalQuestions,
    correctAnswers,
    scorePercentage,
    feedback,
    questionResults,
  };
}

export interface CompletedQuizRecord {
  subject: string;
  topic: string;
  difficulty: string;
  scorePercentage: number;
  createdAt: string;
}

export interface TopicStudiedRecord {
  topic: string;
  subject: string;
  level: string;
  createdAt: string;
}

export interface WeakTopicRecommendation {
  topic: string;
  subject: string;
  averageScore: number;
  attempts: number;
  priority: 'High' | 'Medium' | 'Low';
  action: string;
}

export interface StudyRecommendationsResult {
  hasSufficientData: boolean;
  minimumRequiredNote: string | null;
  overallAverageScore: number | null;
  totalQuizzesAnalyzed: number;
  totalTopicsAnalyzed: number;
  weakTopics: WeakTopicRecommendation[];
  strongTopics: Array<{ topic: string; subject: string; averageScore: number; attempts: number }>;
  untestedTopics: Array<{ topic: string; subject: string; level: string }>;
  suggestions: string[];
  nextStudyFocus: string | null;
}

export function computeStudyRecommendations(
  quizzes: CompletedQuizRecord[],
  topicsStudied: TopicStudiedRecord[]
): StudyRecommendationsResult {
  const totalQuizzesAnalyzed = quizzes.length;
  const totalTopicsAnalyzed = topicsStudied.length;

  if (totalQuizzesAnalyzed === 0 && totalTopicsAnalyzed === 0) {
    return {
      hasSufficientData: false,
      minimumRequiredNote:
        'Complete at least one quiz or explain a topic to generate personalized recommendations based on your actual performance.',
      overallAverageScore: null,
      totalQuizzesAnalyzed: 0,
      totalTopicsAnalyzed: 0,
      weakTopics: [],
      strongTopics: [],
      untestedTopics: [],
      suggestions: [],
      nextStudyFocus: null,
    };
  }

  const overallAverageScore =
    totalQuizzesAnalyzed > 0
      ? Math.round(
          (quizzes.reduce((sum, q) => sum + q.scorePercentage, 0) / totalQuizzesAnalyzed) * 10
        ) / 10
      : null;

  const topicMap = new Map<
    string,
    { topic: string; subject: string; scores: number[] }
  >();

  for (const quiz of quizzes) {
    const key = `${quiz.subject.toLowerCase()}::${quiz.topic.toLowerCase()}`;
    const existing = topicMap.get(key);
    if (existing) {
      existing.scores.push(quiz.scorePercentage);
    } else {
      topicMap.set(key, {
        topic: quiz.topic,
        subject: quiz.subject,
        scores: [quiz.scorePercentage],
      });
    }
  }

  const weakTopics: WeakTopicRecommendation[] = [];
  const strongTopics: Array<{
    topic: string;
    subject: string;
    averageScore: number;
    attempts: number;
  }> = [];

  for (const entry of topicMap.values()) {
    const avg =
      Math.round((entry.scores.reduce((sum, s) => sum + s, 0) / entry.scores.length) * 10) / 10;
    if (avg < 75) {
      const priority: 'High' | 'Medium' | 'Low' =
        avg < 50 ? 'High' : avg < 65 ? 'Medium' : 'Low';
      weakTopics.push({
        topic: entry.topic,
        subject: entry.subject,
        averageScore: avg,
        attempts: entry.scores.length,
        priority,
        action:
          priority === 'High'
            ? 'Review Beginner concepts in Topic Explainer and retake a short quiz.'
            : priority === 'Medium'
              ? 'Study revision notes and focus on missed question explanations.'
              : 'Practice one additional Intermediate quiz to reinforce retention.',
      });
    } else {
      strongTopics.push({
        topic: entry.topic,
        subject: entry.subject,
        averageScore: avg,
        attempts: entry.scores.length,
      });
    }
  }

  weakTopics.sort((a, b) => a.averageScore - b.averageScore);
  strongTopics.sort((a, b) => b.averageScore - a.averageScore);

  const testedTopicKeys = new Set(
    quizzes.map((q) => `${q.subject.toLowerCase()}::${q.topic.toLowerCase()}`)
  );
  const testedTopicNames = new Set(quizzes.map((q) => q.topic.toLowerCase()));

  const untestedSeen = new Set<string>();
  const untestedTopics: Array<{ topic: string; subject: string; level: string }> = [];
  for (const item of topicsStudied) {
    const key = `${item.subject.toLowerCase()}::${item.topic.toLowerCase()}`;
    if (
      !testedTopicKeys.has(key) &&
      !testedTopicNames.has(item.topic.toLowerCase()) &&
      !untestedSeen.has(item.topic.toLowerCase())
    ) {
      untestedSeen.add(item.topic.toLowerCase());
      untestedTopics.push({
        topic: item.topic,
        subject: item.subject,
        level: item.level,
      });
    }
  }

  const suggestions: string[] = [];
  if (weakTopics.length > 0) {
    const topWeak = weakTopics[0];
    suggestions.push(
      `Prioritize revising "${topWeak.topic}" (${topWeak.subject}), where your average quiz score is ${topWeak.averageScore}%.`
    );
  }
  if (untestedTopics.length > 0) {
    suggestions.push(
      `Test your recall on "${untestedTopics[0].topic}", which you studied recently without completing a quiz yet.`
    );
  }
  if (totalQuizzesAnalyzed < 3) {
    suggestions.push(
      'Take a few more quizzes across different subjects so trend analysis becomes more accurate.'
    );
  }
  if (overallAverageScore !== null && overallAverageScore >= 85 && weakTopics.length === 0) {
    suggestions.push(
      'Your quiz performance is consistently strong. Try moving to Advanced-level quizzes or summarizing denser study documents.'
    );
  }
  if (suggestions.length === 0) {
    suggestions.push(
      'Continue alternating between concept explanations, document summaries, and short practice quizzes.'
    );
  }

  let nextStudyFocus: string | null = null;
  if (weakTopics.length > 0) {
    nextStudyFocus = `Revise ${weakTopics[0].topic} (${weakTopics[0].subject})`;
  } else if (untestedTopics.length > 0) {
    nextStudyFocus = `Take a quiz on ${untestedTopics[0].topic}`;
  } else if (strongTopics.length > 0) {
    nextStudyFocus = `Advance difficulty on ${strongTopics[0].topic}`;
  }

  return {
    hasSufficientData: true,
    minimumRequiredNote:
      totalQuizzesAnalyzed === 0
        ? 'Recommendations currently reflect your studied topics only. Complete quizzes to unlock weak-topic scoring.'
        : null,
    overallAverageScore,
    totalQuizzesAnalyzed,
    totalTopicsAnalyzed,
    weakTopics,
    strongTopics,
    untestedTopics: untestedTopics.slice(0, 6),
    suggestions,
    nextStudyFocus,
  };
}
