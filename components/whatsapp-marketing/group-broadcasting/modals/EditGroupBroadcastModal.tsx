// components/whatsapp-marketing/group-broadcasting/modals/EditGroupBroadcastModal.tsx
"use client";

import { AppButton } from '@/components/ui/app-button';
import { AppInput } from '@/components/ui/app-input';
import { ConfirmationPopup } from '@/components/ui/confirmation-popup';
import { useUpdateGroupBroadcast } from '@/lib/hooks/useGroupBroadcasts';
import {
  Alert,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle
} from '@mui/material';
import { useState, useEffect } from 'react';
import { notify } from '@/lib/notifications';
import { useT } from '@/lib/hooks/useT';
import { GroupBroadcast } from '@/lib/types/whatsapp-marketing';

interface EditGroupBroadcastModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  broadcast: GroupBroadcast | null;
}

const EditGroupBroadcastModal = ({ open, onClose, onSuccess, broadcast }: EditGroupBroadcastModalProps) => {
  const text = useT().t.waGroups;
  const [name, setName] = useState('');
  // A server message, or "required" for the empty-name check (shown in the
  // current language).
  const [error, setError] = useState('');

  const updateMutation = useUpdateGroupBroadcast();

  useEffect(() => {
    if (broadcast) {
      setName(broadcast.name);
    }
  }, [broadcast, open]);

  const handleClose = () => {
    setName('');
    setError('');
    onClose();
  };

  const handleSubmit = async () => {
    if (!broadcast) return;
    
    if (!name.trim()) {
      setError('required');
      return;
    }

    setError('');

    try {
      await updateMutation.mutateAsync({ id: broadcast.id, name: name.trim() });
      notify.success(text.toasts.updated);
      onSuccess();
      handleClose();
    } catch (err: any) {
      const errorMessage = err.message || text.toasts.updateFailed;
      setError(errorMessage);
      notify.error(errorMessage);
    }
  };

  const [showCloseConfirmation, setShowCloseConfirmation] = useState(false);

  const isChanged = broadcast && name.trim() !== broadcast.name;

  const handleAttemptClose = () => {
    if (isChanged) {
      setShowCloseConfirmation(true);
    } else {
      handleClose();
    }
  };

  return (
    <Dialog open={open} onClose={handleAttemptClose} maxWidth="sm" fullWidth>
      <DialogTitle>{text.form.editTitle}</DialogTitle>
      <DialogContent dividers>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error === 'required' ? text.form.nameRequired : error}
          </Alert>
        )}
        <label htmlFor="edit-name" style={{ display: 'block', marginBottom: '8px', fontSize: '0.875rem', fontWeight: 500 }}>
          {text.form.name}
        </label>
        <AppInput
          id="edit-name"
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
          disabled={updateMutation.isPending}
        >
          {text.form.cancel}
        </AppButton>
        <AppButton onClick={handleSubmit} variantStyle="primary" disabled={updateMutation.isPending || !isChanged}>
          {updateMutation.isPending ? <CircularProgress size={24} color="inherit" /> : text.form.save}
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
        description={text.form.discardChanges}
        confirmText={text.form.discardChangesConfirm}
        cancelText={text.form.cancel}
        variant="discard"
      />
    </Dialog>
  );
};

export default EditGroupBroadcastModal;
