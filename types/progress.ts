export type CaseProgressState = {
  caseId: number;
  answers: Record<string, string>;
  unlockedTabs: number;
  updatedAt: string;
};

export type CaseProgressPayload = {
  caseId: number;
  answers: Record<string, string>;
  unlockedTabs: number;
};
