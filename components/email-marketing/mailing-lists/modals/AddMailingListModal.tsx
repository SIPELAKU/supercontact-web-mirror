// components/email-marketing/mailing-lists/modals/AddMailingListModal.tsx
"use client";

import { AppButton } from '@/components/ui/app-button';
import { AppInput } from '@/components/ui/app-input';
import { ConfirmationPopup } from '@/components/ui/confirmation-popup';
import { useCreateMailingList } from '@/lib/hooks/useMailingLists';
import {
  Alert,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
} from '@mui/material';
import { useState } from 'react';
import { notify } from '@/lib/notifications';
import { useT } from '@/lib/hooks/useT';

interface AddMailingListModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const AddMailingListModal = ({ open, onClose, onSuccess }: AddMailingListModalProps) => {
  const [name, setName] = useState('');
  // A check of our own is kept as a flag, so its sentence follows the
  // language; a server message is shown as it came.
  const [error, setError] = useState<string | { key: 'nameRequired' }>('');
  const { t } = useT();
  const text = t.emailLists.addForm;

  const createMutation = useCreateMailingList();

  const handleClose = () => {
    setName('');
    setError('');
    onClose();
  };

  const handleSubmit = async () => {
    if (!name.trim()) {
      setError({ key: 'nameRequired' });
      return;
    }

    setError('');

    try {
      await createMutation.mutateAsync({ name: name.trim() });
      notify.success(text.created);
      onSuccess();
      handleClose();
    } catch (err: any) {
      const errorMessage = err.message || text.createFailed;
      setError(errorMessage);
      notify.error(errorMessage);
    }
  };

  const [showCloseConfirmation, setShowCloseConfirmation] = useState(false);

  return (
    <Dialog open={open} onClose={() => setShowCloseConfirmation(true)} maxWidth="sm" fullWidth>
      <DialogTitle>{text.title}</DialogTitle>
      <DialogContent dividers>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{typeof error === 'string' ? error : text.nameRequired}</Alert>}
        <label htmlFor="name">{text.name}</label>
        <AppInput
          id="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          fullWidth
          isBgWhite
          required
          autoFocus
          placeholder={text.placeholder}
          error={Boolean(error && !name.trim())}
          helperText={error && !name.trim() ? text.nameHelper : ""}
        />
      </DialogContent>
      <DialogActions sx={{ p: '16px 24px' }}>
        <AppButton
          onClick={() => {
            setName('');
            setError('');
            onClose();
          }}
          color="gray"
          variantStyle='outline'
          disabled={createMutation.isPending}
        >
          {t.emailLists.formCancel}
        </AppButton>
        <AppButton onClick={handleSubmit} variantStyle="primary" disabled={createMutation.isPending}>
          {createMutation.isPending ? <CircularProgress size={24} color="inherit" /> : text.create}
        </AppButton>
      </DialogActions>

      <ConfirmationPopup
        isOpen={showCloseConfirmation}
        onClose={() => setShowCloseConfirmation(false)}
        onConfirm={() => {
          setShowCloseConfirmation(false);
          handleClose();
        }}
        title={t.emailLists.discard.title}
        description={t.emailLists.discard.description}
        confirmText={t.emailLists.discard.confirm}
        cancelText={t.emailLists.discard.cancel}
        variant="discard"
      />
    </Dialog>
  );
};

export default AddMailingListModal;
