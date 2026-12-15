// components/whatsapp-marketing/group-broadcasting/modals/AddGroupBroadcastModal.tsx
"use client";

import { AppButton } from '@/components/ui/app-button';
import { AppInput } from '@/components/ui/app-input';
import { ConfirmationPopup } from '@/components/ui/confirmation-popup';
import { useCreateGroupBroadcast } from '@/lib/hooks/useGroupBroadcasts';
import {
  Alert,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle
} from '@mui/material';
import { useState } from 'react';
import { notify } from '@/lib/notifications';
import { useT } from '@/lib/hooks/useT';

interface AddGroupBroadcastModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const AddGroupBroadcastModal = ({ open, onClose, onSuccess }: AddGroupBroadcastModalProps) => {
  const text = useT().t.waGroups;
  const [name, setName] = useState('');
  // A server message, or "required" for the empty-name check (shown in the
  // current language).
  const [error, setError] = useState('');

  const createMutation = useCreateGroupBroadcast();

  const handleClose = () => {
    setName('');
    setError('');
    onClose();
  };

  const handleSubmit = async () => {
    if (!name.trim()) {
      setError('required');
      return;
    }

    setError('');

    try {
      await createMutation.mutateAsync({ name: name.trim() });
      notify.success(text.toasts.created);
      onSuccess();
      handleClose();
    } catch (err: any) {
      const errorMessage = err.message || text.toasts.createFailed;
      setError(errorMessage);
      notify.error(errorMessage);
    }
  };

  const [showCloseConfirmation, setShowCloseConfirmation] = useState(false);

  return (
    <Dialog open={open} onClose={() => setShowCloseConfirmation(true)} maxWidth="sm" fullWidth>
      <DialogTitle>{text.form.addTitle}</DialogTitle>
      <DialogContent dividers>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error === 'required' ? text.form.nameRequired : error}
          </Alert>
        )}
        <label htmlFor="name" style={{ display: 'block', marginBottom: '8px', fontSize: '0.875rem', fontWeight: 500 }}>
          {text.form.name}
        </label>
        <AppInput
          id="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          fullWidth
          isBgWhite
          required
          autoFocus
          placeholder={text.form.namePlaceholder}
          error={Boolean(error && !name.trim())}
          helperText={error && !name.trim() ? text.form.nameRequired : ""}
        />
      </DialogContent>
      <DialogActions sx={{ p: '16px 24px' }}>
        <AppButton
          onClick={handleClose}
          color="gray"
          variantStyle='outline'
          disabled={createMutation.isPending}
        >
          {text.form.cancel}
        </AppButton>
        <AppButton onClick={handleSubmit} variantStyle="primary" disabled={createMutation.isPending}>
          {createMutation.isPending ? <CircularProgress size={24} color="inherit" /> : text.form.create}
        </AppButton>
      </DialogActions>

      <ConfirmationPopup
        isOpen={showCloseConfirmation}
        onClose={() => setShowCloseConfirmation(false)}
        onConfirm={() => {
          setShowCloseConfirmation(false);
          handleClose();
        }}
        title={text.form.discardTitle}
        description={text.form.discardEntry}
        confirmText={text.form.discardEntryConfirm}
        cancelText={text.form.cancel}
        variant="discard"
      />
    </Dialog>
  );
};

export default AddGroupBroadcastModal;
