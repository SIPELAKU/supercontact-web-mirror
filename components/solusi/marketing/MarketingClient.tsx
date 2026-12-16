"use client";

import React from 'react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { Box } from '@mui/material';
import MarketingHero from './MarketingHero';
import MarketingChallenges from './MarketingChallenges';
import MarketingSolutions from './MarketingSolutions';
import MarketingImpactCTA from './MarketingImpactCTA';
import MarketingComparison from './MarketingComparison';
import MarketingFAQ from './MarketingFAQ';
import RelatedReading from '@/components/layout/RelatedReading';
import { useLanguage } from '@/lib/context/LanguageContext';
import { strings } from '@/lib/utils/strings';

export default function MarketingClient() {
    useLanguage();
    return (
        <Box sx={{ bgcolor: 'white' }}>
            <Navbar />
            <MarketingHero />
            <MarketingChallenges />
            <MarketingSolutions />
            <MarketingComparison />
            <MarketingFAQ />
            <MarketingImpactCTA />
            <RelatedReading
                heading={strings.related_mkt_heading}
                items={[
                    { href: '/blog/mql-vs-sql', title: strings.related_mql_title, desc: strings.related_mql_desc },
                    { href: '/blog/kesalahan-umum-integrasi-sales-marketing', title: strings.related_mistakes_title, desc: strings.related_mistakes_desc },
                    { href: '/blog/cara-menghitung-leads-yang-hilang', title: strings.related_lost_title, desc: strings.related_lost_desc },
                ]}
            />
            <Footer />
        </Box>
    );
}
