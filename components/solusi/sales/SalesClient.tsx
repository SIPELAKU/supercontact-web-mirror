"use client";

import React from 'react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { Box } from '@mui/material';
import SalesHero from './SalesHero';
import SalesChallenges from './SalesChallenges';
import SalesSolutions from './SalesSolutions';
import SalesComparison from './SalesComparison';
import SalesFAQ from './SalesFAQ';
import SalesImpactCTA from './SalesImpactCTA';
import RelatedReading from '@/components/layout/RelatedReading';
import { useLanguage } from '@/lib/context/LanguageContext';
import { strings } from '@/lib/utils/strings';

export default function SalesClient() {
    useLanguage();
    return (
        <Box sx={{ bgcolor: 'white' }}>
            <Navbar />
            <SalesHero />
            <SalesChallenges />
            <SalesSolutions />
            <SalesComparison />
            <SalesFAQ />
            <SalesImpactCTA />
            <RelatedReading
                heading={strings.related_sales_heading}
                items={[
                    { href: '/blog/lead-management', title: strings.related_lead_title, desc: strings.related_lead_desc },
                    { href: '/blog/sla-follow-up-leads', title: strings.related_sla_title, desc: strings.related_sla_desc },
                    { href: '/blog/checklist-audit-kebocoran-leads', title: strings.related_audit_title, desc: strings.related_audit_desc },
                ]}
            />
            <Footer />
        </Box>
    );
}
