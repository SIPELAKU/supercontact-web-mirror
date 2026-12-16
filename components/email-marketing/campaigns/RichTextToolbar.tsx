"use client";

import React from "react";
import {
    Bold,
    Italic,
    Strikethrough,
    List,
    ListOrdered,
    Quote,
    Code,
    Minus,
    Undo2,
    Redo2,
    RemoveFormatting,
    Type
} from "lucide-react";
import { Box, Button, MenuItem, Select, Stack, Tooltip } from "@mui/material";
import { themed } from "@/lib/constants/theme";
import { useT } from "@/lib/hooks/useT";
import { formatText } from "@/lib/utils/language";

interface RichTextToolbarProps {
    onAction: (command: string, value?: string) => void;
}

const RichTextToolbar: React.FC<RichTextToolbarProps> = ({ onAction }) => {
    const text = useT().t.common.textEditor;
    const handleCommand = (e: React.MouseEvent, command: string, value: string = "") => {
        e.preventDefault();
        onAction(command, value);
    };

    return (
        <Box
            sx={{
                p: 1,
                borderBottom: `1px solid ${themed("line", "#e5e7eb")}`,
                display: "flex",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 0.5,
                bgcolor: themed("surface", "white"),
            }}
        >
            <Select
                size="small"
                defaultValue="p"
                onChange={(e) => onAction("formatBlock", e.target.value)}
                sx={{
                    height: 32,
                    minWidth: 120,
                    "& .MuiSelect-select": { py: 0.5, fontSize: "14px" }
                }}
            >
                <MenuItem value="p">{text.paragraph}</MenuItem>
                <MenuItem value="h1">{formatText(text.heading, { level: 1 })}</MenuItem>
                <MenuItem value="h2">{formatText(text.heading, { level: 2 })}</MenuItem>
                <MenuItem value="h3">{formatText(text.heading, { level: 3 })}</MenuItem>
            </Select>

            <Box sx={{ width: "1px", height: 24, bgcolor: themed("line", "#e5e7eb"), mx: 1 }} />

            <Stack direction="row" spacing={0.5}>
                <ToolbarButton
                    icon={<Bold size={18} />}
                    onClick={(e) => handleCommand(e, "bold")}
                    tooltip={text.bold}
                />
                <ToolbarButton
                    icon={<Italic size={18} />}
                    onClick={(e) => handleCommand(e, "italic")}
                    tooltip={text.italic}
                />
                <ToolbarButton
                    icon={<Strikethrough size={18} />}
                    onClick={(e) => handleCommand(e, "strikeThrough")}
                    tooltip={text.strikethrough}
                />
            </Stack>

            <Box sx={{ width: "1px", height: 24, bgcolor: themed("line", "#e5e7eb"), mx: 1 }} />

            <Stack direction="row" spacing={0.5}>
                <ToolbarButton
                    icon={<ListOrdered size={18} />}
                    onClick={(e) => handleCommand(e, "insertOrderedList")}
                    tooltip={text.numberedList}
                />
                <ToolbarButton
                    icon={<List size={18} />}
                    onClick={(e) => handleCommand(e, "insertUnorderedList")}
                    tooltip={text.bulletList}
                />
            </Stack>

            <Box sx={{ width: "1px", height: 24, bgcolor: themed("line", "#e5e7eb"), mx: 1 }} />

            <Stack direction="row" spacing={0.5}>
                <ToolbarButton
                    icon={<Quote size={18} />}
                    onClick={(e) => handleCommand(e, "formatBlock", "blockquote")}
                    tooltip={text.quote}
                />
                <ToolbarButton
                    icon={<Code size={18} />}
                    onClick={(e) => handleCommand(e, "formatBlock", "pre")}
                    tooltip={text.code}
                />
                <ToolbarButton
                    icon={<Minus size={18} />}
                    onClick={(e) => handleCommand(e, "insertHorizontalRule")}
                    tooltip={text.horizontalLine}
                />
            </Stack>

            <Box sx={{ width: "1px", height: 24, bgcolor: themed("line", "#e5e7eb"), mx: 1 }} />

            <Stack direction="row" spacing={0.5}>
                <ToolbarButton
                    icon={<Undo2 size={18} />}
                    onClick={(e) => handleCommand(e, "undo")}
                    tooltip={text.undo}
                />
                <ToolbarButton
                    icon={<Redo2 size={18} />}
                    onClick={(e) => handleCommand(e, "redo")}
                    tooltip={text.redo}
                />
                <ToolbarButton
                    icon={<RemoveFormatting size={18} />}
                    onClick={(e) => handleCommand(e, "removeFormat")}
                    tooltip={text.clearFormatting}
                />
            </Stack>
        </Box>
    );
};

interface ToolbarButtonProps {
    icon: React.ReactNode;
    onClick: (e: React.MouseEvent) => void;
    tooltip: string;
}

const ToolbarButton: React.FC<ToolbarButtonProps> = ({ icon, onClick, tooltip }) => (
    <Tooltip title={tooltip} arrow>
        <Button
            onMouseDown={(e) => e.preventDefault()} // Prevent focus loss from editor
            onClick={onClick}
            sx={{
                minWidth: 32,
                width: 32,
                height: 32,
                p: 0,
                color: themed("muted", "#4b5563"),
                "&:hover": {
                    bgcolor: themed("raised", "#f3f4f6"),
                    color: themed("text", "#111827"),
                },
            }}
        >
            {icon}
        </Button>
    </Tooltip>
);

export default RichTextToolbar;
