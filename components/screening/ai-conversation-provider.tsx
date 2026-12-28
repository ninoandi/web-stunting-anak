"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  sendAIMessageAction,
  startAIConversationAction,
} from "@/app/(screening)/actions";
import { useAuth } from "@/components/auth/auth-provider";
import { useScreening } from "@/components/screening/screening-provider";
import { canViewScreening } from "@/lib/utils/screening";
import type {
  AIConversation,
  AIConversationSession,
} from "@/types/ai-conversation";
import type { AIMessage } from "@/types/ai-message";
import type { UserRole } from "@/types/user";

export type AIConversationViewer = {
  id: string;
  role: UserRole;
};

type AIConversationContextValue = {
  getConversationsForScreening: (
    screeningId: string,
    viewer: AIConversationViewer,
  ) => AIConversation[];
  getConversationSession: (
    conversationId: string,
    screeningId: string,
    viewer: AIConversationViewer,
  ) => AIConversationSession | undefined;
  createConversation: (screeningId: string) => Promise<AIConversation>;
  sendMessage: (
    conversationId: string,
    content: string,
  ) => Promise<{
    userMessage: AIMessage;
    assistantMessage: AIMessage;
  }>;
};

const AIConversationContext =
  createContext<AIConversationContextValue | null>(null);

const EMPTY_SESSIONS: AIConversationSession[] = [];

function canViewSession(
  session: AIConversationSession,
  screeningId: string,
  viewer: AIConversationViewer,
) {
  if (session.conversation.screeningId !== screeningId) {
    return false;
  }

  if (
    session.conversation.ownerId === viewer.id &&
    session.conversation.ownerRole === viewer.role
  ) {
    return true;
  }

  return (
    viewer.role === "admin" ||
    (viewer.role === "dosen" &&
      session.conversation.ownerRole === "mahasiswa")
  );
}

export function AIConversationProvider({
  children,
  initialSessions = EMPTY_SESSIONS,
}: {
  children: ReactNode;
  initialSessions?: AIConversationSession[];
}) {
  const { user } = useAuth();
  const { getScreeningById } = useScreening();
  const [prevInitialSessions, setPrevInitialSessions] =
    useState(initialSessions);
  const [sessions, setSessions] =
    useState<AIConversationSession[]>(initialSessions);

  if (prevInitialSessions !== initialSessions) {
    setPrevInitialSessions(initialSessions);
    setSessions(initialSessions);
  }

  const canAccessScreening = useCallback(
    (screeningId: string, viewer: AIConversationViewer) => {
      const screening = getScreeningById(screeningId);
      return Boolean(
        user &&
          user.id === viewer.id &&
          user.role === viewer.role &&
          screening &&
          canViewScreening(screening, user),
      );
    },
    [getScreeningById, user],
  );

  const value = useMemo<AIConversationContextValue>(
    () => ({
      getConversationsForScreening: (screeningId, viewer) => {
        if (!canAccessScreening(screeningId, viewer)) return [];

        return sessions
          .filter((session) => canViewSession(session, screeningId, viewer))
          .map(({ conversation }) => conversation)
          .sort((first, second) =>
            second.updatedAt.localeCompare(first.updatedAt),
          );
      },
      getConversationSession: (conversationId, screeningId, viewer) => {
        if (!canAccessScreening(screeningId, viewer)) return undefined;

        return sessions.find(
          (session) =>
            session.conversation.id === conversationId &&
            canViewSession(session, screeningId, viewer),
        );
      },
      createConversation: async (screeningId) => {
        const result = await startAIConversationAction({ screeningId });
        if (!result.ok) {
          throw new Error(result.message);
        }

        setSessions((current) => [result.session, ...current]);
        return result.session.conversation;
      },
      sendMessage: async (conversationId, content) => {
        const result = await sendAIMessageAction({
          conversationId,
          content,
        });
        if (!result.ok) {
          throw new Error(result.message);
        }

        setSessions((current) =>
          current.map((session) =>
            session.conversation.id === conversationId
              ? {
                  ...session,
                  conversation: {
                    ...session.conversation,
                    title: result.conversationTitle,
                    updatedAt: result.updatedAt,
                  },
                  context: {
                    ...session.context,
                    summary: result.contextSummary,
                    lastUpdatedAt: result.updatedAt,
                  },
                  messages: [
                    ...session.messages,
                    result.userMessage,
                    result.assistantMessage,
                  ],
                }
              : session,
          ),
        );

        return {
          userMessage: result.userMessage,
          assistantMessage: result.assistantMessage,
        };
      },
    }),
    [canAccessScreening, sessions],
  );

  return (
    <AIConversationContext.Provider value={value}>
      {children}
    </AIConversationContext.Provider>
  );
}

export function useAIConversations() {
  const context = useContext(AIConversationContext);
  if (!context) {
    throw new Error(
      "useAIConversations harus digunakan di dalam AIConversationProvider.",
    );
  }

  return context;
}
