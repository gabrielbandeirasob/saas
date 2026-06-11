export type GoalProgressInput = {
  currentValue: number;
  expectedValue: number;
  minimumValue?: number | null;
  excellenceValue?: number | null;
};

export function calculateGoalProgress(input: GoalProgressInput) {
  const completionPercent = input.expectedValue === 0 ? 0 : (input.currentValue / input.expectedValue) * 100;
  const status =
    input.excellenceValue != null && input.currentValue >= input.excellenceValue
      ? "exceeded"
      : input.currentValue >= input.expectedValue
        ? "achieved"
        : input.minimumValue != null && input.currentValue < input.minimumValue
          ? "at_risk"
          : "in_progress";
  return { completionPercent: Math.round(completionPercent * 10) / 10, status };
}

export type ReviewAnswer = {
  score: number;
  weight: number;
};

export function calculateReviewScore(answers: ReviewAnswer[]) {
  const totalWeight = answers.reduce((sum, answer) => sum + answer.weight, 0);
  if (totalWeight === 0) return 0;
  return Math.round((answers.reduce((sum, answer) => sum + answer.score * answer.weight, 0) / totalWeight) * 10) / 10;
}

export type RankingInput = {
  employeeId: string;
  score: number;
  sampleSize: number;
  comparableGroup: string;
};

export function buildResponsibleRanking(rows: RankingInput[], minimumSampleSize: number) {
  return rows
    .filter((row) => row.sampleSize >= minimumSampleSize)
    .sort((a, b) => b.score - a.score)
    .map((row, index) => ({ ...row, position: index + 1 }));
}
