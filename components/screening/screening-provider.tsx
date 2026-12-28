"use client";

import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  createChildProfileAction,
  createScreeningAction,
  deleteScreeningAction,
  saveScreeningReviewAction,
  updateChildProfileAction,
  updateScreeningAction,
  type CreateChildProfileInput,
  type CreateScreeningInput,
  type SaveScreeningReviewInput,
  type UpdateChildProfileInput,
  type UpdateScreeningInput,
} from "@/app/(screening)/actions";
import type {
  ChildProfile,
  ScreeningRecord,
  ScreeningReview,
  ScreeningStudentOption,
} from "@/types/screening";
import type { AIConversationSession } from "@/types/ai-conversation";

export type ScreeningInitialData = {
  children: ChildProfile[];
  screenings: ScreeningRecord[];
  reviews: ScreeningReview[];
  students: ScreeningStudentOption[];
  aiSessions?: AIConversationSession[];
};

type ScreeningContextValue = {
  getChildren: () => ChildProfile[];
  getStudents: () => ScreeningStudentOption[];
  getScreenings: () => ScreeningRecord[];
  getScreeningById: (id: string) => ScreeningRecord | undefined;
  getChildById: (id: string) => ChildProfile | undefined;
  getScreeningsByStudent: (studentId: string) => ScreeningRecord[];
  getScreeningsByChild: (childId: string) => ScreeningRecord[];
  getReviewsByScreening: (screeningId: string) => ScreeningReview[];
  createChildProfile: (
    input: CreateChildProfileInput,
  ) => Promise<{ child: ChildProfile; message: string }>;
  updateChildProfile: (
    input: UpdateChildProfileInput,
  ) => Promise<{ child: ChildProfile; message: string }>;
  createScreening: (
    input: CreateScreeningInput,
  ) => Promise<{
    child: ChildProfile;
    screening: ScreeningRecord;
    message: string;
  }>;
  updateScreening: (
    input: UpdateScreeningInput,
  ) => Promise<{
    child: ChildProfile;
    screening: ScreeningRecord;
    message: string;
  }>;
  deleteScreening: (id: string) => Promise<{ message: string }>;
  saveReview: (
    input: SaveScreeningReviewInput,
  ) => Promise<{ review: ScreeningReview; message: string }>;
};

const ScreeningContext = createContext<ScreeningContextValue | null>(null);

export function ScreeningProvider({
  children,
  initialData,
}: {
  children: ReactNode;
  initialData: ScreeningInitialData;
}) {
  const [prevInitialData, setPrevInitialData] = useState(initialData);
  const [childProfiles, setChildProfiles] = useState<ChildProfile[]>(
    initialData.children,
  );
  const [screenings, setScreenings] = useState<ScreeningRecord[]>(
    initialData.screenings,
  );
  const [reviews, setReviews] = useState<ScreeningReview[]>(
    initialData.reviews,
  );
  const [students, setStudents] = useState<ScreeningStudentOption[]>(
    initialData.students,
  );

  if (prevInitialData !== initialData) {
    setPrevInitialData(initialData);
    setChildProfiles(initialData.children);
    setScreenings(initialData.screenings);
    setReviews(initialData.reviews);
    setStudents(initialData.students);
  }

  const value = useMemo<ScreeningContextValue>(
    () => ({
      getChildren: () => childProfiles,
      getStudents: () => students,
      getScreenings: () => screenings,
      getScreeningById: (id) =>
        screenings.find((screening) => screening.id === id),
      getChildById: (id) => childProfiles.find((child) => child.id === id),
      getScreeningsByStudent: (studentId) =>
        screenings.filter((screening) => screening.studentId === studentId),
      getScreeningsByChild: (childId) =>
        screenings.filter((screening) => screening.childId === childId),
      getReviewsByScreening: (screeningId) =>
        reviews
          .filter((review) => review.screeningId === screeningId)
          .sort((first, second) =>
            second.updatedAt.localeCompare(first.updatedAt),
          ),
      createChildProfile: async (input) => {
        const result = await createChildProfileAction(input);
        if (!result.ok) {
          throw new Error(result.message);
        }
        setChildProfiles((current) => {
          const exists = current.some((item) => item.id === result.child.id);
          return exists
            ? current.map((item) =>
                item.id === result.child.id ? result.child : item,
              )
            : [...current, result.child].sort((a, b) =>
                a.code.localeCompare(b.code),
              );
        });
        return { child: result.child, message: result.message };
      },
      updateChildProfile: async (input) => {
        const result = await updateChildProfileAction(input);
        if (!result.ok) {
          throw new Error(result.message);
        }
        setChildProfiles((current) =>
          current.map((item) =>
            item.id === result.child.id ? result.child : item,
          ),
        );
        return { child: result.child, message: result.message };
      },
      createScreening: async (input) => {
        const result = await createScreeningAction(input);
        if (!result.ok) {
          throw new Error(result.message);
        }
        setChildProfiles((current) => {
          const exists = current.some((item) => item.id === result.child.id);
          return exists
            ? current.map((item) =>
                item.id === result.child.id ? result.child : item,
              )
            : [...current, result.child].sort((a, b) =>
                a.code.localeCompare(b.code),
              );
        });
        setScreenings((current) => [result.screening, ...current]);
        return {
          child: result.child,
          screening: result.screening,
          message: result.message,
        };
      },
      updateScreening: async (input) => {
        const result = await updateScreeningAction(input);
        if (!result.ok) {
          throw new Error(result.message);
        }
        setChildProfiles((current) =>
          current.map((item) =>
            item.id === result.child.id ? result.child : item,
          ),
        );
        setScreenings((current) =>
          current.map((item) =>
            item.id === result.screening.id ? result.screening : item,
          ),
        );
        return {
          child: result.child,
          screening: result.screening,
          message: result.message,
        };
      },
      deleteScreening: async (id) => {
        const result = await deleteScreeningAction({ screeningId: id });
        if (!result.ok) {
          throw new Error(result.message);
        }
        setScreenings((current) =>
          current.filter((screening) => screening.id !== id),
        );
        setReviews((current) =>
          current.filter((review) => review.screeningId !== id),
        );
        return { message: result.message };
      },
      saveReview: async (input) => {
        const result = await saveScreeningReviewAction(input);
        if (!result.ok) {
          throw new Error(result.message);
        }
        setReviews((current) => {
          const exists = current.some((item) => item.id === result.review.id);
          return exists
            ? current.map((item) =>
                item.id === result.review.id ? result.review : item,
              )
            : [result.review, ...current];
        });
        setScreenings((current) =>
          current.map((screening) =>
            screening.id === input.screeningId
              ? {
                  ...screening,
                  reviewStatus: result.screeningReviewStatus,
                  updatedAt: result.review.updatedAt,
                }
              : screening,
          ),
        );
        return { review: result.review, message: result.message };
      },
    }),
    [childProfiles, reviews, screenings, students],
  );

  return (
    <ScreeningContext.Provider value={value}>
      {children}
    </ScreeningContext.Provider>
  );
}

export function useScreening() {
  const context = useContext(ScreeningContext);
  if (!context) {
    throw new Error(
      "useScreening harus digunakan di dalam ScreeningProvider.",
    );
  }

  return context;
}
