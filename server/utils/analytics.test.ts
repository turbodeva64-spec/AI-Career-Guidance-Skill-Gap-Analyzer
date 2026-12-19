import assert from 'node:assert/strict';
import test from 'node:test';
import { computeStudyRecommendations, gradeQuizAttempt } from './analytics';

test('gradeQuizAttempt computes exact score percentage and feedback', () => {
  const result = gradeQuizAttempt([
    { id: 'q1', correctIndex: 1, selectedIndex: 1 },
    { id: 'q2', correctIndex: 0, selectedIndex: 2 },
    { id: 'q3', correctIndex: 3, selectedIndex: 3 },
    { id: 'q4', correctIndex: 2, selectedIndex: 2 },
  ]);

  assert.equal(result.totalQuestions, 4);
  assert.equal(result.correctAnswers, 3);
  assert.equal(result.scorePercentage, 75);
  assert.equal(result.questionResults[0].isCorrect, true);
  assert.equal(result.questionResults[1].isCorrect, false);
  assert.match(result.feedback, /Solid understanding/);
});

test('gradeQuizAttempt handles empty question list and unanswered items safely', () => {
  const empty = gradeQuizAttempt([]);
  assert.equal(empty.totalQuestions, 0);
  assert.equal(empty.scorePercentage, 0);

  const unanswered = gradeQuizAttempt([
    { id: 'q1', correctIndex: 0, selectedIndex: null },
    { id: 'q2', correctIndex: 1, selectedIndex: 1 },
  ]);
  assert.equal(unanswered.correctAnswers, 1);
  assert.equal(unanswered.scorePercentage, 50);
  assert.equal(unanswered.questionResults[0].isCorrect, false);
});

test('computeStudyRecommendations reports insufficient data when user has no records', () => {
  const recs = computeStudyRecommendations([], []);
  assert.equal(recs.hasSufficientData, false);
  assert.equal(recs.overallAverageScore, null);
  assert.equal(recs.weakTopics.length, 0);
  assert.ok(recs.minimumRequiredNote);
});

test('computeStudyRecommendations ranks weak, strong, and untested topics accurately', () => {
  const recs = computeStudyRecommendations(
    [
      {
        subject: 'OS',
        topic: 'Deadlocks',
        difficulty: 'Intermediate',
        scorePercentage: 40,
        createdAt: '2026-12-01',
      },
      {
        subject: 'OS',
        topic: 'Deadlocks',
        difficulty: 'Intermediate',
        scorePercentage: 50,
        createdAt: '2026-12-02',
      },
      {
        subject: 'DBMS',
        topic: 'Normalization',
        difficulty: 'Intermediate',
        scorePercentage: 90,
        createdAt: '2026-12-03',
      },
    ],
    [
      {
        topic: 'B-Trees',
        subject: 'DBMS',
        level: 'Intermediate',
        createdAt: '2026-12-04',
      },
      {
        topic: 'Normalization',
        subject: 'DBMS',
        level: 'Advanced',
        createdAt: '2026-12-05',
      },
    ]
  );

  assert.equal(recs.hasSufficientData, true);
  assert.equal(recs.overallAverageScore, 60);
  assert.equal(recs.weakTopics.length, 1);
  assert.equal(recs.weakTopics[0].topic, 'Deadlocks');
  assert.equal(recs.weakTopics[0].priority, 'High');
  assert.equal(recs.strongTopics.length, 1);
  assert.equal(recs.strongTopics[0].topic, 'Normalization');
  assert.equal(recs.untestedTopics.length, 1);
  assert.equal(recs.untestedTopics[0].topic, 'B-Trees');
  assert.equal(recs.nextStudyFocus, 'Revise Deadlocks (OS)');
});
