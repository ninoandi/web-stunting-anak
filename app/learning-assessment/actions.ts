"use server";

import {
  addAssessmentQuestionAction as baseAddQuestion,
  createAssessmentAction as baseCreateAssessment,
  deleteAssessmentAction as baseDeleteAssessment,
  deleteAssessmentQuestionAction as baseDeleteQuestion,
  getEvaluationAttemptDetailAction as baseGetAttemptDetail,
  loadManagedAssessmentQuestionsAction as baseLoadQuestions,
  setAssessmentStatusAction as baseSetStatus,
  updateAssessmentAction as baseUpdateAssessment,
  updateAssessmentQuestionAction as baseUpdateQuestion,
} from "@/app/assessment-management/actions";

export async function createAssessmentAction(
  ...args: Parameters<typeof baseCreateAssessment>
) {
  return baseCreateAssessment(...args);
}

export async function updateAssessmentAction(
  ...args: Parameters<typeof baseUpdateAssessment>
) {
  return baseUpdateAssessment(...args);
}

export async function setAssessmentStatusAction(
  ...args: Parameters<typeof baseSetStatus>
) {
  return baseSetStatus(...args);
}

export async function deleteAssessmentAction(
  ...args: Parameters<typeof baseDeleteAssessment>
) {
  return baseDeleteAssessment(...args);
}

export async function loadManagedAssessmentQuestionsAction(
  ...args: Parameters<typeof baseLoadQuestions>
) {
  return baseLoadQuestions(...args);
}

export async function addAssessmentQuestionAction(
  ...args: Parameters<typeof baseAddQuestion>
) {
  return baseAddQuestion(...args);
}

export async function updateAssessmentQuestionAction(
  ...args: Parameters<typeof baseUpdateQuestion>
) {
  return baseUpdateQuestion(...args);
}

export async function deleteAssessmentQuestionAction(
  ...args: Parameters<typeof baseDeleteQuestion>
) {
  return baseDeleteQuestion(...args);
}

export async function getEvaluationAttemptDetailAction(
  ...args: Parameters<typeof baseGetAttemptDetail>
) {
  return baseGetAttemptDetail(...args);
}
