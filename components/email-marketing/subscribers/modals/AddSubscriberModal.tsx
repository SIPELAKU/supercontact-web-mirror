// components/email-marketing/subscribers/modals/AddSubscriberModal.tsx
"use client";

import { AppInput } from '@/components/ui/app-input';
import { ConfirmationPopup } from '@/components/ui/confirmation-popup';
import { AppAutocomplete } from '@/components/ui/app-autocomplete';
import { AppTextarea } from '@/components/ui/app-textarea';
import { useContacts } from '@/lib/hooks/useContacts';
import { useMailingLists } from '@/lib/hooks/useMailingLists';
import { useDebounce } from '@/lib/hooks/useDebounce';
import { useCreateSubscriber } from '@/lib/hooks/useSubscribers';
import { MailingList } from '@/lib/types/email-marketing';
import { subscriberTarget } from './subscriberTarget';
import {
    Alert, Box,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    Stack,
    ToggleButton,
    ToggleButtonGroup
} from '@mui/material';
import { IconUser, IconUsers } from '@tabler/icons-react';
import { useEffect, useState } from 'react';
import { notify } from '@/lib/notifications';
import { AppButton } from '@/components/ui/app-button';
import { ApiErrorDisplay } from '@/components/ui/api-error-display';
import { themed } from "@/lib/constants/theme";
import { useT } from '@/lib/hooks/useT';
import { dateLocale, pluralText } from '@/lib/utils/language';

// A check of our own is kept as its key, so its sentence follows the language;
// a server message (string) or field list (array) is shown as it came.
type ValidationKey = 'emailRequired' | 'nameRequired' | 'contactsRequired';
type FormError = string | any[] | { key: ValidationKey } | null;

interface AddSubscriberModalProps {
    open: boolean;
    onClose: () => void;
    onSuccess: () => void;
    /** Picked from the start: the list whose page the window was opened on. */
    defaultList?: MailingList;
}

// Lists offered at a time; typing a name asks the server for more.
const LIST_OPTIONS_LIMIT = 50;

const AddSubscriberModal = ({ open, onClose, onSuccess, defaultList }: AddSubscriberModalProps) => {
    const [creationMode, setCreationMode] = useState<'manual' | 'from_contacts'>('manual');
    const [email, setEmail] = useState('');
    const [name, setName] = useState('');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [position, setPosition] = useState('');
    const [company, setCompany] = useState('');
    const [address, setAddress] = useState('');
    const [selectedContacts, setSelectedContacts] = useState<any[]>([]);
    const [selectedLists, setSelectedLists] = useState<MailingList[]>([]);
    const [contactSearchQuery, setContactSearchQuery] = useState('');
    const [listSearch, setListSearch] = useState('');
    const debouncedListSearch = useDebounce(listSearch, 400);

    const [error, setError] = useState<FormError>(null);
    const { t, language } = useT();
    const text = t.emailSubscribers.form;

    const createMutation = useCreateSubscriber();
    // Searched on the server: the first page alone missed every older list.
    const { data: mailingListsData, isFetching: isLoadingLists } = useMailingLists(
        1,
        LIST_OPTIONS_LIMIT,
        debouncedListSearch.trim() || undefined
    );
    const { data: contactsData, isLoading: isLoadingContacts } = useContacts(contactSearchQuery, true);

    const listOptions = mailingListsData?.data?.mailing_lists || [];
    const contactOptions = contactsData?.data?.contacts || [];

    useEffect(() => {
        if (open) {
            setEmail('');
            setName('');
            setPhoneNumber('');
            setPosition('');
            setCompany('');
            setAddress('');
            setSelectedContacts([]);
            setSelectedLists([]);
            setContactSearchQuery('');
            setListSearch('');
            setError('');
            setCreationMode('manual');

            // Taken as given, so it is picked even when it is not among the
            // lists offered.
            if (defaultList) {
                setSelectedLists([{
                    id: defaultList.id,
                    name: defaultList.name,
                    subscriber_count: defaultList.subscriber_count,
                    created_at: defaultList.created_at,
                    updated_at: defaultList.updated_at,
                }]);
            }
        }
        // By id: the page refetches its list (a new object) and that must not
        // wipe what the user typed.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, defaultList?.id]);

    const handleClose = () => { onClose(); };

    const handleSubmit = async () => {
        setError('');
        try {
            const listIdsToSend = selectedLists.map(list => list.id);
            const target = subscriberTarget(listIdsToSend);

            if (creationMode === 'from_contacts') {
                if (selectedContacts.length === 0) {
                    setError({ key: 'contactsRequired' });
                    return;
                }

                const contactIds = selectedContacts.map(contact => contact.id);

                await createMutation.mutateAsync({
                    target: target,
                    type_request: 'from_contacts',
                    contact_ids: contactIds,
                    mailing_list_ids: listIdsToSend
                });

                notify.success(pluralText(text.toasts.imported, selectedContacts.length, dateLocale(language)));
                onSuccess();
                handleClose();

            } else {
                // Validate required fields
                if (!email.trim()) {
                    setError({ key: 'emailRequired' });
                    return;
                }
                if (!name.trim()) {
                    setError({ key: 'nameRequired' });
                    return;
                }

                await createMutation.mutateAsync({
                    target: target,
                    type_request: 'manual',
                    new_contact: {
                        name: name.trim() || '',
                        email: email.trim() || '',
                        phone_number: phoneNumber.trim() || '',
                        position: position.trim() || '',
                        company: company.trim() || '',
                        address: address.trim() || ''
                    },
                    mailing_list_ids: listIdsToSend
                });

                notify.success(text.toasts.added);
                onSuccess();
                handleClose();
            }
        } catch (err: any) {
            if (err.details && Array.isArray(err.details)) {
                setError(err.details);
                notify.error(text.toasts.validationFailed, {
                    description: <ApiErrorDisplay errors={err.details} />
                });
            } else {
                const errorMessage = typeof err.message === 'string' ? err.message.replace(/_/g, " ") : (err.message || text.toasts.failed);
                setError(errorMessage);
                notify.error(errorMessage);
            }
        }
    };

    const [showCloseConfirmation, setShowCloseConfirmation] = useState(false);

    return (
        <Dialog open={open} onClose={() => setShowCloseConfirmation(true)} maxWidth="sm" fullWidth>
            <DialogTitle>{text.addTitle}</DialogTitle>
            <DialogContent dividers>
                {error && !createMutation.isPending && (
                    <Alert severity="error" sx={{ mb: 2 }}>
                        {typeof error === 'string' ? (
                            error
                        ) : !Array.isArray(error) ? (
                            text.validation[error.key]
                        ) : (
                            <div className="text-black">
                                <p className="font-bold">{text.fixErrors}</p>
                                <ApiErrorDisplay errors={error} maxHeight="150px" />
                            </div>
                        )}
                    </Alert>
                )}
                <Stack spacing={3} sx={{ mt: 1 }}>
                    <Box sx={{ textAlign: 'center', }}>
                        <ToggleButtonGroup
                            value={creationMode}
                            exclusive
                            onChange={(_, newMode) => {
                                if (newMode) setCreationMode(newMode);
                                setError('');
                                setSelectedContacts([]);
                                setEmail('');
                                setName('');
                                setPhoneNumber('');
                                setPosition('');
                                setCompany('');
                                setAddress('');
                            }}
                            aria-label="creation mode"
                            sx={{ borderRadius: '8px', border: `1px solid ${themed('line', '#ccc')}` }}
                        >
                            <ToggleButton value="manual" aria-label="manual">
                                <IconUser size="1rem" style={{ marginRight: 8 }} /> {text.manual}
                            </ToggleButton>
                            <ToggleButton value="from_contacts" aria-label="import">
                                <IconUsers size="1rem" style={{ marginRight: 8 }} /> {text.fromContacts}
                            </ToggleButton>
                        </ToggleButtonGroup>
                    </Box>

                    {creationMode === 'manual' ? (
                        <>
                            <Box>
                                <AppInput
                                    label={text.email}
                                    isBgWhite
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    fullWidth
                                    required
                                    error={Boolean(error && !email.trim())}
                                    helperText={error && !email.trim() ? text.helper.emailRequired : ""}
                                />
                            </Box>
                            <Box>
                                <AppInput
                                    label={text.name}
                                    isBgWhite
                                    type="text"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    fullWidth
                                    required
                                    error={Boolean(error && !name.trim())}
                                    helperText={error && !name.trim() ? text.helper.nameRequired : ""}
                                />
                            </Box>
                            <Box>
                                <AppInput
                                    label={text.phone}
                                    isBgWhite
                                    type="tel"
                                    value={phoneNumber}
                                    onChange={(e) => setPhoneNumber(e.target.value)}
                                    fullWidth
                                />
                            </Box>

                            <Box>
                                <AppInput
                                    label={text.position}
                                    isBgWhite
                                    type="text"
                                    value={position}
                                    onChange={(e) => setPosition(e.target.value)}
                                    fullWidth
                                />
                            </Box>
                            <Box>
                                <AppInput
                                    label={text.company}
                                    isBgWhite
                                    type="text"
                                    value={company}
                                    onChange={(e) => setCompany(e.target.value)}
                                    fullWidth
                                />
                            </Box>
                            <Box>
                                <AppTextarea
                                    label={text.address}
                                    isBgWhite
                                    value={address}
                                    onChange={(e) => setAddress(e.target.value)}
                                    fullWidth
                                    multiline
                                    rows={2}
                                />
                            </Box>
                        </>
                    ) : (
                        <AppAutocomplete
                            multiple
                            isBgWhite
                            options={contactOptions}
                            loading={isLoadingContacts}
                            getOptionLabel={(option) => `${option.name || text.noName} (${option.email || text.noEmail})`}
                            value={selectedContacts}
                            onChange={(_, newValue) => setSelectedContacts(newValue)}
                            onInputChange={(_, newInputValue) => {
                                setContactSearchQuery(newInputValue);
                            }}
                            isOptionEqualToValue={(option, value) => option.id === value.id}
                            label={text.contacts}
                            placeholder={text.contactsPlaceholder}
                            error={Boolean(error && creationMode === 'from_contacts' && selectedContacts.length === 0)}
                            helperText={error && creationMode === 'from_contacts' && selectedContacts.length === 0 ? text.helper.contactsRequired : ""}
                        />
                    )}

                    <AppAutocomplete<MailingList, true, false, false>
                        isBgWhite
                        multiple
                        options={listOptions}
                        loading={isLoadingLists}
                        getOptionLabel={(option) => typeof option === 'string' ? option : `${option.name} (${option.subscriber_count})`}
                        value={selectedLists}
                        onInputChange={(_, newInputValue) => setListSearch(newInputValue)}
                        onChange={(_, newValue) => {
                            if (Array.isArray(newValue) && newValue.every(item => typeof item !== 'string')) {
                                setSelectedLists(newValue as MailingList[]);
                            }
                        }}
                        isOptionEqualToValue={(option, value) => option.id === value.id}
                        label={text.lists}
                        placeholder={text.listsPlaceholder}
                    />
                </Stack>
            </DialogContent>
            <DialogActions sx={{ p: '16px 24px' }}>
                <AppButton
                    onClick={() => {
                        onClose();
                    }}
                    variantStyle="outline"
                    color='danger'
                    disabled={createMutation.isPending}
                >
                    {text.cancel}
                </AppButton>
                <AppButton onClick={handleSubmit} variantStyle="primary" color='primary' isLoading={createMutation.isPending}>
                    {text.save}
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

export default AddSubscriberModal;
