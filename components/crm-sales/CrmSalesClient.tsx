"use client";

import { Box } from "@mui/material";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import CrmSalesHero from "./CrmSalesHero";
import CrmSalesFeatures from "./CrmSalesFeatures";
import CrmSalesWhyChoose from "./CrmSalesWhyChoose";
import CrmSalesComparison from "./CrmSalesComparison";
import CrmSalesFAQ from "./CrmSalesFAQ";
import CrmSalesCta from "./CrmSalesCta";
import RelatedReading from "@/components/layout/RelatedReading";
import { useLanguage } from "@/lib/context/LanguageContext";
import { strings } from "@/lib/utils/strings";

export default function CrmSalesClient() {
    useLanguage();
    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
            <Navbar />
            <main>
                <CrmSalesHero />
                <CrmSalesFeatures />
                <CrmSalesWhyChoose />
                <CrmSalesComparison />
                <CrmSalesFAQ />
                <CrmSalesCta />
                <RelatedReading
                    heading={strings.related_sales_heading}
                    items={[
                        { href: "/blog/lead-management", title: strings.related_lead_title, desc: strings.related_lead_desc },
                        { href: "/blog/lead-routing-adalah", title: strings.related_routing_title, desc: strings.related_routing_desc },
                        { href: "/blog/sla-follow-up-leads", title: strings.related_sla_title, desc: strings.related_sla_desc },
                    ]}
                />
            </main>
            <Footer />
        </Box>
    );
}
