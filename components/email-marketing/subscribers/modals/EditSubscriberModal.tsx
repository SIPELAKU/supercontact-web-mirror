// components/email-marketing/subscribers/modals/EditSubscriberModal.tsx
"use client";

import { AppButton } from '@/components/ui/app-button';
import { AppInput } from '@/components/ui/app-input';
import { AppTextarea } from '@/components/ui/app-textarea';
import { ConfirmationPopup } from '@/components/ui/confirmation-popup';
import { useUpdateSubscriber } from '@/lib/hooks/useSubscribers';
import { notify } from '@/lib/notifications';
import { Subscriber } from '@/lib/types/email-marketing';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack
} from '@mui/material';
import { Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useT } from '@/lib/hooks/useT';
import { formatText } from '@/lib/utils/language';
import { customFieldsUpdate } from '@/lib/utils/customFieldValues';
import { suppressionMark } from '../suppression';
import { LinkedNames } from '@/components/ui/linked-names';
import { usePermission } from '@/lib/hooks/usePermission';
import { MAILING_LIST_PERMISSION, mailingListHref } from '@/lib/config/marketingLinks';

// A check of our own is kept as its key, so its sentence follows the language;
// a server message is shown as it came.
type ValidationKey = 'emailRequired' | 'nameRequired';

interface EditSubscriberModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  subscriberData: Subscriber;
}

const EditSubscriberModal = ({ open, onClose, onSuccess, subscriberData }: EditSubscriberModalProps) => {
  const updateMutation = useUpdateSubscriber();
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [position, setPosition] = useState('');
  const [company, setCompany] = useState('');
  const [address, setAddress] = useState('');
  const [customFields, setCustomFields] = useState<Record<string, string>>({});
  const [newFieldKey, setNewFieldKey] = useState('');
  const [error, setError] = useState<string | { key: ValidationKey }>('');
  const [showCloseConfirmation, setShowCloseConfirmation] = useState(false);
  const { t } = useT();
  const text = t.emailSubscribers.form;
  // Campaigns skip this address (unsubscribed, spam report, bounce): say why.
  const suppression = suppressionMark(subscriberData?.suppression_reason, t.emailSubscribers.suppression);
  // Shown only: the update API does not change them (the Mailing Lists menu
  // and the contact's Email tab do). An older API sends none: no section.
  const mailingLists = subscriberData?.mailing_lists;
  const canOpenLists = usePermission().can(MAILING_LIST_PERMISSION);

  useEffect(() => {
    if (open && subscriberData) {
      setEmail(subscriberData.email || '');
      setName(subscriberData.name || '');
      setPhoneNumber(subscriberData.phone_number || '');
      setPosition(subscriberData.position || '');
      setCompany(subscriberData.company || '');
      setAddress(subscriberData.address || '');
      setCustomFields(subscriberData.custom_fields ?? {});
      setNewFieldKey('');
      setError('');
    }
  }, [open, subscriberData]);

  const handleClose = () => {
    setEmail('');
    setName('');
    setPhoneNumber('');
    setPosition('');
    setCompany('');
    setAddress('');
    setCustomFields({});
    setNewFieldKey('');
    setError('');
    onClose();
  };

  const handleSubmit = async () => {
    if (!subscriberData) return;

    // Validate required fields
    if (!email.trim()) {
      setError({ key: 'emailRequired' });
      return;
    }
    if (!name.trim()) {
      setError({ key: 'nameRequired' });
      return;
    }

    setError('');
    try {
      await updateMutation.mutateAsync({
        subscriberId: subscriberData.id,
        data: {
          name: name.trim(),
          email: email.trim(),
          phone_number: phoneNumber.trim() || '',
          position: position.trim() || '',
          company: company.trim() || '',
          address: address.trim() || '',
          // A field the user removed goes as null, or the API keeps it.
          custom_fields: customFieldsUpdate(subscriberData.custom_fields, customFields),
        }
      });

      notify.success(text.toasts.updated);
      onSuccess();
      handleClose();
    } catch (err: any) {
      const errorMessage = err.message || text.toasts.updateFailed;
      setError(errorMessage);
      notify.error(errorMessage);
    }
  };

  if (open && !subscriberData) {
    return (
      <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
        <DialogTitle>{text.editTitle}</DialogTitle>
        <DialogContent dividers><Alert severity="warning">{text.notFound}</Alert></DialogContent>
        <DialogActions><Button onClick={handleClose}>{text.close}</Button></DialogActions>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onClose={() => setShowCloseConfirmation(true)} maxWidth="sm" fullWidth>
      <DialogTitle>{text.editTitle}</DialogTitle>
      <DialogContent dividers>
        {suppression && (
          <Alert severity={suppression.color} sx={{ mb: 2 }}>
            {formatText(t.emailSubscribers.suppression.notice, { reason: suppression.label })}
          </Alert>
        )}
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {typeof error === 'string' ? error : text.validation[error.key]}
          </Alert>
        )}
        <Stack spacing={3} sx={{ mt: 1 }}>
          <Box>
            <label>{text.email}</label>
            <AppInput
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              fullWidth
              required
              disabled
              isBgWhite
              error={Boolean(error && !email.trim())}
              helperText={text.emailLocked}
            />
          </Box>
          <Box>
            <label>{text.name}</label>
            <AppInput
              value={name}
              isBgWhite
              onChange={(e) => setName(e.target.value)}
              fullWidth
              required
              error={Boolean(error && !name.trim())}
              helperText={error && !name.trim() ? text.helper.nameRequired : ""}
            />
          </Box>
          <Box>
            <label>{text.phone}</label>
            <AppInput
              type="text"
              inputMode='numeric'
              value={phoneNumber}
              isBgWhite
              onChange={(e) => {
                const val = e.target.value.replace(/[^0-9]/g, '');
                if (val.length <= 15) {
                  setPhoneNumber(val);
                }
              }}
              fullWidth
            />
          </Box>
          <Box>
            <label>{text.position}</label>
            <AppInput
              value={position}
              isBgWhite
              onChange={(e) => setPosition(e.target.value)}
              fullWidth
            />
          </Box>
          <Box>
            <label>{text.company}</label>
            <AppInput
              value={company}
              isBgWhite
              onChange={(e) => setCompany(e.target.value)}
              fullWidth
            />
          </Box>
          <Box>
            <label>{text.address}</label>
            <AppTextarea
              value={address}
              isBgWhite
              onChange={(e) => setAddress(e.target.value)}
              fullWidth
              multiline
              rows={2}
            />
          </Box>

          {mailingLists && (
            <Box>
              <label>{text.mailingLists}</label>
              <Box sx={{ mt: 1 }}>
                {mailingLists.length > 0 ? (
                  <LinkedNames items={mailingLists} href={canOpenLists ? mailingListHref : null} variant="field" />
                ) : (
                  <span className="text-sm text-gray-500">{text.noMailingLists}</span>
                )}
              </Box>
              <p className="mt-1 text-xs text-gray-500">{text.mailingListsHint}</p>
            </Box>
          )}

          {/* Custom Fields */}
          {Object.keys(customFields).length > 0 && (
            <Box>
              <label className="font-semibold text-gray-700">{text.customFields}</label>
              <Stack spacing={2} sx={{ mt: 1 }}>
                {Object.entries(customFields).map(([key, value]) => (
                  <Box key={key} sx={{ display: 'flex', alignItems: 'flex-end', gap: 1 }}>
                    <Box sx={{ flex: 1 }}>
                      <label className="text-sm text-gray-600 capitalize">{key.replace(/_/g, ' ')}</label>
                      <AppInput
                        value={value}
                        isBgWhite
                        onChange={(e) => setCustomFields(prev => ({ ...prev, [key]: e.target.value }))}
                        fullWidth
                        placeholder={formatText(text.customFieldPlaceholder, { field: key.replace(/_/g, ' ') })}
                      />
                    </Box>
                    <IconButton
                      size="small"
                      onClick={() => {
                        const updated = { ...customFields };
                        delete updated[key];
                        setCustomFields(updated);
                      }}
                      sx={{ color: '#EF4444', mb: 0.5 }}
                    >
                      <Trash2 size={16} />
                    </IconButton>
                  </Box>
                ))}
              </Stack>
            </Box>
          )}

          {/* Add Custom Field */}
          <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: 1 }}>
            <Box sx={{ flex: 1 }}>
              <label className="text-sm text-gray-600">{text.addCustomField}</label>
              <AppInput
                value={newFieldKey}
                isBgWhite
                onChange={(e) => setNewFieldKey(e.target.value)}
                fullWidth
                placeholder={text.customFieldNamePlaceholder}
              />
            </Box>
            <AppButton
              variantStyle="outline"
              color="primary"
              onClick={() => {
                const key = newFieldKey.trim().toLowerCase().replace(/\s+/g, '_');
                if (key && !customFields[key]) {
                  setCustomFields(prev => ({ ...prev, [key]: '' }));
                  setNewFieldKey('');
                }
              }}
              disabled={!newFieldKey.trim()}
              sx={{ minWidth: 'auto', px: 2 }}
            >
              <Plus size={16} className="mr-1" /> {text.addField}
            </AppButton>
          </Box>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ p: '16px 24px' }}>
        <AppButton
          variantStyle='outline'
          onClick={() => {
            setEmail('');
            setName('');
            setPhoneNumber('');
            setPosition('');
            setCompany('');
            setAddress('');
            setCustomFields({});
            setNewFieldKey('');
            setError('');
            onClose();
          }}
          color="gray"
          disabled={updateMutation.isPending}
        >
          {text.cancel}
        </AppButton>
        <AppButton onClick={handleSubmit} variantStyle="primary" color='primary' disabled={updateMutation.isPending}>
          {updateMutation.isPending ? <CircularProgress size={24} color="inherit" /> : text.saveChanges}
        </AppButton>
      </DialogActions>

      <ConfirmationPopup
        isOpen={showCloseConfirmation}
        onClose={() => setShowCloseConfirmation(false)}
        onConfirm={() => {
          setShowCloseConfirmation(false);
          handleClose();
        }}
        title={text.discard.title}
        description={text.discard.description}
        confirmText={text.discard.confirm}
        cancelText={text.discard.cancel}
        variant="discard"
      />
    </Dialog>
  );
};

export default EditSubscriberModal;
