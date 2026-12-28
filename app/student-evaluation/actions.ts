"use server";

import { getEvaluationAttemptDetailAction as baseGetAttemptDetail } from "@/app/assessment-management/actions";

export async function getEvaluationAttemptDetailAction(
  ...args: Parameters<typeof baseGetAttemptDetail>
) {
  return baseGetAttemptDetail(...args);
}
