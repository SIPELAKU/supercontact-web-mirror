"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { CheckCircle2, ThumbsDown, ThumbsUp, XCircle } from "lucide-react";
import type { AssistantOutcome, AssistantSuggestion } from "@/lib/api/assistant";
import { ASSISTANT_TEXT as text } from "@/lib/constants/assistant";
import type { AssistantChat } from "@/lib/hooks/useAssistantChat";
import { pageSuggestions, type AssistantReplyMessage, type UserMessage } from "@/lib/utils/assistantChat";
import { cn } from "@/lib/utils";
import { ActionCard } from "./ActionCard";
import { AssistantMarkdown } from "./AssistantMarkdown";
import { ContactCards } from "./ContactCards";
import { EditForm } from "./EditForm";
import { QuestionBox } from "./QuestionBox";
import { RobotIcon } from "./icons";

interface AssistantMessagesProps {
  chat: AssistantChat;
  suggestions: AssistantSuggestion[];
  onNavigate: () => void;
}

/** The conversation: greeting and suggestions, messages, cards, questions, forms, typing dots. */
export const AssistantMessages = ({ chat, suggestions, onNavigate }: AssistantMessagesProps) => {
  const { messages, waiting } = chat;
  const ask = (question: AssistantSuggestion) =>
    void chat.send(question.question, { article_id: question.article_id, id: question.id });

  // Only new messages slide in, not the whole chat each time the panel opens.
  const [alreadyThere] = useState(() => new Set(messages.map((message) => message.id)));

  // Follow the chat down, but start a long answer at its first line.
  const list = useRef<HTMLDivElement>(null);
  const newest = useRef<HTMLDivElement>(null);
  const firstScroll = useRef(true);
  useEffect(() => {
    const box = list.current;
    if (!box) return;
    const top = newest.current && !waiting ? newest.current.offsetTop - 12 : box.scrollHeight;
    box.scrollTo({ top, behavior: firstScroll.current ? "auto" : "smooth" });
    firstScroll.current = false;
  }, [messages.length, waiting]);

  return (
    <div
      ref={list}
      role="log"
      aria-live="polite"
      className={cn(
        "relative min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain bg-[#F7F8FB] p-3.5 text-[13.5px] leading-normal",
        "[&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-gray-300 [&::-webkit-scrollbar-track]:bg-transparent",
      )}
    >
      <Bubble>{text.greeting}</Bubble>

      {messages.map((message, index) => {
        const isLast = index === messages.length - 1;
        const isNew = !alreadyThere.has(message.id) && !message.restored;
        // Answers are shown in their question box; only a problem shows here.
        const answers = message.role === "user" && message.answers;
        if (answers && message.state !== "stopped" && message.state !== "failed") return null;
        return (
          <div
            key={message.id}
            ref={isLast ? newest : undefined}
            className={cn(
              isNew && (message.role === "user" ? "assistant-in-right" : "assistant-in-left"),
            )}
          >
            {message.role === "user" ? (
              <UserBubble
                message={message}
                onRetry={isLast && message.state === "failed" ? () => chat.retry(message.id) : undefined}
              />
            ) : (
              <Reply
                message={message}
                chat={chat}
                fresh={isNew}
                onAsk={waiting ? undefined : ask}
                // The question this reply could not answer is right above it.
                onRetry={isLast && message.unavailable ? () => chat.retry(messages[index - 1].id) : undefined}
                onNavigate={onNavigate}
              />
            )}
          </div>
        );
      })}

      {!waiting && <Questions questions={pageSuggestions(messages, suggestions)} onAsk={ask} />}

      {waiting && (
        <div className="assistant-rise">
          <Bubble>
            <span className="flex h-5 items-center gap-[3px]" role="img" aria-label={text.typing}>
              {[0, 1, 2].map((dot) => (
                <span
                  key={dot}
                  className="assistant-typing h-1.5 w-1.5 rounded-full bg-[#5479EE]"
                  style={{ animationDelay: `${dot * 0.2}s` }}
                />
              ))}
            </span>
          </Bubble>
        </div>
      )}
    </div>
  );
};

const OUTCOMES: Record<AssistantOutcome, { icon: typeof CheckCircle2; iconClass: string; bubbleClass: string }> = {
  done: { icon: CheckCircle2, iconClass: "text-green-700", bubbleClass: "border-green-200 bg-green-50" },
  failed: { icon: XCircle, iconClass: "text-red-600", bubbleClass: "border-red-200 bg-red-50" },
};

const Bubble = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div className="flex items-start gap-[7px]">
    <span className="flex h-[25px] w-[25px] shrink-0 items-center justify-center rounded-lg bg-[#5479EE] text-white">
      <RobotIcon className="h-[15px] w-[15px]" />
    </span>
    <div
      className={cn(
        "min-w-0 max-w-[85%] rounded-2xl rounded-tl-md border border-gray-200 bg-white px-3 py-2 text-gray-900 shadow-sm",
        className,
      )}
    >
      {children}
    </div>
  </div>
);

/** The assistant's sentence; after a card ran, with a ✓ or ✕ in front. */
const ReplyBubble = ({ message, onNavigate }: { message: AssistantReplyMessage; onNavigate: () => void }) => {
  const answer = <AssistantMarkdown onNavigate={onNavigate}>{message.text}</AssistantMarkdown>;
  const outcome = message.outcome && OUTCOMES[message.outcome];
  if (!outcome) return <Bubble>{answer}</Bubble>;
  const { icon: Icon, iconClass, bubbleClass } = outcome;
  return (
    <Bubble className={bubbleClass}>
      <div className="flex items-start gap-2">
        <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", iconClass)} aria-hidden />
        <span className="sr-only">{text.cardStatus[message.outcome!]}</span>
        <div className="min-w-0">{answer}</div>
      </div>
    </Bubble>
  );
};

const RetryButton = ({ onClick }: { onClick: () => void }) => (
  <button
    type="button"
    onClick={onClick}
    className="font-semibold text-[#4563C3] hover:underline dark:text-[var(--dk-accent)]"
  >
    {text.retry}
  </button>
);

interface QuestionsProps {
  questions: AssistantSuggestion[];
  // Missing while a reply is on its way: shown, not clickable.
  onAsk?: (question: AssistantSuggestion) => void;
}

const Questions = ({ questions, onAsk }: QuestionsProps) =>
  questions.length === 0 ? null : (
    <div className="ml-8 flex flex-wrap gap-1.5">
      {questions.map((question) => (
        <button
          key={question.id}
          type="button"
          disabled={!onAsk}
          onClick={() => onAsk?.(question)}
          className={cn(
            "assistant-rise max-w-full rounded-full border border-[#5479EE]/30 bg-white px-3 py-1.5 text-left text-[12.5px] font-semibold leading-tight text-[#4563C3] shadow-sm transition",
            "enabled:hover:border-transparent enabled:hover:bg-[#5479EE] enabled:hover:text-white",
            "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5479EE] disabled:opacity-55",
            "dark:text-[var(--dk-accent)]",
          )}
        >
          {question.question}
        </button>
      ))}
    </div>
  );

const UserBubble = ({ message, onRetry }: { message: UserMessage; onRetry?: () => void }) => (
  <div className="flex flex-col items-end gap-1">
    {!message.answers && (
      <p className="max-w-[80%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-[#5479EE] px-3 py-2 text-white">
        {message.text}
      </p>
    )}
    {message.state === "stopped" && <span className="text-[11px] text-gray-500">{text.stopped}</span>}
    {message.state === "failed" && (
      <span role="alert" className="flex gap-1.5 text-[11.5px] text-red-600">
        {text.failures[message.failure ?? "generic"]}
        {onRetry && <RetryButton onClick={onRetry} />}
      </span>
    )}
  </div>
);

interface ReplyProps {
  message: AssistantReplyMessage;
  chat: AssistantChat;
  // Came in while the chat is open.
  fresh: boolean;
  onAsk?: (question: AssistantSuggestion) => void;
  onRetry?: () => void;
  onNavigate: () => void;
}

/** One answer with everything that can hang under it. */
const Reply = ({ message, chat, fresh, onAsk, onRetry, onNavigate }: ReplyProps) => (
  <div className="space-y-2">
    <ReplyBubble message={message} onNavigate={onNavigate} />
    {message.contacts.length > 0 && (
      <div className="ml-8">
        <ContactCards contacts={message.contacts} onNavigate={onNavigate} />
      </div>
    )}
    {message.card && (
      <div className="ml-8">
        <ActionCard
          card={message.card}
          chatBusy={chat.waiting}
          onDecide={(option) => void chat.decide(message.id, option)}
          onType={(option, typed) => void chat.sendFromCard(message.id, option.id, typed)}
          onNavigate={onNavigate}
        />
      </div>
    )}
    {message.questionBox && (
      <QuestionBox
        box={message.questionBox}
        onAnswer={(answers) => void chat.answer(answers)}
        onSkip={() => chat.skip(message.id)}
      />
    )}
    {message.editForm && (
      <EditForm
        state={message.editForm}
        chatBusy={chat.waiting}
        fresh={fresh}
        onType={(key, value) => chat.typeInForm(message.id, key, value)}
        onPickRecord={(recordId) => chat.pickFormRecord(message.id, recordId)}
        onSubmit={() => void chat.submitForm(message.id)}
        onCancel={() => void chat.cancelForm(message.id)}
        onNavigate={onNavigate}
      />
    )}
    {message.logId && !message.unavailable && (
      <div className="ml-8 flex flex-wrap items-center gap-1.5">
        <VoteButton
          label={text.helpful}
          icon={ThumbsUp}
          picked={message.vote === true}
          onClick={() => void chat.vote(message.id, true)}
        />
        <VoteButton
          label={text.notHelpful}
          icon={ThumbsDown}
          picked={message.vote === false}
          onClick={() => void chat.vote(message.id, false)}
        />
        <span role="status" className="text-xs text-gray-500">
          {message.vote !== null && text.feedbackThanks}
        </span>
      </div>
    )}
    <Questions questions={message.followUps} onAsk={onAsk} />
    {onRetry && (
      <div className="ml-8 text-[12.5px]">
        <RetryButton onClick={onRetry} />
      </div>
    )}
  </div>
);

interface VoteButtonProps {
  label: string;
  icon: typeof ThumbsUp;
  picked: boolean;
  onClick: () => void;
}

const VoteButton = ({ label, icon: Icon, picked, onClick }: VoteButtonProps) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    aria-pressed={picked}
    onClick={onClick}
    className={cn(
      "flex h-[26px] w-[30px] items-center justify-center rounded-full border transition",
      "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5479EE]",
      picked
        ? "border-[#5479EE]/40 bg-[#5479EE]/10 text-[#5479EE] dark:text-[var(--dk-accent)]"
        : "border-gray-200 bg-white text-gray-400 hover:border-[#5479EE]/40 hover:text-[#5479EE]",
    )}
  >
    <Icon className="h-3.5 w-3.5" aria-hidden />
  </button>
);
