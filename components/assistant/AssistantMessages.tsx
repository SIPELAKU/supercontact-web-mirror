"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ThumbsDown, ThumbsUp } from "lucide-react";
import type { AssistantSuggestion } from "@/lib/api/assistant";
import { ASSISTANT_TEXT as text } from "@/lib/constants/assistant";
import type { AssistantChat } from "@/lib/hooks/useAssistantChat";
import type { AssistantReplyMessage, UserMessage } from "@/lib/utils/assistantChat";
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
      {messages.length === 0 && <Questions questions={suggestions} onAsk={ask} />}

      {messages.map((message, index) => {
        const isLast = index === messages.length - 1;
        // Answers are shown in their question box; only a problem shows here.
        const answers = message.role === "user" && message.answers;
        if (answers && message.state !== "stopped" && message.state !== "failed") return null;
        return (
          <div
            key={message.id}
            ref={isLast ? newest : undefined}
            className={cn(
              !alreadyThere.has(message.id) && (message.role === "user" ? "assistant-in-right" : "assistant-in-left"),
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
                fresh={!alreadyThere.has(message.id)}
                onAsk={waiting ? undefined : ask}
                // The question this reply could not answer is right above it.
                onRetry={isLast && message.unavailable ? () => chat.retry(messages[index - 1].id) : undefined}
                onNavigate={onNavigate}
              />
            )}
          </div>
        );
      })}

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

const Bubble = ({ children }: { children: ReactNode }) => (
  <div className="flex items-start gap-[7px]">
    <span className="flex h-[25px] w-[25px] shrink-0 items-center justify-center rounded-lg bg-[#5479EE] text-white">
      <RobotIcon className="h-[15px] w-[15px]" />
    </span>
    <div className="min-w-0 max-w-[85%] rounded-2xl rounded-tl-md border border-gray-200 bg-white px-3 py-2 text-gray-900 shadow-sm">
      {children}
    </div>
  </div>
);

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
    <Bubble>
      <AssistantMarkdown onNavigate={onNavigate}>{message.text}</AssistantMarkdown>
    </Bubble>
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
      <div className="ml-8 flex gap-1.5">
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
