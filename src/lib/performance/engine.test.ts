import { describe, expect, it } from "vitest";
import { buildResponsibleRanking, calculateGoalProgress, calculateReviewScore } from "./engine";

describe("performance engine", () => {
  it("calculates goal status", () => {
    expect(calculateGoalProgress({ currentValue: 80, expectedValue: 100, minimumValue: 90 }).status).toBe("at_risk");
    expect(calculateGoalProgress({ currentValue: 110, expectedValue: 100, excellenceValue: 110 }).status).toBe("exceeded");
  });

  it("calculates weighted review score", () => {
    expect(calculateReviewScore([{ score: 4, weight: 2 }, { score: 2, weight: 1 }])).toBe(3.3);
  });

  it("filters ranking by minimum sample size", () => {
    const ranking = buildResponsibleRanking(
      [
        { employeeId: "a", score: 90, sampleSize: 5, comparableGroup: "support" },
        { employeeId: "b", score: 80, sampleSize: 20, comparableGroup: "support" }
      ],
      10
    );
    expect(ranking).toHaveLength(1);
    expect(ranking[0].employeeId).toBe("b");
  });
});
