// components/whatsapp-marketing/templates/create/MessagePreview.tsx
"use client";

import { Box, Typography, Stack } from '@mui/material';
import { List as ListIcon, ExternalLink, Phone, Reply, Copy, ShoppingBag } from 'lucide-react';
import { BroadcastTemplateType } from '@/lib/types/whatsapp-marketing';
import { useT } from '@/lib/hooks/useT';
import { dateLocale, formatText, pluralText } from '@/lib/utils/language';
import { richText } from '@/lib/utils/richText';

interface MessagePreviewProps {
  type: BroadcastTemplateType;
  formData: any;
}

// WhatsApp's own palette. Named rather than inlined because the same green
// appears on every bubble and the same blue on every button, and a preview
// whose colours drift from the real client stops being useful as a check.
const INCOMING_BG = '#FFFFFF';
const OUTGOING_BG = '#E7FFDB';
const ACTION_BLUE = '#00A5F4';
const HAIRLINE = 'rgba(0,0,0,0.08)';
// WhatsApp's text colours. Fixed, not the theme's: the phone is always drawn
// light, so in dark mode the theme's white text vanished on the bubbles.
const WA_TEXT = '#111B21';
const WA_MUTED = '#667781';

const Hairline = () => <Box sx={{ height: '1px', bgcolor: HAIRLINE }} />;

/** Renders {{1}} placeholders in bold, the way the editor writes them. */
const formatMessage = (text: string) => {
  if (!text) return text;
  return text.split(/({{\d+}})/g).map((part, i) =>
    part.startsWith('{{') && part.endsWith('}}') ? (
      <Box key={i} component="span" sx={{ fontWeight: 800 }}>
        {part}
      </Box>
    ) : (
      part
    )
  );
};

const Timestamp = () => (
  <Typography
    variant="caption"
    sx={{ color: WA_MUTED, fontSize: '10px', display: 'block', mt: 0.5, textAlign: 'right' }}
  >
    10:13
  </Typography>
);

/** One message bubble, with the small tail WhatsApp draws on the first one. */
const Bubble = ({
  children,
  bg = OUTGOING_BG,
  padded = true,
  width = '85%',
}: {
  children: React.ReactNode;
  bg?: string;
  padded?: boolean;
  width?: string;
}) => (
  <Box
    sx={{
      bgcolor: bg,
      borderRadius: '7.5px',
      borderTopLeftRadius: 0,
      boxShadow: '0 1px 0.5px rgba(0,0,0,0.13)',
      maxWidth: width,
      alignSelf: 'flex-start',
      overflow: 'hidden',
      ...(padded ? { p: 1 } : {}),
    }}
  >
    {children}
  </Box>
);

const iconFor = (kind?: string) => {
  const k = (kind || '').toUpperCase();
  if (k === 'URL') return <ExternalLink size={13} />;
  if (k === 'PHONE_NUMBER') return <Phone size={13} />;
  return <Reply size={13} />;
};

/** The stacked, hairline-separated button rows WhatsApp puts under a bubble. */
const ButtonRows = ({ actions }: { actions: any[] }) => {
  const { t } = useT();
  if (!actions?.length) return null;
  return (
    <Box>
      {actions.map((a, i) => (
        <Box key={i}>
          <Hairline />
          <Stack
            direction="row"
            spacing={0.75}
            alignItems="center"
            justifyContent="center"
            sx={{ py: 0.9, color: ACTION_BLUE }}
          >
            {iconFor(a.type)}
            <Typography sx={{ fontSize: '13.5px', fontWeight: 500, color: ACTION_BLUE }}>
              {a.title || t.waTemplateForm.preview.button}
            </Typography>
          </Stack>
        </Box>
      ))}
    </Box>
  );
};

const MediaSlot = ({ label }: { label: string }) => (
  <Box
    sx={{
      width: '100%',
      height: 90,
      bgcolor: 'rgba(0,0,0,0.06)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      px: 1,
    }}
  >
    <Typography variant="caption" color={WA_MUTED} textAlign="center">
      {label}
    </Typography>
  </Box>
);

const MediaBlock = ({ url }: { url?: string }) => {
  const { t } = useT();
  const text = t.waTemplateForm.preview;
  // A media slot holding a VARIABLE has no image to draw - the value arrives
  // per recipient at send time. Rendering `<img src="{{4}}">` and hiding it
  // onError left an unexplained gap, which reads as "the media is missing"
  // rather than "the media is a variable".
  const isVariable = /^\s*\{\{\s*\w+\s*\}\}\s*$/.test(url || '');
  if (isVariable) {
    return <MediaSlot label={formatText(text.mediaFrom, { variable: (url || '').trim() })} />;
  }
  return url ? (
    <Box
      component="img"
      src={url}
      alt=""
      sx={{ width: '100%', maxHeight: 140, objectFit: 'cover', display: 'block' }}
      onError={(e: any) => {
        e.currentTarget.style.display = 'none';
      }}
    />
  ) : (
    <Box
      sx={{
        width: '100%',
        height: 90,
        bgcolor: 'rgba(0,0,0,0.06)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Typography variant="caption" color={WA_MUTED}>
        {text.media}
      </Typography>
    </Box>
  );
};

export default function MessagePreview({ type, formData }: MessagePreviewProps) {
  const { t, language } = useT();
  const text = t.waTemplateForm.preview;
  const sample = text.samples;
  const locale = dateLocale(language);
  const body = formData.body;

  const renderContent = () => {
    switch (type) {
      case 'twilio/text':
        return (
          <Bubble>
            <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', fontSize: '14px' }}>
              {formatMessage(body || sample.text)}
            </Typography>
            <Timestamp />
          </Bubble>
        );

      case 'twilio/media':
        return (
          <Bubble padded={false}>
            <MediaBlock url={formData.media?.[0]} />
            <Box sx={{ p: 1 }}>
              <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', fontSize: '14px' }}>
                {formatMessage(body || sample.media)}
              </Typography>
              <Timestamp />
            </Box>
          </Bubble>
        );

      case 'twilio/call-to-action':
      case 'twilio/quick-reply':
        return (
          <Bubble padded={false}>
            <Box sx={{ p: 1 }}>
              <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', fontSize: '14px' }}>
                {formatMessage(body || sample.buttons)}
              </Typography>
              <Timestamp />
            </Box>
            <ButtonRows actions={formData.actions || []} />
          </Bubble>
        );

      case 'twilio/card':
        return (
          <Bubble padded={false}>
            <MediaBlock url={formData.media?.[0]} />
            <Box sx={{ p: 1 }}>
              {formData.title ? (
                <Typography sx={{ fontSize: '14px', fontWeight: 700 }}>
                  {formatMessage(formData.title)}
                </Typography>
              ) : null}
              {formData.subtitle ? (
                <Typography sx={{ fontSize: '12.5px', color: WA_MUTED }}>
                  {formatMessage(formData.subtitle)}
                </Typography>
              ) : null}
              <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', fontSize: '14px', mt: 0.5 }}>
                {formatMessage(body || sample.card)}
              </Typography>
              <Timestamp />
            </Box>
            <ButtonRows actions={formData.actions || []} />
          </Bubble>
        );

      case 'twilio/carousel': {
        const cards = formData.cards || [];
        return (
          <Stack spacing={1} sx={{ width: '100%' }}>
            <Bubble>
              <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', fontSize: '14px' }}>
                {formatMessage(body || sample.carousel)}
              </Typography>
              <Timestamp />
            </Bubble>
            {/* Horizontally swipeable, because the swipe IS the format. A
                stacked list would preview something WhatsApp never renders. */}
            <Box
              sx={{
                display: 'flex',
                gap: 1,
                overflowX: 'auto',
                pb: 0.5,
                mx: -1.5,
                px: 1.5,
                scrollSnapType: 'x mandatory',
                '&::-webkit-scrollbar': { height: 4 },
                '&::-webkit-scrollbar-thumb': { bgcolor: 'rgba(0,0,0,0.2)', borderRadius: 2 },
              }}
            >
              {(cards.length ? cards : [{}, {}]).map((card: any, i: number) => (
                <Box
                  key={i}
                  sx={{
                    minWidth: '72%',
                    scrollSnapAlign: 'start',
                    bgcolor: INCOMING_BG,
                    borderRadius: '7.5px',
                    boxShadow: '0 1px 0.5px rgba(0,0,0,0.13)',
                    overflow: 'hidden',
                  }}
                >
                  <MediaBlock url={typeof card.media === 'string' ? card.media : card.media?.[0]} />
                  <Box sx={{ p: 1 }}>
                    {card.title ? (
                      <Typography sx={{ fontSize: '13.5px', fontWeight: 700 }}>
                        {formatMessage(card.title)}
                      </Typography>
                    ) : null}
                    <Typography sx={{ fontSize: '13px', whiteSpace: 'pre-wrap' }}>
                      {formatMessage(card.body || formatText(text.cardN, { n: i + 1 }))}
                    </Typography>
                  </Box>
                  <ButtonRows actions={card.actions || []} />
                </Box>
              ))}
            </Box>
          </Stack>
        );
      }

      case 'twilio/list-picker': {
        const items = formData.items || [];
        return (
          <Bubble padded={false}>
            <Box sx={{ p: 1 }}>
              <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', fontSize: '14px' }}>
                {formatMessage(body || sample.listPicker)}
              </Typography>
              <Timestamp />
            </Box>
            <Hairline />
            {/* WhatsApp shows ONE button that opens a sheet - the items are not
                listed in the bubble. Previewing them inline would flatter the
                design and mislead the author about how much text is visible. */}
            <Stack
              direction="row"
              spacing={0.75}
              alignItems="center"
              justifyContent="center"
              sx={{ py: 0.9, color: ACTION_BLUE }}
            >
              <ListIcon size={13} />
              <Typography sx={{ fontSize: '13.5px', fontWeight: 500, color: ACTION_BLUE }}>
                {formData.button || text.seeOptions}
              </Typography>
            </Stack>
            {items.length ? (
              <Box sx={{ bgcolor: 'rgba(0,0,0,0.03)', px: 1, py: 0.75 }}>
                <Typography sx={{ fontSize: '10px', color: WA_MUTED, mb: 0.5 }}>
                  {text.opensList}
                </Typography>
                <Stack spacing={0.5}>
                  {items.slice(0, 3).map((it: any, i: number) => (
                    <Box key={i}>
                      <Typography sx={{ fontSize: '12px', fontWeight: 600 }}>
                        {it.item || formatText(text.itemN, { n: i + 1 })}
                      </Typography>
                      {it.description ? (
                        <Typography sx={{ fontSize: '11px', color: WA_MUTED }}>
                          {it.description}
                        </Typography>
                      ) : null}
                    </Box>
                  ))}
                  {items.length > 3 ? (
                    <Typography sx={{ fontSize: '11px', color: WA_MUTED }}>
                      {formatText(text.more, { count: items.length - 3 })}
                    </Typography>
                  ) : null}
                </Stack>
              </Box>
            ) : null}
          </Bubble>
        );
      }

      case 'twilio/catalog':
        return (
          <Bubble padded={false}>
            <Box sx={{ p: 1 }}>
              {formData.title ? (
                <Typography sx={{ fontSize: '14px', fontWeight: 700 }}>
                  {formatMessage(formData.title)}
                </Typography>
              ) : null}
              <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', fontSize: '14px' }}>
                {formatMessage(body || sample.catalog)}
              </Typography>
              <Timestamp />
            </Box>
            <Hairline />
            {/* The items are rendered by WhatsApp from Meta's catalog, not from
                this payload - so the preview shows the count, not invented rows. */}
            <Stack
              direction="row"
              spacing={0.75}
              alignItems="center"
              justifyContent="center"
              sx={{ py: 0.9, color: ACTION_BLUE }}
            >
              <ShoppingBag size={13} />
              <Typography sx={{ fontSize: '13.5px', fontWeight: 500, color: ACTION_BLUE }}>
                {text.viewCatalog}
                {formData.items?.length ? pluralText(text.catalogItems, formData.items.length, locale) : ''}
              </Typography>
            </Stack>
          </Bubble>
        );

      case 'whatsapp/card':
        return (
          <Bubble>
            {formData.header_text ? (
              <Typography sx={{ fontSize: '14px', fontWeight: 700, mb: 0.25 }}>
                {formatMessage(formData.header_text)}
              </Typography>
            ) : null}
            <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', fontSize: '14px' }}>
              {formatMessage(body || sample.whatsappCard)}
            </Typography>
            <Timestamp />
          </Bubble>
        );

      case 'whatsapp/authentication': {
        const minutes = formData.code_expiration_minutes;
        return (
          <Bubble padded={false}>
            <Box sx={{ p: 1 }}>
              {/* WhatsApp writes this copy itself - it is shown greyed to make
                  clear the author cannot change it. */}
              <Typography variant="body2" sx={{ fontSize: '14px' }}>
                {richText(text.authCode, {
                  code: <Box component="span" sx={{ fontWeight: 800 }}>123456</Box>,
                })}
              </Typography>
              {formData.add_security_recommendation ? (
                <Typography sx={{ fontSize: '13px', mt: 0.5 }}>
                  {text.authSecurity}
                </Typography>
              ) : null}
              {minutes ? (
                <Typography sx={{ fontSize: '11px', color: WA_MUTED, mt: 0.5 }}>
                  {pluralText(text.authExpires, Number(minutes), locale)}
                </Typography>
              ) : null}
              <Timestamp />
            </Box>
            <Hairline />
            <Stack
              direction="row"
              spacing={0.75}
              alignItems="center"
              justifyContent="center"
              sx={{ py: 0.9, color: ACTION_BLUE }}
            >
              <Copy size={13} />
              <Typography sx={{ fontSize: '13.5px', fontWeight: 500, color: ACTION_BLUE }}>
                {formData.actions?.[0]?.copy_code_text || text.copyCode}
              </Typography>
            </Stack>
          </Bubble>
        );
      }

      case 'twilio/flows':
      case 'whatsapp/flows':
        return (
          <Bubble padded={false}>
            <Box sx={{ p: 1 }}>
              <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', fontSize: '14px' }}>
                {formatMessage(body || sample.flows)}
              </Typography>
              <Timestamp />
            </Box>
            <Hairline />
            <Stack
              direction="row"
              spacing={0.75}
              alignItems="center"
              justifyContent="center"
              sx={{ py: 0.9, color: ACTION_BLUE }}
            >
              <ExternalLink size={13} />
              <Typography sx={{ fontSize: '13.5px', fontWeight: 500, color: ACTION_BLUE }}>
                {formData.button_text || text.start}
              </Typography>
            </Stack>
            {/* The screens open OUTSIDE the chat, so previewing them in the
                bubble would be a lie. The count is the useful signal. */}
            {formData.pages?.length ? (
              <Box sx={{ bgcolor: 'rgba(0,0,0,0.03)', px: 1, py: 0.6 }}>
                <Typography sx={{ fontSize: '10px', color: WA_MUTED }}>
                  {pluralText(text.opensScreens, formData.pages.length, locale)}
                </Typography>
              </Box>
            ) : null}
          </Bubble>
        );

      default:
        return (
          <Bubble>
            <Typography variant="body2" color={WA_MUTED}>
              {formatText(text.unavailable, { type })}
            </Typography>
          </Bubble>
        );
    }
  };

  return (
    <Box>
      <Typography variant="h6" fontWeight="bold" align="center" gutterBottom>
        {text.title}
      </Typography>

      <Box
        sx={{
          mx: 'auto',
          width: '280px',
          height: '560px',
          bgcolor: '#DCF8C6',
          color: WA_TEXT,
          borderRadius: '40px',
          border: '12px solid #333',
          position: 'relative',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          backgroundImage:
            'url(https://raw.githubusercontent.com/AnshulRaja/WhatsApp-Clone-React/master/src/assets/bg.png)',
          backgroundSize: 'cover',
        }}
      >
        <Box sx={{ position: 'absolute', top: 0, width: '100%', display: 'flex', justifyContent: 'center' }}>
          <Box sx={{ width: '100px', height: '24px', bgcolor: '#333', borderRadius: '0 0 15px 15px' }} />
        </Box>

        <Box sx={{ bgcolor: '#075E54', p: 3.5, pb: 1.5, color: 'white' }}>
          <Typography variant="caption" fontWeight="bold">
            {text.phone}
          </Typography>
        </Box>

        <Box
          sx={{
            p: 1.5,
            flexGrow: 1,
            display: 'flex',
            flexDirection: 'column',
            gap: 1.5,
            overflowY: 'auto',
          }}
        >
          <Box sx={{ alignSelf: 'center', bgcolor: '#F0F2F5', px: 1, py: 0.5, borderRadius: 1.5, my: 1 }}>
            <Typography sx={{ fontSize: '10px', color: WA_MUTED, fontWeight: 'bold' }}>
              {text.today}
            </Typography>
          </Box>

          {renderContent()}
        </Box>
      </Box>
    </Box>
  );
}
