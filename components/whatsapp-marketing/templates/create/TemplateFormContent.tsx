// components/whatsapp-marketing/templates/create/TemplateFormContent.tsx
"use client";

import { Card, CardContent, Typography, Box, Stack, IconButton, Divider, Tooltip, Switch, FormControlLabel } from '@mui/material';
import { Plus, Trash2, Info, ArrowUp, ArrowDown } from 'lucide-react';
import { AppInput } from '@/components/ui/app-input';
import { AppTextarea } from '@/components/ui/app-textarea';
import { AppSelect } from '@/components/ui/app-select';
import { AppButton } from '@/components/ui/app-button';
import { BroadcastTemplateType } from '@/lib/types/whatsapp-marketing';
import MediaUploadField from './MediaUploadField';
import {
  ACTION_ID_MAX,
  CARD_MAX_ACTIONS,
  CARD_TITLE_MAX,
  CARD_SUBTITLE_MAX,
  CAROUSEL_CARD_TITLE_BODY_COMBINED_MAX,
  CAROUSEL_MAX_CARDS,
  CAROUSEL_MAX_CARD_ACTIONS,
  CAROUSEL_MIN_CARDS,
  CTA_BODY_MAX,
  LIST_PICKER_BODY_MAX,
  LIST_PICKER_DESCRIPTION_MAX,
  LIST_PICKER_ITEM_MAX,
  LIST_PICKER_MAX_ITEMS,
  FLOWS_COMPONENT_SHAPE,
  FLOWS_COMPONENT_TYPES,
  FLOWS_INPUT_TYPES,
  FLOWS_MAX_PAGES,
  FLOWS_PAGE_ID_MAX,
  QUICK_REPLY_BODY_MAX,
  QUICK_REPLY_MAX_ACTIONS,
  buttonTextMax,
} from '@/lib/constants/whatsapp-limits';
import { useT } from '@/lib/hooks/useT';
import { formatText } from '@/lib/utils/language';
import { richText } from '@/lib/utils/richText';

interface TemplateFormContentProps {
  type: BroadcastTemplateType;
  formData: any;
  onChange: (data: any) => void;
  variables?: Record<string, string>;
  onVariablesChange?: (variables: Record<string, string>) => void;
  isReadOnly?: boolean;
}

interface AddVariableButtonProps {
  onAdd: () => void;
  isReadOnly?: boolean;
}

const AddVariableButton = ({ onAdd, isReadOnly }: AddVariableButtonProps) => {
  const { t } = useT();
  const text = t.waTemplateForm.form;
  if (isReadOnly) return null;
  return (
    <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 0.5 }}>
      <Stack direction="row" spacing={0.5} alignItems="center">
        <Typography
          variant="caption"
          sx={{
            cursor: 'pointer',
            fontWeight: 'bold',
            color: 'primary.main',
            '&:hover': { textDecoration: 'underline' }
          }}
          onClick={onAdd}
        >
          {text.addVariable}
        </Typography>
        <Tooltip
          arrow
          title={
            <Box sx={{ p: 0.5 }}>
              <Typography variant="caption" display="block" fontWeight="bold">
                {text.variableTipTitle}
              </Typography>
              <Typography variant="caption" display="block">
                {text.variableTip}
              </Typography>
            </Box>
          }
        >
          <Box component="span" sx={{ display: 'flex', alignItems: 'center' }}>
            <Info size={14} color="#6B7280" />
          </Box>
        </Tooltip>
      </Stack>
    </Box>
  );
};

interface RenderVariableSamplesProps {
  text: string;
  variables?: Record<string, string>;
  onVariablesChange?: (variables: Record<string, string>) => void;
  isReadOnly?: boolean;
}

const RenderVariableSamples = ({ text, variables, onVariablesChange, isReadOnly }: RenderVariableSamplesProps) => {
  const { t } = useT();
  const labels = t.waTemplateForm.form;
  if (!variables) return null;
  const matches = (text || '').match(/{{(\d+)}}/g);
  if (!matches) return null;

  const uniqueVars = Array.from(new Set(matches.map(m => m.replace(/[{}]/g, ''))));

  return (
    <Stack spacing={2} sx={{ mt: isReadOnly ? 1 : 2, mb: 1 }}>
      {uniqueVars.map(v => (
        <Box key={v}>
          <Typography 
            variant="caption" 
            fontWeight={isReadOnly ? "medium" : "bold"} 
            display="block" 
            mb={0.5} 
            color="text.primary"
          >
            {formatText(labels.sampleFor, { variable: `{{${v}}}` })}
          </Typography>
          <AppInput 
            isBgWhite
            placeholder={formatText(labels.samplePlaceholder, { variable: `{{${v}}}` })}
            value={variables[v] || ''}
            onChange={(e) => {
              if (onVariablesChange) {
                onVariablesChange({ ...variables, [v]: e.target.value });
              }
            }}
            disabled={isReadOnly || !onVariablesChange}
            size="small"
          />
        </Box>
      ))}
    </Stack>
  );
};


type ActionKind = 'URL' | 'PHONE_NUMBER' | 'QUICK_REPLY';

interface ActionsEditorProps {
  actions: any[];
  onChange: (actions: any[]) => void;
  allowedTypes: ActionKind[];
  max: number;
  isReadOnly?: boolean;
  /** The list's heading (plural); defaults to "Actions". */
  label?: string;
  /** One row's name (singular), for "Action 1" and "Add Action". */
  itemLabel?: string;
  /** Shown under the header - used to explain the carousel's uniformity rule. */
  hint?: string;
}

/**
 * One repeater for every type that carries buttons: call-to-action, card,
 * quick reply, and each card of a carousel.
 *
 * Built once because the character budget for a button title depends on the
 * button's TYPE - 25 for URL and phone, 20 for a quick reply - and a counter
 * per card rather than per row would be wrong in one direction or the other.
 */
const ActionsEditor = ({
  actions,
  onChange,
  allowedTypes,
  max,
  isReadOnly,
  label: labelProp,
  itemLabel: itemLabelProp,
  hint,
}: ActionsEditorProps) => {
  const { t } = useT();
  const text = t.waTemplateForm.form;
  const label = labelProp ?? text.actions;
  const itemLabel = itemLabelProp ?? text.action;
  const list = actions || [];
  const atMax = list.length >= max;

  const update = (index: number, patch: any) => {
    const next = [...list];
    next[index] = { ...next[index], ...patch };
    onChange(next);
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box>
        <Stack direction="row" alignItems="baseline" spacing={1}>
          <Typography variant="subtitle2" fontWeight="bold">{label}</Typography>
          <Typography variant="caption" color="text.secondary">
            {list.length}/{max}
          </Typography>
        </Stack>
        {hint ? (
          <Typography variant="caption" color="text.secondary" display="block">
            {hint}
          </Typography>
        ) : null}
      </Box>

      {list.map((action: any, index: number) => {
        const titleMax = buttonTextMax(action.type);
        const overTitle = (action.title || '').length > titleMax;
        return (
          <Card key={index} variant="outlined" sx={{ p: 2, bgcolor: isReadOnly ? 'transparent' : 'action.hover' }}>
            <Stack spacing={2}>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Typography variant="body2" fontWeight="bold">
                  {formatText(text.numbered, { name: itemLabel, n: index + 1 })}
                </Typography>
                {!isReadOnly && (
                  <IconButton
                    size="small"
                    color="error"
                    aria-label={formatText(text.removeNamed, { name: itemLabel, n: index + 1 })}
                    onClick={() => onChange(list.filter((_: any, i: number) => i !== index))}
                  >
                    <Trash2 size={16} />
                  </IconButton>
                )}
              </Stack>

              {allowedTypes.length > 1 && (
                <Box>
                  {isReadOnly && (
                    <Typography variant="caption" fontWeight="medium" mb={0.5} display="block" color="text.secondary">{text.type}</Typography>
                  )}
                  <AppSelect
                    label={isReadOnly ? undefined : text.type}
                    size="small"
                    isBgWhite
                    options={allowedTypes.map((kind) => ({ label: text.actionTypes[kind], value: kind }))}
                    value={action.type || allowedTypes[0]}
                    onChange={(e) => update(index, { type: e.target.value })}
                    disabled={isReadOnly}
                  />
                </Box>
              )}

              <Box>
                {isReadOnly && (
                  <Typography variant="caption" fontWeight="medium" mb={0.5} display="block" color="text.secondary">{text.fieldTitle}</Typography>
                )}
                <AppInput
                  label={isReadOnly ? undefined : text.fieldTitle}
                  size="small"
                  isBgWhite
                  value={action.title || ''}
                  onChange={(e) => update(index, { title: e.target.value })}
                  disabled={isReadOnly}
                />
                <Typography
                  variant="caption"
                  color={overTitle ? 'error' : 'text.secondary'}
                  display="block"
                  textAlign="right"
                >
                  {(action.title || '').length}/{titleMax}
                </Typography>
              </Box>

              {(action.type || allowedTypes[0]) === 'URL' && (
                <AppInput
                  label={isReadOnly ? undefined : text.url}
                  size="small"
                  isBgWhite
                  placeholder="https://example.com/{{1}}"
                  value={action.url || ''}
                  onChange={(e) => update(index, { url: e.target.value })}
                  disabled={isReadOnly}
                />
              )}
              {(action.type || allowedTypes[0]) === 'PHONE_NUMBER' && (
                <AppInput
                  label={isReadOnly ? undefined : text.phone}
                  size="small"
                  isBgWhite
                  value={action.phone || ''}
                  onChange={(e) => update(index, { phone: e.target.value })}
                  disabled={isReadOnly}
                />
              )}
              {(action.type || allowedTypes[0]) === 'QUICK_REPLY' && (
                <AppInput
                  label={isReadOnly ? undefined : text.quickReplyId}
                  size="small"
                  isBgWhite
                  value={action.id || ''}
                  onChange={(e) => update(index, { id: e.target.value.slice(0, ACTION_ID_MAX) })}
                  disabled={isReadOnly}
                />
              )}
            </Stack>
          </Card>
        );
      })}

      {!isReadOnly && (
        <Box>
          <AppButton
            variantStyle="outline"
            size="small"
            startIcon={<Plus size={16} />}
            disabled={atMax}
            onClick={() =>
              onChange([...list, { type: allowedTypes[0], title: '' }])
            }
          >
            {formatText(text.addNamed, { name: itemLabel })}
          </AppButton>
          {atMax && (
            <Typography variant="caption" color="text.secondary" display="block" mt={0.5}>
              {formatText(text.limitReached, { max })}
            </Typography>
          )}
        </Box>
      )}
    </Box>
  );
};

export default function TemplateFormContent({
  type,
  formData,
  onChange,
  variables,
  onVariablesChange,
  isReadOnly = false,
}: TemplateFormContentProps) {
  const { t } = useT();
  const text = t.waTemplateForm.form;
  const placeholders = text.placeholders;
  const updateField = (field: string, value: any) => {
    onChange({ ...formData, [field]: value });
  };

  const handleAddVariable = (currentValue: string, field: string, setter?: (val: any) => void) => {
    const matches = (currentValue || '').match(/{{(\d+)}}/g) || [];
    const nextNum = matches.length > 0
      ? Math.max(...matches.map((m: string) => parseInt(m.replace(/[{}]/g, '')))) + 1
      : 1;
    const newValue = (currentValue || '') + `{{${nextNum}}}`;
    if (setter) {
      setter(newValue);
    } else {
      updateField(field, newValue);
    }
  };

  const renderTextForm = () => (
    <Box sx={{ display: 'flex', flexDirection: 'column' }}>
      {isReadOnly && (
        <Typography variant="body2" fontWeight="medium" mb={0.5}>{text.body}</Typography>
      )}
      <Box sx={{ position: 'relative' }}>
        <AppTextarea
          isBgWhite
          label={isReadOnly ? undefined : text.body}
          placeholder={placeholders.text}
          required
          minRows={4}
          value={formData.body || ''}
          onChange={(e) => updateField('body', e.target.value)}
          disabled={isReadOnly}
        />
        {isReadOnly && (
          <Typography 
            variant="caption" 
            sx={{ 
              position: 'absolute', 
              right: 12, 
              top: 12, 
              color: 'text.secondary',
              pointerEvents: 'none'
            }}
          >
            {(formData.body || '').length}/1600
          </Typography>
        )}
      </Box>
      <AddVariableButton onAdd={() => handleAddVariable(formData.body, 'body')} isReadOnly={isReadOnly} />
      <RenderVariableSamples text={formData.body} variables={variables} onVariablesChange={onVariablesChange} isReadOnly={isReadOnly} />
    </Box>
  );

  const renderMediaForm = () => (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box>
        {isReadOnly && (
          <Typography variant="body2" fontWeight="medium" mb={0.5}>{text.mediaUrl}</Typography>
        )}
        <MediaUploadField
          value={formData.media?.[0] || ''}
          onChange={(url) => updateField('media', [url])}
          isReadOnly={isReadOnly}
        />
        <AddVariableButton onAdd={() => handleAddVariable(formData.media?.[0], 'media', (val) => updateField('media', [val]))} isReadOnly={isReadOnly} />
        <RenderVariableSamples text={formData.media?.[0]} variables={variables} onVariablesChange={onVariablesChange} isReadOnly={isReadOnly} />
      </Box>
      <Box sx={{ position: 'relative' }}>
        {isReadOnly && (
          <Typography variant="body2" fontWeight="medium" mb={0.5}>{text.body}</Typography>
        )}
        <Box sx={{ position: 'relative' }}>
          <AppTextarea
            isBgWhite
            label={isReadOnly ? undefined : text.body}
            placeholder={placeholders.media}
            required
            minRows={4}
            value={formData.body || ''}
            onChange={(e) => updateField('body', e.target.value)}
            disabled={isReadOnly}
          />
          {isReadOnly && (
            <Typography 
              variant="caption" 
              sx={{ 
                position: 'absolute', 
                right: 12, 
                top: 12, 
                color: 'text.secondary',
                pointerEvents: 'none'
              }}
            >
              {(formData.body || '').length}/1600
            </Typography>
          )}
        </Box>
        <AddVariableButton onAdd={() => handleAddVariable(formData.body, 'body')} isReadOnly={isReadOnly} />
        <RenderVariableSamples text={formData.body} variables={variables} onVariablesChange={onVariablesChange} isReadOnly={isReadOnly} />
      </Box>
    </Box>
  );

  const renderCTAForm = () => (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Box sx={{ position: 'relative' }}>
        {isReadOnly && (
          <Typography variant="body2" fontWeight="medium" mb={0.5}>{text.body}</Typography>
        )}
        <Box sx={{ position: 'relative' }}>
          <AppTextarea
            isBgWhite
            label={isReadOnly ? undefined : text.body}
            placeholder={placeholders.cta}
            required
            minRows={4}
            value={formData.body || ''}
            onChange={(e) => updateField('body', e.target.value)}
            disabled={isReadOnly}
          />
          {isReadOnly && (
            <Typography 
              variant="caption" 
              sx={{ 
                position: 'absolute', 
                right: 12, 
                top: 12, 
                color: 'text.secondary',
                pointerEvents: 'none'
              }}
            >
              {(formData.body || '').length}/1600
            </Typography>
          )}
        </Box>
        <AddVariableButton onAdd={() => handleAddVariable(formData.body, 'body')} />
        <RenderVariableSamples text={formData.body} />
      </Box>

      <Typography variant="subtitle2" fontWeight="bold">{text.actions}</Typography>
      {(formData.actions || []).map((action: any, index: number) => (
        <Card key={index} variant="outlined" sx={{ p: 2, bgcolor: isReadOnly ? 'transparent' : 'action.hover' }}>
          <Stack spacing={2}>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography variant="body2" fontWeight="bold">{formatText(text.actionN, { n: index + 1 })}</Typography>
              {!isReadOnly && (
                <IconButton size="small" color="error" onClick={() => {
                  const newActions = [...formData.actions];
                  newActions.splice(index, 1);
                  updateField('actions', newActions);
                }}>
                  <Trash2 size={16} />
                </IconButton>
              )}
            </Stack>

            <Box>
              {isReadOnly && (
                <Typography variant="caption" fontWeight="medium" mb={0.5} display="block" color="text.secondary">{text.type}</Typography>
              )}
              <AppSelect
                label={isReadOnly ? undefined : text.type}
                size="small"
                isBgWhite
                options={[
                  { label: text.actionTypes.URL, value: 'URL' },
                  { label: text.actionTypes.PHONE_NUMBER, value: 'PHONE_NUMBER' },
                ]}
                value={action.type || 'URL'}
                onChange={(e) => {
                  const newActions = [...formData.actions];
                  newActions[index] = { ...newActions[index], type: e.target.value };
                  updateField('actions', newActions);
                }}
                disabled={isReadOnly}
              />
            </Box>

            <Box>
              {isReadOnly && (
                <Typography variant="caption" fontWeight="medium" mb={0.5} display="block" color="text.secondary">{text.fieldTitle}</Typography>
              )}
              <AppInput
                label={isReadOnly ? undefined : text.fieldTitle}
                size="small"
                isBgWhite
                value={action.title || ''}
                onChange={(e) => {
                  const newActions = [...formData.actions];
                  newActions[index] = { ...newActions[index], title: e.target.value };
                  updateField('actions', newActions);
                }}
                disabled={isReadOnly}
              />
              <AddVariableButton onAdd={() => {
                const newActions = [...formData.actions];
                const matches = (action.title || '').match(/{{(\d+)}}/g) || [];
                const nextNum = matches.length > 0 ? Math.max(...matches.map((m: string) => parseInt(m.replace(/[{}]/g, '')))) + 1 : 1;
                newActions[index] = { ...newActions[index], title: (action.title || '') + `{{${nextNum}}}` };
                updateField('actions', newActions);
              }} isReadOnly={isReadOnly} />
            </Box>

            {action.type === 'URL' ? (
              <Box>
                {isReadOnly && (
                  <Typography variant="caption" fontWeight="medium" mb={0.5} display="block" color="text.secondary">{text.url}</Typography>
                )}
                <AppInput
                  label={isReadOnly ? undefined : text.url}
                  size="small"
                  isBgWhite
                  value={action.url || ''}
                  onChange={(e) => {
                    const newActions = [...formData.actions];
                    newActions[index] = { ...newActions[index], url: e.target.value };
                    updateField('actions', newActions);
                  }}
                  disabled={isReadOnly}
                />
                <AddVariableButton onAdd={() => {
                  const newActions = [...formData.actions];
                  const matches = (action.url || '').match(/{{(\d+)}}/g) || [];
                  const nextNum = matches.length > 0 ? Math.max(...matches.map((m: string) => parseInt(m.replace(/[{}]/g, '')))) + 1 : 1;
                  newActions[index] = { ...newActions[index], url: (action.url || '') + `{{${nextNum}}}` };
                  updateField('actions', newActions);
                }} isReadOnly={isReadOnly} />
              </Box>
            ) : (
              <Box>
                {isReadOnly && (
                  <Typography variant="caption" fontWeight="medium" mb={0.5} display="block" color="text.secondary">{text.phone}</Typography>
                )}
                <AppInput
                  label={isReadOnly ? undefined : text.phone}
                  size="small"
                  isBgWhite
                  value={action.phone || ''}
                  onChange={(e) => {
                    const newActions = [...formData.actions];
                    newActions[index] = { ...newActions[index], phone: e.target.value };
                    updateField('actions', newActions);
                  }}
                  disabled={isReadOnly}
                />
              </Box>
            )}
          </Stack>
        </Card>
      ))}

      {!isReadOnly && (
        <AppButton
          variantStyle="outline"
          size="small"
          startIcon={<Plus size={16} />}
          onClick={() => {
            const newActions = [...(formData.actions || []), { type: 'URL', title: '', url: '' }];
            updateField('actions', newActions);
          }}
        >
          {text.addAction}
        </AppButton>
      )}
    </Box>
  );


  // A body field with the variable controls the other forms already use.
  const bodyField = (
    placeholder: string,
    max: number,
    field: string = 'body'
  ) => (
    <Box>
      {isReadOnly && (
        <Typography variant="body2" fontWeight="medium" mb={0.5}>{text.body}</Typography>
      )}
      <AppTextarea
        isBgWhite
        label={isReadOnly ? undefined : text.body}
        placeholder={placeholder}
        required
        minRows={4}
        value={formData[field] || ''}
        onChange={(e) => updateField(field, e.target.value)}
        disabled={isReadOnly}
      />
      <Typography
        variant="caption"
        display="block"
        textAlign="right"
        color={(formData[field] || '').length > max ? 'error' : 'text.secondary'}
      >
        {(formData[field] || '').length}/{max}
      </Typography>
      <AddVariableButton onAdd={() => handleAddVariable(formData[field], field)} isReadOnly={isReadOnly} />
      <RenderVariableSamples text={formData[field]} variables={variables} onVariablesChange={onVariablesChange} isReadOnly={isReadOnly} />
    </Box>
  );

  const renderQuickReplyForm = () => (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      {bodyField(placeholders.quickReply, QUICK_REPLY_BODY_MAX)}
      <ActionsEditor
        actions={formData.actions || []}
        onChange={(a) => updateField('actions', a)}
        allowedTypes={['QUICK_REPLY']}
        max={QUICK_REPLY_MAX_ACTIONS}
        isReadOnly={isReadOnly}
        label={text.replyButtons}
        itemLabel={text.replyButton}
        hint={formatText(text.quickReplyHint, { max: QUICK_REPLY_MAX_ACTIONS })}
      />
    </Box>
  );

  const renderListPickerForm = () => {
    const items = formData.items || [];
    const atMax = items.length >= LIST_PICKER_MAX_ITEMS;
    const updateItem = (index: number, patch: any) => {
      const next = [...items];
      next[index] = { ...next[index], ...patch };
      updateField('items', next);
    };
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        {bodyField(placeholders.listPicker, LIST_PICKER_BODY_MAX)}
        <AppInput
          isBgWhite
          label={isReadOnly ? undefined : text.buttonText}
          placeholder={placeholders.listButton}
          value={formData.button || ''}
          onChange={(e) => updateField('button', e.target.value)}
          disabled={isReadOnly}
        />
        <Box>
          <Stack direction="row" alignItems="baseline" spacing={1} mb={1}>
            <Typography variant="subtitle2" fontWeight="bold">{text.items}</Typography>
            <Typography variant="caption" color="text.secondary">
              {items.length}/{LIST_PICKER_MAX_ITEMS}
            </Typography>
          </Stack>
          <Stack spacing={2}>
            {items.map((item: any, index: number) => (
              <Card key={index} variant="outlined" sx={{ p: 2, bgcolor: isReadOnly ? 'transparent' : 'action.hover' }}>
                <Stack spacing={2}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Typography variant="body2" fontWeight="bold">{formatText(text.itemN, { n: index + 1 })}</Typography>
                    {!isReadOnly && (
                      <IconButton size="small" color="error" aria-label={formatText(text.removeItem, { n: index + 1 })}
                        onClick={() => updateField('items', items.filter((_: any, i: number) => i !== index))}>
                        <Trash2 size={16} />
                      </IconButton>
                    )}
                  </Stack>
                  <Box>
                    <AppInput
                      label={isReadOnly ? undefined : text.item}
                      size="small"
                      isBgWhite
                      value={item.item || ''}
                      onChange={(e) => updateItem(index, { item: e.target.value })}
                      disabled={isReadOnly}
                    />
                    <Typography
                      variant="caption"
                      display="block"
                      textAlign="right"
                      color={(item.item || '').length > LIST_PICKER_ITEM_MAX ? 'error' : 'text.secondary'}
                    >
                      {(item.item || '').length}/{LIST_PICKER_ITEM_MAX}
                    </Typography>
                  </Box>
                  <Box>
                    <AppInput
                      label={isReadOnly ? undefined : text.description}
                      size="small"
                      isBgWhite
                      value={item.description || ''}
                      onChange={(e) => updateItem(index, { description: e.target.value })}
                      disabled={isReadOnly}
                    />
                    <Typography
                      variant="caption"
                      display="block"
                      textAlign="right"
                      color={(item.description || '').length > LIST_PICKER_DESCRIPTION_MAX ? 'error' : 'text.secondary'}
                    >
                      {(item.description || '').length}/{LIST_PICKER_DESCRIPTION_MAX}
                    </Typography>
                  </Box>
                  <AppInput
                    label={isReadOnly ? undefined : text.itemId}
                    size="small"
                    isBgWhite
                    value={item.id || ''}
                    onChange={(e) => updateItem(index, { id: e.target.value.slice(0, ACTION_ID_MAX) })}
                    disabled={isReadOnly}
                  />
                </Stack>
              </Card>
            ))}
          </Stack>
          {!isReadOnly && (
            <Box mt={2}>
              <AppButton
                variantStyle="outline"
                size="small"
                startIcon={<Plus size={16} />}
                disabled={atMax}
                onClick={() => updateField('items', [...items, { item: '', description: '', id: '' }])}
              >
                {text.addItem}
              </AppButton>
              {atMax && (
                <Typography variant="caption" color="text.secondary" display="block" mt={0.5}>
                  {formatText(text.limitReached, { max: LIST_PICKER_MAX_ITEMS })}
                </Typography>
              )}
            </Box>
          )}
        </Box>
      </Box>
    );
  };

  const renderCardForm = () => (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <AppInput
        isBgWhite
        label={isReadOnly ? undefined : text.fieldTitle}
        placeholder={placeholders.cardTitle}
        value={formData.title || ''}
        onChange={(e) => updateField('title', e.target.value)}
        disabled={isReadOnly}
      />
      <Box>
        <AppInput
          isBgWhite
          label={isReadOnly ? undefined : text.subtitleField}
          value={formData.subtitle || ''}
          onChange={(e) => updateField('subtitle', e.target.value)}
          disabled={isReadOnly}
        />
        <Typography
          variant="caption"
          display="block"
          textAlign="right"
          color={(formData.subtitle || '').length > CARD_SUBTITLE_MAX ? 'error' : 'text.secondary'}
        >
          {(formData.subtitle || '').length}/{CARD_SUBTITLE_MAX}
        </Typography>
      </Box>
      <MediaUploadField
        value={formData.media?.[0] || ''}
        onChange={(url) => updateField('media', url ? [url] : [])}
        isReadOnly={isReadOnly}
      />
      {bodyField(placeholders.cardBody, CARD_TITLE_MAX)}
      <ActionsEditor
        actions={formData.actions || []}
        onChange={(a) => updateField('actions', a)}
        allowedTypes={['URL', 'PHONE_NUMBER', 'QUICK_REPLY']}
        max={CARD_MAX_ACTIONS}
        isReadOnly={isReadOnly}
      />
    </Box>
  );

  const renderCarouselForm = () => {
    const cards = formData.cards || [];
    // The button LAYOUT is edited once for the whole carousel, and every card
    // inherits it. WhatsApp requires the button types to appear in the same
    // order on every card, so making the layout a carousel-level property
    // makes a mismatch impossible to build rather than something we detect
    // afterwards - by which time it is a rejection days later, naming no card.
    const layout: string[] = formData.__buttonLayout || ['URL'];

    const setLayout = (next: string[]) => {
      const trimmed = next.slice(0, CAROUSEL_MAX_CARD_ACTIONS);
      updateField('__buttonLayout', trimmed);
      onChange({
        ...formData,
        __buttonLayout: trimmed,
        cards: cards.map((c: any) => ({
          ...c,
          actions: trimmed.map((t, i) => ({ ...(c.actions?.[i] || {}), type: t })),
        })),
      });
    };

    const updateCard = (index: number, patch: any) => {
      const next = [...cards];
      next[index] = { ...next[index], ...patch };
      updateField('cards', next);
    };

    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        {bodyField(placeholders.carousel, QUICK_REPLY_BODY_MAX)}

        <Card variant="outlined" sx={{ p: 2, bgcolor: isReadOnly ? 'transparent' : 'action.hover' }}>
          <Typography variant="subtitle2" fontWeight="bold" gutterBottom>
            {text.buttonLayout}
          </Typography>
          <Typography variant="caption" color="text.secondary" display="block" mb={1.5}>
            {text.buttonLayoutHint}
          </Typography>
          <Stack spacing={1.5}>
            {layout.map((t, i) => (
              <Stack key={i} direction="row" spacing={1} alignItems="center">
                <Box sx={{ flexGrow: 1 }}>
                  <AppSelect
                    size="small"
                    isBgWhite
                    options={[
                      { label: text.actionTypes.URL, value: 'URL' },
                      { label: text.actionTypes.PHONE_NUMBER, value: 'PHONE_NUMBER' },
                      { label: text.actionTypes.QUICK_REPLY, value: 'QUICK_REPLY' },
                    ]}
                    value={t}
                    onChange={(e) => setLayout(layout.map((x, j) => (j === i ? String(e.target.value) : x)))}
                    disabled={isReadOnly}
                  />
                </Box>
                {!isReadOnly && layout.length > 1 && (
                  <IconButton size="small" color="error" aria-label={formatText(text.removeButton, { n: i + 1 })}
                    onClick={() => setLayout(layout.filter((_, j) => j !== i))}>
                    <Trash2 size={16} />
                  </IconButton>
                )}
              </Stack>
            ))}
          </Stack>
          {!isReadOnly && layout.length < CAROUSEL_MAX_CARD_ACTIONS && (
            <Box mt={1.5}>
              <AppButton variantStyle="outline" size="small" startIcon={<Plus size={16} />}
                onClick={() => setLayout([...layout, 'URL'])}>
                {text.addButton}
              </AppButton>
            </Box>
          )}
        </Card>

        <Box>
          <Stack direction="row" alignItems="baseline" spacing={1} mb={1}>
            <Typography variant="subtitle2" fontWeight="bold">{text.cards}</Typography>
            <Typography variant="caption" color={cards.length < CAROUSEL_MIN_CARDS ? 'error' : 'text.secondary'}>
              {cards.length}/{CAROUSEL_MAX_CARDS}
              {cards.length < CAROUSEL_MIN_CARDS ? formatText(text.cardsMin, { min: CAROUSEL_MIN_CARDS }) : ''}
            </Typography>
          </Stack>
          <Typography variant="caption" color="text.secondary" display="block" mb={1.5}>
            {text.cardsLocked}
          </Typography>

          <Stack spacing={2}>
            {cards.map((card: any, index: number) => {
              const combined = (card.title || '').length + (card.body || '').length;
              return (
                <Card key={index} variant="outlined" sx={{ p: 2 }}>
                  <Stack spacing={2}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                      <Typography variant="body2" fontWeight="bold">{formatText(text.cardN, { n: index + 1 })}</Typography>
                      {!isReadOnly && (
                        <Stack direction="row" spacing={0.5}>
                          <IconButton size="small" disabled={index === 0} aria-label={text.moveCardUp}
                            onClick={() => {
                              const next = [...cards];
                              [next[index - 1], next[index]] = [next[index], next[index - 1]];
                              updateField('cards', next);
                            }}>
                            <ArrowUp size={16} />
                          </IconButton>
                          <IconButton size="small" disabled={index === cards.length - 1} aria-label={text.moveCardDown}
                            onClick={() => {
                              const next = [...cards];
                              [next[index + 1], next[index]] = [next[index], next[index + 1]];
                              updateField('cards', next);
                            }}>
                            <ArrowDown size={16} />
                          </IconButton>
                          <IconButton size="small" color="error" aria-label={formatText(text.removeCard, { n: index + 1 })}
                            onClick={() => updateField('cards', cards.filter((_: any, i: number) => i !== index))}>
                            <Trash2 size={16} />
                          </IconButton>
                        </Stack>
                      )}
                    </Stack>

                    {/* A carousel card's media is a STRING, not an array -
                        unlike twilio/media. Twilio rejects the array form with
                        a generic 400 that names nothing. */}
                    <MediaUploadField
                      label={text.cardMedia}
                      value={typeof card.media === 'string' ? card.media : (card.media?.[0] || '')}
                      onChange={(url) => updateCard(index, { media: url })}
                      isReadOnly={isReadOnly}
                    />
                    <AppInput
                      label={isReadOnly ? undefined : text.cardTitle}
                      size="small"
                      isBgWhite
                      value={card.title || ''}
                      onChange={(e) => updateCard(index, { title: e.target.value })}
                      disabled={isReadOnly}
                    />
                    <Box>
                      <AppTextarea
                        label={isReadOnly ? undefined : text.cardBody}
                        isBgWhite
                        minRows={2}
                        value={card.body || ''}
                        onChange={(e) => updateCard(index, { body: e.target.value })}
                        disabled={isReadOnly}
                      />
                      <Typography
                        variant="caption"
                        display="block"
                        textAlign="right"
                        color={combined > CAROUSEL_CARD_TITLE_BODY_COMBINED_MAX ? 'error' : 'text.secondary'}
                      >
                        {formatText(text.titleBody, { count: combined, max: CAROUSEL_CARD_TITLE_BODY_COMBINED_MAX })}
                      </Typography>
                    </Box>

                    <Stack spacing={1.5}>
                      <Typography variant="caption" fontWeight="bold" color="text.secondary">
                        {text.cardButtons}
                      </Typography>
                      {layout.map((kind, i) => (
                        <Stack key={i} spacing={1}>
                          <AppInput
                            label={isReadOnly ? undefined : formatText(text.layoutTitle, { type: kind })}
                            size="small"
                            isBgWhite
                            value={card.actions?.[i]?.title || ''}
                            onChange={(e) => {
                              const actions = layout.map((tt, j) => ({
                                ...(card.actions?.[j] || {}),
                                type: tt,
                              }));
                              actions[i] = { ...actions[i], title: e.target.value };
                              updateCard(index, { actions });
                            }}
                            disabled={isReadOnly}
                          />
                          {kind === 'URL' && (
                            <AppInput
                              label={isReadOnly ? undefined : text.url}
                              size="small"
                              isBgWhite
                              value={card.actions?.[i]?.url || ''}
                              onChange={(e) => {
                                const actions = layout.map((tt, j) => ({
                                  ...(card.actions?.[j] || {}),
                                  type: tt,
                                }));
                                actions[i] = { ...actions[i], url: e.target.value };
                                updateCard(index, { actions });
                              }}
                              disabled={isReadOnly}
                            />
                          )}
                        </Stack>
                      ))}
                    </Stack>
                  </Stack>
                </Card>
              );
            })}
          </Stack>

          {!isReadOnly && (
            <Box mt={2}>
              <AppButton
                variantStyle="outline"
                size="small"
                startIcon={<Plus size={16} />}
                disabled={cards.length >= CAROUSEL_MAX_CARDS}
                onClick={() =>
                  updateField('cards', [
                    ...cards,
                    { media: '', title: '', body: '', actions: layout.map((t) => ({ type: t, title: '' })) },
                  ])
                }
              >
                {text.addCard}
              </AppButton>
            </Box>
          )}
        </Box>
      </Box>
    );
  };

  const renderWhatsAppCardForm = () => (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Box>
        {isReadOnly && (
          <Typography variant="body2" fontWeight="medium" mb={0.5}>{text.headerText}</Typography>
        )}
        <AppInput
          isBgWhite
          label={isReadOnly ? undefined : text.headerText}
          placeholder={placeholders.whatsappCardHeader}
          value={formData.header_text || ''}
          onChange={(e) => updateField('header_text', e.target.value)}
          disabled={isReadOnly}
        />
        <AddVariableButton onAdd={() => handleAddVariable(formData.header_text, 'header_text')} isReadOnly={isReadOnly} />
        <RenderVariableSamples text={formData.header_text} variables={variables} onVariablesChange={onVariablesChange} isReadOnly={isReadOnly} />
      </Box>
      {bodyField(placeholders.whatsappCardBody, CARD_TITLE_MAX)}
    </Box>
  );

  const renderAuthForm = () => (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Box sx={{ p: 2, bgcolor: 'action.hover', borderRadius: 1 }}>
        <Typography variant="caption" color="text.secondary">
          {text.authNote}
        </Typography>
      </Box>

      <AppInput
        isBgWhite
        type="number"
        label={isReadOnly ? undefined : text.codeExpiry}
        value={formData.code_expiration_minutes || ''}
        onChange={(e) => updateField('code_expiration_minutes', e.target.value)}
        disabled={isReadOnly}
      />

      <FormControlLabel
        control={
          <Switch
            checked={!!formData.add_security_recommendation}
            onChange={(e) => updateField('add_security_recommendation', e.target.checked)}
            disabled={isReadOnly}
          />
        }
        label={
          <Typography variant="body2">
            {text.securityTip}
          </Typography>
        }
      />

      <AppInput
        isBgWhite
        label={isReadOnly ? undefined : text.copyLabel}
        placeholder={placeholders.copyCode}
        value={formData.actions?.[0]?.copy_code_text || ''}
        onChange={(e) =>
          updateField('actions', [{ type: 'COPY_CODE', copy_code_text: e.target.value }])
        }
        disabled={isReadOnly}
      />
    </Box>
  );

  const renderWhatsAppFlowsForm = () => (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      {bodyField(placeholders.whatsappFlows, QUICK_REPLY_BODY_MAX)}
      <AppInput
        isBgWhite
        label={isReadOnly ? undefined : text.buttonTextLower}
        placeholder={placeholders.start}
        value={formData.button_text || ''}
        onChange={(e) => updateField('button_text', e.target.value)}
        disabled={isReadOnly}
      />
      <Box>
        <AppInput
          isBgWhite
          label={isReadOnly ? undefined : text.flowId}
          placeholder="1232445823264765"
          required
          value={formData.flow_id || ''}
          onChange={(e) => updateField('flow_id', e.target.value)}
          disabled={isReadOnly}
        />
        <Typography variant="caption" color="text.secondary" display="block" mt={0.5}>
          {text.flowIdHint}
        </Typography>
      </Box>
      <Box>
        <AppInput
          isBgWhite
          label={isReadOnly ? undefined : text.flowToken}
          placeholder="{{1}}"
          value={formData.flow_token || ''}
          onChange={(e) => updateField('flow_token', e.target.value)}
          disabled={isReadOnly}
        />
        <AddVariableButton onAdd={() => handleAddVariable(formData.flow_token, 'flow_token')} isReadOnly={isReadOnly} />
        <RenderVariableSamples text={formData.flow_token} variables={variables} onVariablesChange={onVariablesChange} isReadOnly={isReadOnly} />
      </Box>
    </Box>
  );


  const renderFlowsForm = () => {
    const pages = formData.pages || [];

    const updatePage = (pi: number, patch: any) => {
      const next = [...pages];
      next[pi] = { ...next[pi], ...patch };
      updateField('pages', next);
    };
    const updateComponent = (pi: number, ci: number, patch: any) => {
      const layout = [...(pages[pi]?.layout || [])];
      layout[ci] = { ...layout[ci], ...patch };
      updatePage(pi, { layout });
    };

    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        {bodyField(placeholders.flows, QUICK_REPLY_BODY_MAX)}
        <AppInput
          isBgWhite
          label={isReadOnly ? undefined : text.buttonTextLower}
          placeholder={placeholders.start}
          value={formData.button_text || ''}
          onChange={(e) => updateField('button_text', e.target.value)}
          disabled={isReadOnly}
        />

        <Box sx={{ p: 2, bgcolor: 'action.hover', borderRadius: 1 }}>
          <Typography variant="caption" color="text.secondary">
            {richText(text.flowsNote, { type: <strong>whatsapp/flows</strong> })}
          </Typography>
        </Box>

        <Box>
          <Stack direction="row" alignItems="baseline" spacing={1} mb={1}>
            <Typography variant="subtitle2" fontWeight="bold">{text.pages}</Typography>
            <Typography variant="caption" color="text.secondary">
              {pages.length}/{FLOWS_MAX_PAGES}
            </Typography>
          </Stack>

          <Stack spacing={2}>
            {pages.map((page: any, pi: number) => {
              const layout = page.layout || [];
              return (
                <Card key={pi} variant="outlined" sx={{ p: 2 }}>
                  <Stack spacing={2}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                      <Typography variant="body2" fontWeight="bold">{formatText(text.pageN, { n: pi + 1 })}</Typography>
                      {!isReadOnly && (
                        <Stack direction="row" spacing={0.5}>
                          <IconButton size="small" disabled={pi === 0} aria-label={text.movePageUp}
                            onClick={() => {
                              const next = [...pages];
                              [next[pi - 1], next[pi]] = [next[pi], next[pi - 1]];
                              updateField('pages', next);
                            }}>
                            <ArrowUp size={16} />
                          </IconButton>
                          <IconButton size="small" disabled={pi === pages.length - 1} aria-label={text.movePageDown}
                            onClick={() => {
                              const next = [...pages];
                              [next[pi + 1], next[pi]] = [next[pi], next[pi + 1]];
                              updateField('pages', next);
                            }}>
                            <ArrowDown size={16} />
                          </IconButton>
                          <IconButton size="small" color="error" aria-label={formatText(text.removePage, { n: pi + 1 })}
                            onClick={() => updateField('pages', pages.filter((_: any, i: number) => i !== pi))}>
                            <Trash2 size={16} />
                          </IconButton>
                        </Stack>
                      )}
                    </Stack>

                    <Box>
                      <AppInput
                        label={isReadOnly ? undefined : text.pageId}
                        size="small"
                        isBgWhite
                        placeholder="page1"
                        value={page.id || ''}
                        onChange={(e) => updatePage(pi, { id: e.target.value.slice(0, FLOWS_PAGE_ID_MAX) })}
                        disabled={isReadOnly}
                      />
                      <Typography variant="caption" color="text.secondary" display="block">
                        {formatText(text.pageIdHint, { max: FLOWS_PAGE_ID_MAX })}
                      </Typography>
                    </Box>
                    <AppInput
                      label={isReadOnly ? undefined : text.fieldTitle}
                      size="small"
                      isBgWhite
                      value={page.title || ''}
                      onChange={(e) => updatePage(pi, { title: e.target.value })}
                      disabled={isReadOnly}
                    />
                    <AppInput
                      label={isReadOnly ? undefined : text.subtitleField}
                      size="small"
                      isBgWhite
                      value={page.subtitle || ''}
                      onChange={(e) => updatePage(pi, { subtitle: e.target.value })}
                      disabled={isReadOnly}
                    />

                    <Divider />
                    <Typography variant="caption" fontWeight="bold" color="text.secondary">
                      {text.components}
                    </Typography>

                    <Stack spacing={1.5}>
                      {layout.map((component: any, ci: number) => {
                        const kind = component.type || 'TEXT_BODY';
                        const shape = (FLOWS_COMPONENT_SHAPE as any)[kind] || {};
                        return (
                          <Card key={ci} variant="outlined" sx={{ p: 1.5, bgcolor: isReadOnly ? 'transparent' : 'action.hover' }}>
                            <Stack spacing={1.5}>
                              <Stack direction="row" justifyContent="space-between" alignItems="center">
                                <Box sx={{ flexGrow: 1, mr: 1 }}>
                                  <AppSelect
                                    size="small"
                                    isBgWhite
                                    options={FLOWS_COMPONENT_TYPES.map((t) => ({ label: t, value: t }))}
                                    value={kind}
                                    onChange={(e) => updateComponent(pi, ci, { type: String(e.target.value) })}
                                    disabled={isReadOnly}
                                  />
                                </Box>
                                {!isReadOnly && (
                                  <IconButton size="small" color="error" aria-label={formatText(text.removeComponent, { n: ci + 1 })}
                                    onClick={() => updatePage(pi, { layout: layout.filter((_: any, i: number) => i !== ci) })}>
                                    <Trash2 size={16} />
                                  </IconButton>
                                )}
                              </Stack>

                              {shape.text && (
                                <AppInput
                                  label={isReadOnly ? undefined : text.text}
                                  size="small"
                                  isBgWhite
                                  value={component.text || ''}
                                  onChange={(e) => updateComponent(pi, ci, { text: e.target.value })}
                                  disabled={isReadOnly}
                                />
                              )}
                              {shape.label && (
                                <AppInput
                                  label={isReadOnly ? undefined : text.label}
                                  size="small"
                                  isBgWhite
                                  value={component.label || ''}
                                  onChange={(e) => updateComponent(pi, ci, { label: e.target.value })}
                                  disabled={isReadOnly}
                                />
                              )}
                              {shape.inputType && (
                                <AppSelect
                                  label={isReadOnly ? undefined : text.inputType}
                                  size="small"
                                  isBgWhite
                                  options={FLOWS_INPUT_TYPES.map((t) => ({ label: t, value: t }))}
                                  value={component.input_type || 'TEXT'}
                                  onChange={(e) => updateComponent(pi, ci, { input_type: String(e.target.value) })}
                                  disabled={isReadOnly}
                                />
                              )}
                              {shape.options && (
                                <Box>
                                  <AppTextarea
                                    label={isReadOnly ? undefined : text.options}
                                    isBgWhite
                                    minRows={2}
                                    placeholder={placeholders.options}
                                    value={component.__optionsText ?? ''}
                                    onChange={(e) => {
                                      const raw = e.target.value;
                                      const parsed = raw
                                        .split('\n')
                                        .map((line) => line.trim())
                                        .filter(Boolean)
                                        .map((line) => {
                                          const [id, ...rest] = line.split('|');
                                          return { id: (id || '').trim(), title: rest.join('|').trim() || (id || '').trim() };
                                        });
                                      // Twilio wants `options` as a STRINGIFIED
                                      // array, so the parsed form is serialised
                                      // here and the raw text kept for editing.
                                      updateComponent(pi, ci, {
                                        __optionsText: raw,
                                        options: JSON.stringify(parsed),
                                      });
                                    }}
                                    disabled={isReadOnly}
                                  />
                                </Box>
                              )}
                            </Stack>
                          </Card>
                        );
                      })}
                    </Stack>

                    {!isReadOnly && (
                      <Box>
                        <AppButton
                          variantStyle="outline"
                          size="small"
                          startIcon={<Plus size={16} />}
                          onClick={() => updatePage(pi, { layout: [...layout, { type: 'TEXT_BODY', text: '' }] })}
                        >
                          {text.addComponent}
                        </AppButton>
                      </Box>
                    )}
                  </Stack>
                </Card>
              );
            })}
          </Stack>

          {!isReadOnly && (
            <Box mt={2}>
              <AppButton
                variantStyle="outline"
                size="small"
                startIcon={<Plus size={16} />}
                disabled={pages.length >= FLOWS_MAX_PAGES}
                onClick={() =>
                  updateField('pages', [
                    ...pages,
                    { id: `page${pages.length + 1}`, title: '', layout: [] },
                  ])
                }
              >
                {text.addPage}
              </AppButton>
            </Box>
          )}
        </Box>
      </Box>
    );
  };


  const renderCatalogForm = () => {
    const items = formData.items || [];
    const updateItem = (i: number, patch: any) => {
      const next = [...items];
      next[i] = { ...next[i], ...patch };
      updateField('items', next);
    };
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        <Box sx={{ p: 2, bgcolor: 'action.hover', borderRadius: 1 }}>
          <Typography variant="caption" color="text.secondary">
            {text.catalogNote}
          </Typography>
        </Box>
        <Box>
          <AppInput
            isBgWhite
            label={isReadOnly ? undefined : text.catalogId}
            placeholder="1017234312776586"
            required
            value={formData.id || ''}
            onChange={(e) => updateField('id', e.target.value)}
            disabled={isReadOnly}
          />
          <Typography variant="caption" color="text.secondary" display="block" mt={0.5}>
            {text.catalogIdHint}
          </Typography>
        </Box>
        <AppInput
          isBgWhite
          label={isReadOnly ? undefined : text.fieldTitle}
          placeholder="Menu {{1}}"
          value={formData.title || ''}
          onChange={(e) => updateField('title', e.target.value)}
          disabled={isReadOnly}
        />
        {bodyField(placeholders.catalogBody, CARD_TITLE_MAX)}

        <Box>
          <Stack direction="row" alignItems="baseline" spacing={1} mb={1}>
            <Typography variant="subtitle2" fontWeight="bold">{text.items}</Typography>
            <Typography variant="caption" color={items.length ? 'text.secondary' : 'error'}>
              {formatText(text.selected, { count: items.length })}{items.length ? '' : text.selectedMin}
            </Typography>
          </Stack>
          <Stack spacing={1.5}>
            {items.map((item: any, i: number) => (
              <Stack key={i} direction="row" spacing={1} alignItems="center">
                <Box sx={{ flexGrow: 1 }}>
                  <AppInput
                    label={isReadOnly ? undefined : formatText(text.retailerId, { n: i + 1 })}
                    size="small"
                    isBgWhite
                    value={item.id || ''}
                    onChange={(e) => updateItem(i, { id: e.target.value })}
                    disabled={isReadOnly}
                  />
                </Box>
                {!isReadOnly && (
                  <IconButton size="small" color="error" aria-label={formatText(text.removeItem, { n: i + 1 })}
                    onClick={() => updateField('items', items.filter((_: any, j: number) => j !== i))}>
                    <Trash2 size={16} />
                  </IconButton>
                )}
              </Stack>
            ))}
          </Stack>
          {!isReadOnly && (
            <Box mt={1.5}>
              <AppButton variantStyle="outline" size="small" startIcon={<Plus size={16} />}
                onClick={() => updateField('items', [...items, { id: '' }])}>
                {text.addItem}
              </AppButton>
            </Box>
          )}
        </Box>
      </Box>
    );
  };

  const renderContentForm = () => {
    switch (type) {
      case 'twilio/text':
        return renderTextForm();
      case 'twilio/media':
        return renderMediaForm();
      case 'twilio/call-to-action':
        return renderCTAForm();
      case 'twilio/quick-reply':
        return renderQuickReplyForm();
      case 'twilio/list-picker':
        return renderListPickerForm();
      case 'twilio/card':
        return renderCardForm();
      case 'twilio/carousel':
        return renderCarouselForm();
      case 'whatsapp/card':
        return renderWhatsAppCardForm();
      case 'whatsapp/authentication':
        return renderAuthForm();
      case 'whatsapp/flows':
        return renderWhatsAppFlowsForm();
      case 'twilio/flows':
        return renderFlowsForm();
      case 'twilio/catalog':
        return renderCatalogForm();
      default:
        // Every type in the selector now has an editor; this branch is a
        // guard for a type reached another way (a synced Twilio template of a
        // kind we do not model yet).
        return (
          <Typography color="text.secondary">
            {formatText(text.editorUnavailable, { type })}
          </Typography>
        );
    }
  };

  const needsFallback = ['twilio/list-picker', 'twilio/quick-reply', 'twilio/call-to-action', 'twilio/card', 'twilio/carousel'].includes(type);

  return (
    <Card variant="outlined" sx={{ borderRadius: 2 }}>
      <CardContent sx={{ p: 3 }}>
        <Typography variant="h6" fontWeight="bold" gutterBottom>
          {text.title}
        </Typography>
        <Typography variant="body2" color="text.secondary" mb={3}>
          {formatText(text.subtitle, { type })}
        </Typography>

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          {renderContentForm()}

          {needsFallback && (
            <>
              <Divider sx={{ my: 1 }} />
              {isReadOnly && (
                <Typography variant="body2" fontWeight="bold" mb={-2}>{text.fallbackReadOnly}</Typography>
              )}
              <AppTextarea
                isBgWhite
                label={isReadOnly ? undefined : text.fallback}
                placeholder={text.fallbackPlaceholder}
                minRows={3}
                value={formData.fallback_text || ''}
                onChange={(e) => updateField('fallback_text', e.target.value)}
                disabled={isReadOnly}
              />
            </>
          )}
        </Box>
      </CardContent>
    </Card>
  );
}
