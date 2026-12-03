"use client";

import { Box, Typography, Paper } from "@mui/material";
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import { useLanguage } from "@/lib/context/LanguageContext";
import { strings } from "@/lib/utils/strings";
import { getWhatsAppLink } from '@/lib/utils/wa-link';
import PageHero from '@/components/marketing/PageHero';

export default function TravelHero() {
    useLanguage();

    return (
        <PageHero
            badge={strings.formatString(strings.hero_slide_badge_solusi, strings.sol_ind_travel)}
            title={strings.travel_hero_title}
            description={strings.travel_hero_desc}
            trackSource="solusi/tour-travel"
            secondaryCta={{
                label: strings.travel_hero_btn_consult,
                href: getWhatsAppLink('/solusi/tour-travel'),
                external: true,
                icon: <WhatsAppIcon />,
                trackLabel: 'hero_wa_cta',
            }}
            visual={<TravelHeroVisual />}
        />
    );
}

// Right-side hero visual, also reused by the homepage hero slider
// (components/home/HeroSlider.tsx) so the slide matches this page exactly.
export function TravelHeroVisual() {
    return (
        <Box sx={{ flex: 1, width: '100%', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>

            <Paper
                elevation={16}
                sx={{
                    position: 'relative',
                    zIndex: 3,
                    borderRadius: '16px',
                    width: '100%',
                    p: 3,
                    bgcolor: 'var(--dk-surface, white)',
                    transform: { lg: 'perspective(1000px) rotateY(-5deg) rotateX(2deg)' },
                    transition: 'all 0.4s ease',
                    '&:hover': {
                        transform: { lg: 'perspective(1000px) rotateY(0deg) rotateX(0deg) translateY(-5px)' }
                    }
                }}
            >
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                    <Box>
                        <Typography sx={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--dk-text, #1E293B)' }}>
                            {strings.travel_hero_mockup_title}
                        </Typography>
                        <Typography sx={{ fontSize: '0.85rem', color: 'var(--dk-muted, #64748B)' }}>
                            {strings.travel_hero_mockup_period}
                        </Typography>
                    </Box>
                    <Box sx={{
                        bgcolor: '#DCFCE7', color: '#16A34A', px: 1.5, py: 0.5,
                        borderRadius: '12px', fontSize: '0.75rem', fontWeight: 700
                    }}>
                        {strings.travel_hero_mockup_stats}
                    </Box>
                </Box>

                {/* Kanban Columns */}
                <Box sx={{ display: 'flex', gap: 2, overflowX: 'auto', pb: 1 }}>

                    {/* Column 1: Tanya Paket */}
                    <Box sx={{ flex: 1, minWidth: '150px' }}>
                        <Typography sx={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--dk-muted, #94A3B8)', mb: 1, textTransform: 'uppercase' }}>
                            {strings.travel_hero_mockup_col1}
                        </Typography>
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                            <Paper variant="outlined" sx={{ p: 1.5, borderRadius: '8px', borderLeft: '4px solid var(--dk-line, #E2E8F0)' }}>
                                <Typography sx={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--dk-text, #334155)' }}>Bpk. Rahmat</Typography>
                                <Typography sx={{ fontSize: '0.7rem', color: 'var(--dk-muted, #64748B)' }}>Paket Umrah Plus</Typography>
                            </Paper>
                            <Paper variant="outlined" sx={{ p: 1.5, borderRadius: '8px', borderLeft: '4px solid #FCD34D' }}>
                                <Typography sx={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--dk-text, #334155)' }}>Siska Indriani</Typography>
                                <Typography sx={{ fontSize: '0.7rem', color: 'var(--dk-muted, #64748B)' }}>Dari Facebook DM</Typography>
                            </Paper>
                        </Box>
                    </Box>

                    {/* Column 2: Proses DP / Visa */}
                    <Box sx={{ flex: 1, minWidth: '150px' }}>
                        <Typography sx={{ fontSize: '0.7rem', fontWeight: 700, color: '#F59E0B', mb: 1, textTransform: 'uppercase' }}>
                            {strings.travel_hero_mockup_col2}
                        </Typography>
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                            <Paper variant="outlined" sx={{ p: 1.5, borderRadius: '8px', borderLeft: '4px solid #F59E0B' }}>
                                <Typography sx={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--dk-text, #334155)' }}>Sdr. Kevin</Typography>
                                <Typography sx={{ fontSize: '0.7rem', color: 'var(--dk-muted, #64748B)' }}>Visa Turkiye</Typography>
                            </Paper>
                        </Box>
                    </Box>

                    {/* Column 3: Lunas / Berangkat */}
                    <Box sx={{ flex: 1, minWidth: '150px' }}>
                        <Typography sx={{ fontSize: '0.7rem', fontWeight: 700, color: '#10B981', mb: 1, textTransform: 'uppercase' }}>
                            {strings.travel_hero_mockup_col3}
                        </Typography>
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                            <Paper variant="outlined" sx={{ p: 1.5, borderRadius: '8px', borderLeft: '4px solid #10B981' }}>
                                <Typography sx={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--dk-text, #334155)' }}>Ibu Sari</Typography>
                                <Typography sx={{ fontSize: '0.7rem', color: '#10B981', fontWeight: 600 }}>Lunas & Siap</Typography>
                            </Paper>
                        </Box>
                    </Box>

                </Box>

            </Paper>

        </Box>
    );
}
