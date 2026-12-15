// components/whatsapp-marketing/templates/create/GeneralInfoCard.tsx
"use client";

import { Card, CardContent, Typography, Box } from '@mui/material';
import { AppInput } from '@/components/ui/app-input';
import { AppSelect } from '@/components/ui/app-select';
import { TEMPLATE_LANGUAGES } from '@/lib/types/whatsapp-marketing';
import { useT } from '@/lib/hooks/useT';

interface GeneralInfoCardProps {
  name: string;
  language: string;
  onNameChange: (val: string) => void;
  onLanguageChange: (val: string) => void;
  isEdit?: boolean;
}


export default function GeneralInfoCard({
  name,
  language,
  onNameChange,
  onLanguageChange,
  isEdit = false,
}: GeneralInfoCardProps) {
  const { t } = useT();
  const text = t.waTemplateForm.general;
  return (
    <Card variant="outlined" sx={{ borderRadius: 2 }}>
      <CardContent sx={{ p: 3 }}>
        <Typography variant="h6" fontWeight="bold" gutterBottom>
          {text.title}
        </Typography>
        <Typography variant="body2" color="text.secondary" mb={3}>
          {text.subtitle}
        </Typography>

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            <Typography variant="body2" color="text.secondary">
              {text.name}
            </Typography>
            <AppInput
              placeholder={text.namePlaceholder}
              required
              isBgWhite
              value={name}
              onChange={(e) => {
                const val = e.target.value;
                // Automatically convert spaces to underscores and filter out invalid characters
                const sanitized = val.toLowerCase().replace(/ /g, '_').replace(/[^a-z0-9_]/g, '');
                onNameChange(sanitized);
              }}
              helperText={text.nameHelper}
            />
          </Box>

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            <Typography variant="body2" color="text.secondary">
              {text.language}
            </Typography>
            <AppSelect
              placeholder={text.languagePlaceholder}
              required
              isBgWhite
              value={language}
              onChange={(e) => onLanguageChange(e.target.value as string)}
              options={TEMPLATE_LANGUAGES.map((option) => ({
                value: option.value,
                label: t.waTemplates.languages[option.value as 'en' | 'id'] ?? option.label,
              }))}
              disabled={isEdit}
            />
          </Box>
        </Box>
      </CardContent>
    </Card>
  );
}
