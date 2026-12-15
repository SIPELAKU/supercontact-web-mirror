import React from 'react';
import { FormControl, FormLabel, RadioGroup, FormControlLabel, Radio } from '@mui/material';
import { themed } from "@/lib/constants/theme";
import { useT } from "@/lib/hooks/useT";

interface RecipientSourceSelectorProps {
  value: 'mailing_list' | 'subscriber';
  onChange: (value: 'mailing_list' | 'subscriber') => void;
  disabled?: boolean;
}

/**
 * Component for selecting the source of campaign recipients.
 * Extracted to standardize UI across Add and Edit modals.
 */
const RecipientSourceSelector: React.FC<RecipientSourceSelectorProps> = ({ 
  value, 
  onChange, 
  disabled = false 
}) => {
  const text = useT().t.emailComposer.picker;
  const handleChange = (newValue: 'mailing_list' | 'subscriber') => {
    onChange(newValue);
  };

  return (
    <FormControl component="fieldset" disabled={disabled}>
      <FormLabel component="legend" sx={{ fontSize: '0.875rem', fontWeight: 500, mb: 1, color: themed('text', '#374151') }}>
        {text.source}
      </FormLabel>
      <RadioGroup
        value={value}
        onChange={(e) => handleChange(e.target.value as 'mailing_list' | 'subscriber')}
      >
        <FormControlLabel 
          value="mailing_list" 
          control={<Radio size="small" />} 
          label={text.sourceMailingList} 
          slotProps={{ typography: { fontSize: '0.875rem' } }}
        />
        <FormControlLabel 
          value="subscriber" 
          control={<Radio size="small" />} 
          label={text.sourceSubscriber} 
          slotProps={{ typography: { fontSize: '0.875rem' } }}
        />
      </RadioGroup>
    </FormControl>
  );
};

export default RecipientSourceSelector;
