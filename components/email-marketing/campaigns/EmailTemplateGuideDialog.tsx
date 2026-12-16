"use client";

import React from "react";
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Typography,
    Box,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Paper,
    Chip,
    Divider,
} from "@mui/material";
import { BookOpen, CheckCircle2, XCircle } from "lucide-react";
import { AppButton } from "@/components/ui/app-button";
import { darkTint, themed } from "@/lib/constants/theme";
import { useT } from "@/lib/hooks/useT";
import { richText } from "@/lib/utils/richText";

interface EmailTemplateGuideDialogProps {
    open: boolean;
    onClose: () => void;
}

const CodeBlock = ({ children }: { children: string }) => (
    <Box
        component="pre"
        sx={{
            bgcolor: "#0F172A",
            color: "#E2E8F0",
            p: 2,
            borderRadius: 2,
            overflowX: "auto",
            fontSize: "12.5px",
            fontFamily: "monospace",
            lineHeight: 1.6,
            my: 1.5,
        }}
    >
        {children}
    </Box>
);

const SectionTitle = ({ children }: { children: React.ReactNode }) => (
    <Typography variant="subtitle1" sx={{ fontWeight: 700, mt: 3, mb: 1 }}>
        {children}
    </Typography>
);

// true = do, false = do not. The texts are in emailComposer.guide.checklist.
const CHECKLIST = [
    ["tables", true],
    ["imageUrls", true],
    ["imageSize", true],
    ["solidColor", true],
    ["noFlex", false],
    ["noModernCss", false],
    ["noStyleBlock", false],
    ["noCustomHtml", false],
] as const;

export default function EmailTemplateGuideDialog({ open, onClose }: EmailTemplateGuideDialogProps) {
    const text = useT().t.emailComposer.guide;
    return (
        <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
            <DialogTitle sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                <BookOpen size={22} />
                <Box>
                    <Typography variant="h6" sx={{ fontWeight: 600, lineHeight: 1.3 }}>
                        {text.title}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                        {text.subtitle}
                    </Typography>
                </Box>
            </DialogTitle>

            <DialogContent dividers>
                <Box sx={{ bgcolor: "#FFF7ED", border: "1px solid #FED7AA", borderRadius: 2, p: 2, mb: 1, ".dark &": { bgcolor: darkTint("#F97316"), borderColor: darkTint("#F97316", 40) } }}>
                    <Typography variant="body2" sx={{ color: "#9A3412", ".dark &": { color: "#FDBA74" } }}>
                        {richText(text.golden, {
                            rule: <strong>{text.goldenRule}</strong>,
                            style: <code>&lt;style&gt;</code>,
                        })}
                    </Typography>
                </Box>

                <SectionTitle>{text.checklistTitle}</SectionTitle>
                <TableContainer component={Paper} variant="outlined">
                    <Table size="small">
                        <TableBody>
                            {CHECKLIST.map(([key, ok]) => (
                                <TableRow key={key}>
                                    <TableCell sx={{ width: 32, pr: 0 }}>
                                        {ok ? (
                                            <CheckCircle2 size={18} color="#16A34A" />
                                        ) : (
                                            <XCircle size={18} color="#DC2626" />
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                            {text.checklist[key].text}
                                        </Typography>
                                        <Typography variant="caption" color="text.secondary">
                                            {text.checklist[key].why}
                                        </Typography>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </TableContainer>

                <SectionTitle>{text.layoutTitle}</SectionTitle>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    {text.layoutExample}
                </Typography>

                <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 0.5 }}>
                    <Chip label={text.wrong} size="small" color="error" variant="outlined" />
                    <Typography variant="caption" color="text.secondary">
                        {text.wrongNote}
                    </Typography>
                </Box>
                <CodeBlock>{`<style>.header{display:flex;justify-content:space-between}</style>
<div class="header">
  <img src="https://.../logo.png" width="130" alt="Logo">
  <div class="header-tag">PROFESSIONAL SOCIAL NETWORK</div>
</div>`}</CodeBlock>

                <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 0.5, mt: 2 }}>
                    <Chip label={text.correct} size="small" color="success" variant="outlined" />
                    <Typography variant="caption" color="text.secondary">
                        {text.correctNote}
                    </Typography>
                </Box>
                <CodeBlock>{`<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
  <tr>
    <td align="left" valign="middle">
      <img src="https://.../logo.png" width="130" height="40" alt="Logo" style="display:block">
    </td>
    <td align="right" valign="middle">
      <div style="background:#E4FBF6;color:#0F9B8E;padding:6px 14px;border-radius:100px;display:inline-block">
        PROFESSIONAL SOCIAL NETWORK
      </div>
    </td>
  </tr>
</table>`}</CodeBlock>

                <SectionTitle>{text.patternsTitle}</SectionTitle>
                <TableContainer component={Paper} variant="outlined">
                    <Table size="small">
                        <TableHead>
                            <TableRow sx={{ bgcolor: themed("raised", "#F8FAFC") }}>
                                <TableCell sx={{ fontWeight: 700 }}>{text.patternColumn}</TableCell>
                                <TableCell sx={{ fontWeight: 700 }}>{text.replaceColumn}</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            <TableRow>
                                <TableCell>{text.patterns.row}</TableCell>
                                <TableCell>&lt;table&gt;&lt;tr&gt;&lt;td&gt;1&lt;/td&gt;&lt;td&gt;2&lt;/td&gt;&lt;/tr&gt;&lt;/table&gt;</TableCell>
                            </TableRow>
                            <TableRow>
                                <TableCell>display:flex; flex-direction:column</TableCell>
                                <TableCell>&lt;table&gt;&lt;tr&gt;&lt;td&gt;1&lt;/td&gt;&lt;/tr&gt;&lt;tr&gt;&lt;td&gt;2&lt;/td&gt;&lt;/tr&gt;&lt;/table&gt;</TableCell>
                            </TableRow>
                            <TableRow>
                                <TableCell>display:grid; grid-template-columns:1fr 1fr</TableCell>
                                <TableCell>{text.patterns.gridReplace}</TableCell>
                            </TableRow>
                            <TableRow>
                                <TableCell>{text.patterns.equal}</TableCell>
                                <TableCell>{text.patterns.equalReplace}</TableCell>
                            </TableRow>
                            <TableRow>
                                <TableCell>gap:12px</TableCell>
                                <TableCell>{text.patterns.gapReplace}</TableCell>
                            </TableRow>
                            <TableRow>
                                <TableCell>justify-content:center / align-items:center</TableCell>
                                <TableCell>{text.patterns.centerReplace}</TableCell>
                            </TableRow>
                        </TableBody>
                    </Table>
                </TableContainer>

                <SectionTitle>{text.imagesTitle}</SectionTitle>
                <Typography variant="body2" color="text.secondary" component="div" sx={{ "& ul": { pl: 2.5, m: 0 }, "& li": { mb: 0.5 } }}>
                    <ul>
                        <li>{text.imagesHost}</li>
                        <li>
                            {richText(text.imagesSize, {
                                width: <code>width</code>,
                                height: <code>height</code>,
                                alt: <code>alt</code>,
                                img: <code>&lt;img&gt;</code>,
                            })}
                        </li>
                        <li>{text.imagesText}</li>
                        <li>
                            {richText(text.imagesGradient, {
                                gradient: <code>linear-gradient</code>,
                                solid: <code>background-color</code>,
                                background: <code>background: linear-gradient(...)</code>,
                            })}
                        </li>
                    </ul>
                </Typography>

                <SectionTitle>{text.builderTitle}</SectionTitle>
                <Typography variant="body2" color="text.secondary">
                    {richText(text.builder, { div: <code>&lt;div&gt;</code> })}
                </Typography>

                <SectionTitle>{text.beforeTitle}</SectionTitle>
                <Typography variant="body2" color="text.secondary" component="div" sx={{ "& ol": { pl: 2.5, m: 0 }, "& li": { mb: 0.5 } }}>
                    <ol>
                        <li>{text.beforeTest}</li>
                        <li>{text.beforeClients}</li>
                        <li>{text.beforePhone}</li>
                    </ol>
                </Typography>

                <Divider sx={{ my: 2 }} />
                <Typography variant="caption" color="text.secondary">
                    {richText(text.footer, { not: <strong>{text.footerNot}</strong> })}
                </Typography>
            </DialogContent>

            <DialogActions sx={{ p: 2 }}>
                <AppButton onClick={onClose} variantStyle="primary">
                    {text.close}
                </AppButton>
            </DialogActions>
        </Dialog>
    );
}
