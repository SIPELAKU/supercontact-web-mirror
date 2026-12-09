"use client";

import React from "react";
import { Autocomplete, AutocompleteProps, Box, TextField, Typography } from "@mui/material";
import { ChevronDown } from "lucide-react";
import { styled } from "@mui/material/styles";
import { themed } from "@/lib/constants/theme";
import { useT } from "@/lib/hooks/useT";

// --- Design Tokens (copied from app-input.tsx for consistency) ---
// themed(): the light colour as is, a dark one in dark mode.
const INPUT_BG = themed("field", "#FAFAF6");
const INPUT_BG_WHITE = themed("field", "white");
const BORDER_COLOR = "#262B43/22"; // soft gray
const FOCUS_COLOR = "#5479EE";

// --- Styled Component (matching AppInput's StyledTextField) ---
const StyledTextField = styled(TextField, {
    shouldForwardProp: (prop) => prop !== "isBgWhite",
})<{ isBgWhite?: boolean; rounded?: string; height?: string; width?: string }>(
    ({ theme, isBgWhite, rounded, height, width }) => ({
        "& .MuiInputLabel-root": {
            fontSize: "14px",
            fontWeight: 500,
            color: themed("muted", "#6B7280"),
            marginBottom: "6px",
        },

        "& .MuiOutlinedInput-root": {
            backgroundColor: isBgWhite ? INPUT_BG_WHITE : INPUT_BG,
            borderRadius: rounded ? rounded : "8px",
            fontSize: "14px",
            fontWeight: 400,
            lineHeight: "20px",
            minHeight: height ? height : "40px",
            width: width ? width : "100%",
            display: "flex",
            alignItems: "center",
            paddingLeft: "9px", // Space for tags
            paddingRight: "30px", // Space for popup icon

            "& fieldset": {
                borderColor: BORDER_COLOR,
            },

            "&:hover fieldset": {
                borderColor: BORDER_COLOR,
            },

            "&.Mui-focused fieldset": {
                borderColor: FOCUS_COLOR,
                borderWidth: "1.5px",
            },

            "&.Mui-error fieldset": {
                borderColor: theme.palette.error.main,
            },

            // Adjust padding for Autocomplete to match AppSelect
            "& .MuiAutocomplete-input": {
                padding: "4px 5px !important",
            },
        },

        "& .MuiFormHelperText-root": {
            marginLeft: 0,
            fontSize: "12px",
        },

        "& .MuiFormLabel-asterisk": {
            color: "#EF4444", // red-500
        },
    })
);


export type AppAutocompleteProps<
    T,
    Multiple extends boolean | undefined,
    DisableClearable extends boolean | undefined,
    FreeSolo extends boolean | undefined
> = Omit<AutocompleteProps<T, Multiple, DisableClearable, FreeSolo>, 'renderInput'> & {
    label?: string;
    placeholder?: string;
    error?: boolean;
    helperText?: React.ReactNode;
    isBgWhite?: boolean;
    rounded?: string;
    height?: string;
    width?: string;
    required?: boolean;
};

// --- Component ---
export function AppAutocomplete<
    T,
    Multiple extends boolean | undefined,
    DisableClearable extends boolean | undefined,
    FreeSolo extends boolean | undefined
>(props: AppAutocompleteProps<T, Multiple, DisableClearable, FreeSolo>) {
    const {
        label,
        placeholder,
        error,
        helperText,
        isBgWhite,
        rounded,
        height,
        width,
        required,
        className,
        sx,
        fullWidth = true,
        ...autocompleteProps
    } = props;
    const { t } = useT();
    const text = t.common.autocomplete;

    return (
        <Box
            className={className}
            sx={{ width: fullWidth ? "100%" : "auto", ...sx }}
        >
            {label && (
                <Typography
                    variant="body2"
                    sx={{ mb: 1, fontWeight: 500, color: "text.secondary" }}
                >
                    {label}
                </Typography>
            )}
            <Autocomplete
                popupIcon={<ChevronDown size={18} className="text-gray-500" />}
                // MUI's built-in texts in the chosen language; a page's own
                // noOptionsText etc. (spread below) still wins.
                noOptionsText={text.noOptions}
                loadingText={text.loading}
                clearText={text.clear}
                openText={text.open}
                closeText={text.close}
                {...autocompleteProps}
                renderInput={(params) => (
                    <StyledTextField
                        {...params}
                        placeholder={placeholder}
                        error={error}
                        helperText={helperText}
                        isBgWhite={isBgWhite}
                        rounded={rounded}
                        height={height}
                        width={width}
                        required={required}
                        fullWidth
                        InputLabelProps={{
                            ...params.InputLabelProps,
                            shrink: true, // Keep this to ensure placeholder/value doesn't overlap if we switch back, but effectively label is outside now
                        }}
                    />
                )}
            />
        </Box>
    );
}
