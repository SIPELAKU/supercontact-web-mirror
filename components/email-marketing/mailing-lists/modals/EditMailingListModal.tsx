// components/email-marketing/mailing-lists/modals/EditMailingListModal.tsx
"use client";

import { AppButton } from '@/components/ui/app-button';
import { AppInput } from '@/components/ui/app-input';
import { ConfirmationPopup } from '@/components/ui/confirmation-popup';
import { useUpdateMailingList } from '@/lib/hooks/useMailingLists';
import { MailingList } from '@/lib/types/email-marketing';
import {
  Alert,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
} from '@mui/material';
import { useEffect, useState } from 'react';
import { notify } from '@/lib/notifications';
import { useT } from '@/lib/hooks/useT';

interface EditMailingListModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  mailingList: MailingList | null;
}

const EditMailingListModal = ({ open, onClose, onSuccess, mailingList }: EditMailingListModalProps) => {
  const updateMutation = useUpdateMailingList();
  const [name, setName] = useState('');
  // A check of our own is kept as a flag, so its sentence follows the
  // language; a server message is shown as it came.
  const [error, setError] = useState<string | { key: 'nameRequired' }>('');
  const [showCloseConfirmation, setShowCloseConfirmation] = useState(false);
  const { t } = useT();
  const text = t.emailLists.editForm;

  useEffect(() => {
    if (open && mailingList) {
      setName(mailingList.name || '');
      setError('');
    }
  }, [open, mailingList]);

  const handleClose = () => {
    setName('');
    setError('');
    onClose();
  };

  const handleSubmit = async () => {
    if (!mailingList) return;

    if (!name.trim()) {
      setError({ key: 'nameRequired' });
      return;
    }

    setError('');
    try {
      await updateMutation.mutateAsync({
        mailingListId: mailingList.id,
        data: { name: name.trim() }
      });

      notify.success(text.updated);
      onSuccess();
      handleClose();
    } catch (err: any) {
      const errorMessage = err.message || text.updateFailed;
      setError(errorMessage);
      notify.error(errorMessage);
    }
  };

  if (open && !mailingList) {
    return (
      <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
        <DialogTitle>{text.title}</DialogTitle>
        <DialogContent dividers>
          <Alert severity="warning">{text.notFound}</Alert>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose}>{text.close}</Button>
        </DialogActions>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onClose={() => setShowCloseConfirmation(true)} maxWidth="sm" fullWidth>
      <DialogTitle>{text.title}</DialogTitle>
      <DialogContent dividers>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{typeof error === 'string' ? error : text.nameRequired}</Alert>}
        <Stack spacing={1} sx={{ mt: 1 }}>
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
        </Stack>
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
          disabled={updateMutation.isPending}
        >
          {t.emailLists.formCancel}
        </AppButton>
        <AppButton onClick={handleSubmit} variantStyle="primary" disabled={updateMutation.isPending}>
          {updateMutation.isPending ? <CircularProgress size={24} color="inherit" /> : text.save}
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

export default EditMailingListModal;
