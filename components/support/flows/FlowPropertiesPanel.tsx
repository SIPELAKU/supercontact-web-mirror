"use client";

// components/support/flows/FlowPropertiesPanel.tsx
// Right-hand inspector of the Flow Studio: edits the selected node's data
// (or a selected edge's Ya/Tidak branch), and the flow-level trigger config
// when the trigger node is selected. All edits mutate studio-local state;
// nothing is persisted until "Save draft" in the toolbar.

import { Fragment, useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { AppButton } from "@/components/ui/app-button";
import { AppSelect } from "@/components/ui/app-select";
import { AppTextarea } from "@/components/ui/app-textarea";
import { AppInput } from "@/components/ui/app-input";
import { useConversationQueues } from "@/lib/hooks/useAgents";
import { useT } from "@/lib/hooks/useT";
import { formatText, valueLabel } from "@/lib/utils/language";
import type {
    ConditionKind,
    FlowChannel,
    FlowEdgeBranch,
    FlowStatus,
    FlowTriggerConfig,
    FlowTriggerType,
    MenuOption,
    TicketActionKind,
    TicketPriority,
} from "@/lib/api/flows";
import {
    branchLabel,
    branchesForNodeType,
    type StudioEdge,
    type StudioNode,
    type StudioNodeData,
} from "./flowGraph";

// The API values; their labels come from the dictionary (t.flows.*).
export const TRIGGER_TYPES: FlowTriggerType[] = ["inbound_first", "keyword", "off_hours", "no_agent_online"];

const CONDITION_KINDS: ConditionKind[] = ["keyword", "business_hours", "channel"];

const TICKET_ACTIONS: TicketActionKind[] = ["create_ticket", "set_priority", "add_tag"];

const TICKET_PRIORITIES: TicketPriority[] = ["Urgent", "High", "Medium", "Low"];

const MENU_MIN_OPTIONS = 2;
const MENU_MAX_OPTIONS = 5;

// Mirrors DELAY_MINUTES_RANGE in flow_engine_service.py - the server rejects
// anything outside it, so the editor warns before the save round-trip.
const DELAY_MIN_MINUTES = 1;
const DELAY_MAX_MINUTES = 1440;

const VARIABLE_HINTS = ["{{contact_name}}", "{{company_name}}"];

// Every channel the FlowEngine runs on (F3 completed the set). These are also
// the raw channel strings a channel-condition compares the inbound channel
// against. Labels: t.flows.channels.
export const FLOW_CHANNELS: FlowChannel[] = ["whatsapp", "web_widget", "email", "sms", "messenger", "instagram"];

/** A sentence with {tokens} replaced by elements (coloured branch names). */
function richText(text: string, tokens: Record<string, React.ReactNode>): React.ReactNode {
    return text.split(/(\{\w+\})/).map((part, index) => {
        const key = part.slice(1, -1);
        return /^\{\w+\}$/.test(part) && Object.prototype.hasOwnProperty.call(tokens, key) ? (
            <Fragment key={index}>{tokens[key]}</Fragment>
        ) : (
            part
        );
    });
}

/** Chip-style multi-keyword editor (Enter or comma adds, X removes). */
export function KeywordsInput({
    value,
    onChange,
    placeholder,
}: {
    value: string[];
    onChange: (next: string[]) => void;
    placeholder?: string;
}) {
    const text = useT().t.flows.keywords;
    const [draft, setDraft] = useState("");

    const commit = () => {
        const kw = draft.trim();
        if (!kw) return;
        if (!value.some((v) => v.toLowerCase() === kw.toLowerCase())) {
            onChange([...value, kw]);
        }
        setDraft("");
    };

    return (
        <div>
            {value.length > 0 && (
                <div className="mb-2 flex flex-wrap gap-1.5">
                    {value.map((kw) => (
                        <span
                            key={kw}
                            className="inline-flex items-center gap-1 rounded-full bg-[#5479EE]/10 px-2.5 py-0.5 text-xs font-medium text-[#3f5fd0]"
                        >
                            {kw}
                            <button
                                type="button"
                                aria-label={formatText(text.remove, { keyword: kw })}
                                onClick={() => onChange(value.filter((v) => v !== kw))}
                                className="text-[#3f5fd0]/60 hover:text-[#3f5fd0]"
                            >
                                <X size={12} />
                            </button>
                        </span>
                    ))}
                </div>
            )}
            <AppInput
                isBgWhite
                fullWidth
                placeholder={placeholder ?? text.placeholder}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === ",") {
                        e.preventDefault();
                        commit();
                    }
                }}
                onBlur={commit}
            />
        </div>
    );
}

function PanelSection({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-400">{title}</h3>
            {children}
        </div>
    );
}

interface FlowPropertiesPanelProps {
    selectedNode: StudioNode | null;
    selectedEdge: StudioEdge | null;
    /** Type of the selected edge's source node (condition/kb_answer/menu enable the branch picker). */
    selectedEdgeSourceType: string | null;
    /** Data of that source node - a menu's option keys ARE its branch vocabulary. */
    selectedEdgeSourceData?: StudioNodeData | null;
    triggerConfig: FlowTriggerConfig;
    channelScope: string[];
    status: FlowStatus;
    onTriggerConfigChange: (config: FlowTriggerConfig) => void;
    onNodeDataChange: (nodeId: string, patch: Partial<StudioNodeData>) => void;
    onEdgeBranchChange: (edgeId: string, branch: FlowEdgeBranch) => void;
    onDeleteNode: (nodeId: string) => void;
    onDeleteEdge: (edgeId: string) => void;
}

export default function FlowPropertiesPanel({
    selectedNode,
    selectedEdge,
    selectedEdgeSourceType,
    selectedEdgeSourceData,
    triggerConfig,
    channelScope,
    status,
    onTriggerConfigChange,
    onNodeDataChange,
    onEdgeBranchChange,
    onDeleteNode,
    onDeleteEdge,
}: FlowPropertiesPanelProps) {
    const { t } = useT();
    const flows = t.flows;
    const text = flows.panel;
    const { data: queues, isError: queuesError } = useConversationQueues(false);
    const yesLabel = <span className="font-semibold text-green-700">{flows.branches.yes}</span>;
    const noLabel = <span className="font-semibold text-red-600">{flows.branches.no}</span>;
    const foundLabel = <span className="font-semibold text-green-700">{flows.branches.found}</span>;
    const notFoundLabel = <span className="font-semibold text-red-600">{flows.branches.not_found}</span>;
    const deleteNodeButton = (nodeId: string) => (
        <AppButton
            variantStyle="danger"
            fullWidth
            startIcon={<Trash2 size={14} />}
            onClick={() => onDeleteNode(nodeId)}
        >
            {text.deleteNode}
        </AppButton>
    );

    // ---- Edge selected -----------------------------------------------------
    if (!selectedNode && selectedEdge) {
        const branch = selectedEdge.data?.branch;
        // Branching sources expose their branch vocabulary as a picker:
        // condition -> yes/no, kb_answer -> found/not_found (first entry is
        // the "positive" branch, green; second is the negative, red), and
        // menu -> its own option keys, which have no polarity.
        const isMenuSource = selectedEdgeSourceType === "menu";
        const branchChoices = branchesForNodeType(
            selectedEdgeSourceType ?? undefined,
            selectedEdgeSourceData ?? undefined
        );
        const menuOptions = Array.isArray(selectedEdgeSourceData?.options)
            ? selectedEdgeSourceData!.options!
            : [];
        return (
            <div className="space-y-6 p-4">
                <PanelSection title={text.connection.title}>
                    {branchChoices.length > 0 ? (
                        <>
                            <p className="text-sm text-gray-600">
                                {isMenuSource
                                    ? text.connection.menuQuestion
                                    : selectedEdgeSourceType === "kb_answer"
                                      ? text.connection.kbQuestion
                                      : text.connection.conditionQuestion}
                            </p>
                            <div className={isMenuSource ? "flex flex-col gap-2" : "flex gap-2"}>
                                {branchChoices.map((b, index) => {
                                    const active = branch === b;
                                    const menuLabel = menuOptions.find(
                                        (o) => o && o.key === b
                                    )?.label;
                                    return (
                                        <button
                                            key={b}
                                            type="button"
                                            onClick={() => onEdgeBranchChange(selectedEdge.id, b)}
                                            className={`flex-1 rounded-lg border px-3 py-2 text-sm font-semibold transition-colors ${
                                                active
                                                    ? isMenuSource
                                                        ? "border-[#5479EE] bg-[#5479EE]/10 text-[#3f5fd0]"
                                                        : index === 0
                                                          ? "border-green-600 bg-green-50 text-green-700"
                                                          : "border-red-500 bg-red-50 text-red-600"
                                                    : "border-gray-200 bg-white text-gray-500 hover:bg-gray-50"
                                            }`}
                                        >
                                            {isMenuSource
                                                ? `${b}${menuLabel ? ` · ${menuLabel}` : ""}`
                                                : branchLabel(b, flows.branches)}
                                        </button>
                                    );
                                })}
                            </div>
                            {isMenuSource && (
                                <p className="text-xs text-gray-400">{text.connection.menuHint}</p>
                            )}
                        </>
                    ) : (
                        <p className="text-sm text-gray-600">{text.connection.simple}</p>
                    )}
                </PanelSection>
                <AppButton
                    variantStyle="danger"
                    fullWidth
                    startIcon={<Trash2 size={14} />}
                    onClick={() => onDeleteEdge(selectedEdge.id)}
                >
                    {text.connection.delete}
                </AppButton>
            </div>
        );
    }

    // ---- Nothing selected --------------------------------------------------
    if (!selectedNode) {
        return (
            <div className="space-y-6 p-4">
                <PanelSection title={text.flow.title}>
                    <div className="space-y-2 text-sm text-gray-600">
                        <p>
                            {text.flow.channels}{" "}
                            <span className="font-medium text-gray-800">
                                {channelScope.length > 0
                                    ? channelScope.map((c) => valueLabel(flows.channels, c)).join(", ")
                                    : text.flow.none}
                            </span>
                        </p>
                        <p>
                            {text.flow.status}{" "}
                            <span className="font-medium text-gray-800">
                                {valueLabel(flows.statuses, status)}
                            </span>
                        </p>
                    </div>
                </PanelSection>
                <PanelSection title={text.tips.title}>
                    <ul className="list-disc space-y-1.5 pl-4 text-xs text-gray-500">
                        <li>{text.tips.select}</li>
                        <li>{text.tips.add}</li>
                        <li>{text.tips.connect}</li>
                        <li>{text.tips.delete}</li>
                    </ul>
                </PanelSection>
            </div>
        );
    }

    const data = selectedNode.data ?? {};

    // ---- Trigger node: edits flow-level trigger_config --------------------
    if (selectedNode.type === "trigger") {
        const keywords = Array.isArray(triggerConfig.keywords) ? triggerConfig.keywords : [];
        return (
            <div className="space-y-6 p-4">
                <PanelSection title={flows.nodes.trigger.name}>
                    <p className="text-xs text-gray-500">{text.trigger.intro}</p>
                    <AppSelect
                        isBgWhite
                        fullWidth
                        label={text.trigger.type}
                        value={triggerConfig.type ?? "inbound_first"}
                        options={TRIGGER_TYPES.map((value) => ({ value, label: flows.triggers[value] }))}
                        onChange={(e) =>
                            onTriggerConfigChange({
                                ...triggerConfig,
                                type: e.target.value as FlowTriggerType,
                            })
                        }
                    />
                    {triggerConfig.type === "keyword" && (
                        <div>
                            <p className="mb-1.5 text-sm font-medium text-gray-600">{text.trigger.keywords}</p>
                            <KeywordsInput
                                value={keywords}
                                onChange={(next) =>
                                    onTriggerConfigChange({ ...triggerConfig, keywords: next })
                                }
                            />
                        </div>
                    )}
                </PanelSection>
                <p className="text-xs text-gray-400">{text.trigger.undeletable}</p>
            </div>
        );
    }

    // ---- Send Message node -------------------------------------------------
    if (selectedNode.type === "send_message") {
        const messageText = typeof data.text === "string" ? data.text : "";
        return (
            <div className="space-y-6 p-4">
                <PanelSection title={flows.nodes.send_message.name}>
                    <AppTextarea
                        isBgWhite
                        fullWidth
                        label={text.sendMessage.text}
                        rows={5}
                        placeholder={text.sendMessage.placeholder}
                        value={messageText}
                        onChange={(e) => onNodeDataChange(selectedNode.id, { text: e.target.value })}
                    />
                    <div>
                        <p className="mb-1.5 text-xs text-gray-500">{text.sendMessage.insertVariable}</p>
                        <div className="flex flex-wrap gap-1.5">
                            {VARIABLE_HINTS.map((v) => (
                                <button
                                    key={v}
                                    type="button"
                                    onClick={() =>
                                        onNodeDataChange(selectedNode.id, {
                                            text: messageText ? `${messageText} ${v}` : v,
                                        })
                                    }
                                    className="rounded-full border border-[#5479EE]/30 bg-[#5479EE]/5 px-2.5 py-1 font-mono text-[11px] text-[#3f5fd0] hover:bg-[#5479EE]/15"
                                >
                                    {v}
                                </button>
                            ))}
                        </div>
                    </div>
                </PanelSection>
                {deleteNodeButton(selectedNode.id)}
            </div>
        );
    }

    // ---- Condition node ----------------------------------------------------
    if (selectedNode.type === "condition") {
        const kind: ConditionKind =
            data.kind === "business_hours" || data.kind === "channel" ? data.kind : "keyword";
        const keywords = Array.isArray(data.keywords) ? (data.keywords as string[]) : [];
        const channels = Array.isArray(data.channels) ? (data.channels as string[]) : [];
        return (
            <div className="space-y-6 p-4">
                <PanelSection title={flows.nodes.condition.name}>
                    <AppSelect
                        isBgWhite
                        fullWidth
                        label={text.condition.type}
                        value={kind}
                        options={CONDITION_KINDS.map((value) => ({ value, label: flows.conditionKinds[value] }))}
                        onChange={(e) =>
                            onNodeDataChange(selectedNode.id, {
                                kind: e.target.value as ConditionKind,
                            })
                        }
                    />
                    {kind === "keyword" && (
                        <div>
                            <p className="mb-1.5 text-sm font-medium text-gray-600">
                                {text.condition.keywords}{" "}
                                <span className="font-normal text-gray-400">{text.condition.matchAny}</span>
                            </p>
                            <KeywordsInput
                                value={keywords}
                                onChange={(next) =>
                                    onNodeDataChange(selectedNode.id, { keywords: next, match: "any" })
                                }
                            />
                        </div>
                    )}
                    {kind === "channel" && (
                        <div>
                            <p className="mb-1.5 text-sm font-medium text-gray-600">
                                {text.condition.channels}{" "}
                                <span className="font-normal text-gray-400">{text.condition.matchAny}</span>
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                                {FLOW_CHANNELS.map((channel) => {
                                    const selected = channels.includes(channel);
                                    return (
                                        <button
                                            key={channel}
                                            type="button"
                                            aria-pressed={selected}
                                            onClick={() =>
                                                onNodeDataChange(selectedNode.id, {
                                                    channels: selected
                                                        ? channels.filter((c) => c !== channel)
                                                        : [...channels, channel],
                                                })
                                            }
                                            className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                                                selected
                                                    ? "border-[#5479EE] bg-[#5479EE]/10 text-[#3f5fd0]"
                                                    : "border-gray-200 bg-white text-gray-500 hover:bg-gray-50"
                                            }`}
                                        >
                                            {flows.channels[channel]}
                                        </button>
                                    );
                                })}
                            </div>
                            <p className="mt-1.5 text-xs text-gray-500">
                                {richText(text.condition.channelHint, { yes: yesLabel })}
                            </p>
                        </div>
                    )}
                    <p className="text-xs text-gray-500">
                        {richText(text.condition.branchHint, { yes: yesLabel, no: noLabel })}
                    </p>
                </PanelSection>
                {deleteNodeButton(selectedNode.id)}
            </div>
        );
    }

    // ---- Handoff node ------------------------------------------------------
    if (selectedNode.type === "handoff") {
        const queueId = typeof data.queue_id === "string" ? data.queue_id : "";
        const note = typeof data.note === "string" ? data.note : "";
        const queueOptions = [
            { value: "", label: text.handoff.defaultQueue },
            ...(queues ?? []).map((q) => ({ value: q.id, label: q.name })),
        ];
        return (
            <div className="space-y-6 p-4">
                <PanelSection title={text.handoff.title}>
                    {queuesError ? (
                        // Queue listing needs omnichannel:use; fall back to a
                        // raw id field so the node stays editable regardless.
                        <AppInput
                            isBgWhite
                            fullWidth
                            label={text.handoff.queueId}
                            placeholder={text.handoff.queueIdPlaceholder}
                            value={queueId}
                            onChange={(e) =>
                                onNodeDataChange(selectedNode.id, {
                                    queue_id: e.target.value.trim() || null,
                                })
                            }
                        />
                    ) : (
                        <AppSelect
                            isBgWhite
                            fullWidth
                            label={text.handoff.queue}
                            value={queueId}
                            options={queueOptions}
                            onChange={(e) =>
                                onNodeDataChange(selectedNode.id, {
                                    queue_id: (e.target.value as string) || null,
                                })
                            }
                        />
                    )}
                    <AppTextarea
                        isBgWhite
                        fullWidth
                        label={text.handoff.note}
                        rows={3}
                        placeholder={text.handoff.notePlaceholder}
                        value={note}
                        onChange={(e) => onNodeDataChange(selectedNode.id, { note: e.target.value })}
                    />
                </PanelSection>
                {deleteNodeButton(selectedNode.id)}
            </div>
        );
    }

    // ---- KB Answer node ----------------------------------------------------
    if (selectedNode.type === "kb_answer") {
        const grounding = data.grounding === "internal" ? "internal" : "public";
        const maxArticles = typeof data.max_articles === "number" ? data.max_articles : null;
        const minConfidence = typeof data.min_confidence === "number" ? data.min_confidence : null;
        const fallbackText = typeof data.fallback_text === "string" ? data.fallback_text : "";
        // Backend rule: a flow scoped to web_widget may only ground on PUBLIC
        // articles (visitors must never see internal-only content).
        const widgetScoped = channelScope.includes("web_widget");
        const groundingOptions = [
            { value: "public", label: text.kbAnswer.groundingPublic },
            {
                value: "internal",
                label: text.kbAnswer.groundingInternal,
                disabled: widgetScoped,
            },
        ];
        return (
            <div className="space-y-6 p-4">
                <PanelSection title={flows.nodes.kb_answer.name}>
                    <p className="text-xs text-gray-500">
                        {richText(text.kbAnswer.intro, { found: foundLabel, notFound: notFoundLabel })}
                    </p>
                    <AppSelect
                        isBgWhite
                        fullWidth
                        label={text.kbAnswer.grounding}
                        value={grounding}
                        options={groundingOptions}
                        onChange={(e) =>
                            onNodeDataChange(selectedNode.id, {
                                grounding: e.target.value === "internal" ? "internal" : "public",
                            })
                        }
                    />
                    {widgetScoped && (
                        <p className="text-xs text-gray-500">
                            {richText(text.kbAnswer.widgetRule, {
                                channel: <span className="font-medium">{flows.channels.web_widget}</span>,
                                public: <span className="font-medium">{flows.nodes.kb_answer.public}</span>,
                            })}
                        </p>
                    )}
                    {widgetScoped && grounding === "internal" && (
                        <p className="text-xs font-medium text-amber-600">{text.kbAnswer.widgetConflict}</p>
                    )}
                    <AppInput
                        isBgWhite
                        fullWidth
                        type="number"
                        label={text.kbAnswer.maxArticles}
                        inputProps={{ min: 1, max: 5, step: 1 }}
                        value={maxArticles ?? ""}
                        onChange={(e) => {
                            const raw = e.target.value;
                            onNodeDataChange(selectedNode.id, {
                                max_articles: raw === "" ? undefined : Number(raw),
                            });
                        }}
                    />
                    <AppInput
                        isBgWhite
                        fullWidth
                        type="number"
                        label={text.kbAnswer.minConfidence}
                        inputProps={{ min: 0, max: 1, step: 0.05 }}
                        value={minConfidence ?? ""}
                        onChange={(e) => {
                            const raw = e.target.value;
                            onNodeDataChange(selectedNode.id, {
                                min_confidence: raw === "" ? undefined : Number(raw),
                            });
                        }}
                    />
                    <AppTextarea
                        isBgWhite
                        fullWidth
                        label={text.kbAnswer.fallback}
                        rows={3}
                        placeholder={text.kbAnswer.fallbackPlaceholder}
                        value={fallbackText}
                        onChange={(e) =>
                            onNodeDataChange(selectedNode.id, { fallback_text: e.target.value })
                        }
                    />
                    <p className="text-xs text-gray-500">
                        {formatText(text.kbAnswer.fallbackHint, { notFound: flows.branches.not_found })}
                    </p>
                </PanelSection>
                {deleteNodeButton(selectedNode.id)}
            </div>
        );
    }

    // ---- Menu / Quick Reply node -------------------------------------------
    if (selectedNode.type === "menu") {
        const prompt = typeof data.prompt === "string" ? data.prompt : "";
        const options: MenuOption[] = Array.isArray(data.options)
            ? (data.options as MenuOption[]).map((o) => ({
                  key: String(o?.key ?? ""),
                  label: String(o?.label ?? ""),
              }))
            : [];

        const setOptions = (next: MenuOption[]) =>
            onNodeDataChange(selectedNode.id, { options: next });

        const addOption = () => {
            if (options.length >= MENU_MAX_OPTIONS) return;
            // Auto-key: the first unused number 1..5.
            const used = new Set(options.map((o) => o.key.trim()));
            let key = String(options.length + 1);
            for (let i = 1; i <= MENU_MAX_OPTIONS; i += 1) {
                if (!used.has(String(i))) {
                    key = String(i);
                    break;
                }
            }
            setOptions([...options, { key, label: "" }]);
        };

        return (
            <div className="space-y-6 p-4">
                <PanelSection title={text.menu.title}>
                    <AppTextarea
                        isBgWhite
                        fullWidth
                        label={text.menu.prompt}
                        rows={3}
                        placeholder={text.menu.promptPlaceholder}
                        value={prompt}
                        onChange={(e) => onNodeDataChange(selectedNode.id, { prompt: e.target.value })}
                    />
                    <div>
                        <p className="mb-1.5 text-sm font-medium text-gray-600">
                            {text.menu.options}{" "}
                            <span className="font-normal text-gray-400">
                                ({MENU_MIN_OPTIONS}-{MENU_MAX_OPTIONS})
                            </span>
                        </p>
                        <div className="space-y-2">
                            {options.map((option, index) => (
                                <div key={index} className="flex items-center gap-2">
                                    <div className="w-14 shrink-0">
                                        <AppInput
                                            isBgWhite
                                            fullWidth
                                            aria-label={formatText(text.menu.optionKey, { n: index + 1 })}
                                            placeholder="1"
                                            value={option.key}
                                            onChange={(e) =>
                                                setOptions(
                                                    options.map((o, i) =>
                                                        i === index ? { ...o, key: e.target.value } : o
                                                    )
                                                )
                                            }
                                        />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <AppInput
                                            isBgWhite
                                            fullWidth
                                            aria-label={formatText(text.menu.optionLabel, { n: index + 1 })}
                                            placeholder={text.menu.optionLabelPlaceholder}
                                            value={option.label}
                                            onChange={(e) =>
                                                setOptions(
                                                    options.map((o, i) =>
                                                        i === index ? { ...o, label: e.target.value } : o
                                                    )
                                                )
                                            }
                                        />
                                    </div>
                                    <button
                                        type="button"
                                        aria-label={formatText(text.menu.removeOption, { n: index + 1 })}
                                        disabled={options.length <= MENU_MIN_OPTIONS}
                                        onClick={() => setOptions(options.filter((_, i) => i !== index))}
                                        className="shrink-0 rounded-md p-1.5 text-gray-400 transition-colors hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-gray-400"
                                    >
                                        <Trash2 size={15} />
                                    </button>
                                </div>
                            ))}
                        </div>
                        <div className="mt-2">
                            <AppButton
                                variantStyle="outline"
                                size="small"
                                startIcon={<Plus size={14} />}
                                disabled={options.length >= MENU_MAX_OPTIONS}
                                onClick={addOption}
                            >
                                {text.menu.addOption}
                            </AppButton>
                        </div>
                    </div>
                    <div className="rounded-lg bg-sky-50 px-3 py-2 text-xs text-sky-800">
                        {richText(text.menu.help, {
                            waits: <span className="font-semibold">{text.menu.waits}</span>,
                        })}
                    </div>
                </PanelSection>
                {deleteNodeButton(selectedNode.id)}
            </div>
        );
    }

    // ---- Ticket Action node ------------------------------------------------
    if (selectedNode.type === "ticket_action") {
        const action: TicketActionKind =
            data.action === "set_priority" || data.action === "add_tag"
                ? data.action
                : "create_ticket";
        const priority: TicketPriority =
            data.priority === "Urgent" || data.priority === "High" || data.priority === "Low"
                ? data.priority
                : "Medium";
        const tag = typeof data.tag === "string" ? data.tag : "";
        return (
            <div className="space-y-6 p-4">
                <PanelSection title={flows.nodes.ticket_action.name}>
                    <AppSelect
                        isBgWhite
                        fullWidth
                        label={text.ticketAction.action}
                        value={action}
                        options={TICKET_ACTIONS.map((value) => ({ value, label: flows.ticketActions[value] }))}
                        onChange={(e) =>
                            onNodeDataChange(selectedNode.id, {
                                action: e.target.value as TicketActionKind,
                            })
                        }
                    />
                    {action === "set_priority" && (
                        <AppSelect
                            isBgWhite
                            fullWidth
                            label={text.ticketAction.priority}
                            value={priority}
                            options={TICKET_PRIORITIES.map((value) => ({ value, label: t.tickets.priorities[value] }))}
                            onChange={(e) =>
                                onNodeDataChange(selectedNode.id, {
                                    priority: e.target.value as TicketPriority,
                                })
                            }
                        />
                    )}
                    {action === "add_tag" && (
                        <AppInput
                            isBgWhite
                            fullWidth
                            label={text.ticketAction.tag}
                            placeholder={text.ticketAction.tagPlaceholder}
                            value={tag}
                            onChange={(e) =>
                                onNodeDataChange(selectedNode.id, { tag: e.target.value })
                            }
                        />
                    )}
                    <p className="text-xs text-gray-500">{text.ticketAction.descriptions[action]}</p>
                </PanelSection>
                {deleteNodeButton(selectedNode.id)}
            </div>
        );
    }

    if (selectedNode.type === "delay") {
        const rawMinutes = Number(data.minutes);
        const minutes = Number.isFinite(rawMinutes) ? Math.round(rawMinutes) : 15;
        return (
            <div className="space-y-6 p-4">
                <PanelSection title={flows.nodes.delay.name}>
                    <AppInput
                        isBgWhite
                        fullWidth
                        type="number"
                        label={text.delay.wait}
                        value={String(minutes)}
                        onChange={(e) => {
                            const raw = e.target.value.trim();
                            // Number("") is 0, which would quietly save an
                            // out-of-range delay the server then rejects.
                            const next = raw === "" ? NaN : Number(raw);
                            onNodeDataChange(selectedNode.id, {
                                minutes: Number.isFinite(next)
                                    ? Math.max(
                                          DELAY_MIN_MINUTES,
                                          Math.min(DELAY_MAX_MINUTES, Math.round(next))
                                      )
                                    : DELAY_MIN_MINUTES,
                            });
                        }}
                    />
                    <p className="text-xs text-gray-400">
                        {formatText(text.delay.range, { min: DELAY_MIN_MINUTES, max: DELAY_MAX_MINUTES })}
                    </p>
                    <p className="text-xs text-gray-500">{text.delay.body}</p>
                    <p className="text-xs text-gray-400">{text.delay.quota}</p>
                </PanelSection>
                {deleteNodeButton(selectedNode.id)}
            </div>
        );
    }

    // ---- Unknown node type -------------------------------------------------
    return (
        <div className="space-y-6 p-4">
            <PanelSection
                title={formatText(text.unknown.title, { type: selectedNode.type ?? flows.nodes.fallback.name })}
            >
                <p className="text-sm text-gray-600">{text.unknown.body}</p>
            </PanelSection>
            {deleteNodeButton(selectedNode.id)}
        </div>
    );
}
