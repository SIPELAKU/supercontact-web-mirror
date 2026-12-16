"use client";

import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import OmniHero from "./OmniHero";
import OmniIntegration from "./OmniIntegration";
import OmniCollaboration from "./OmniCollaboration";
import OmniComparison from "./OmniComparison";
import OmniFAQ from "./OmniFAQ";
import OmniCta from "./OmniCta";
import RelatedReading from "@/components/layout/RelatedReading";
import { useLanguage } from "@/lib/context/LanguageContext";
import { strings } from "@/lib/utils/strings";

export default function OmniPublicClient() {
    useLanguage();
    return (
        <div className="flex flex-col min-h-screen">
            <Navbar />
            <main>
                <OmniHero />
                <OmniIntegration />
                <OmniCollaboration />
                <OmniComparison />
                <OmniFAQ />
                <OmniCta />
                <RelatedReading
                    heading={strings.related_omni_heading}
                    items={[
                        { href: "/blog/integrasi-whatsapp-business-crm", title: strings.related_wa_title, desc: strings.related_wa_desc },
                        { href: "/blog/lead-management", title: strings.related_lead_title, desc: strings.related_lead_omni_desc },
                        { href: "/blog/mql-vs-sql", title: strings.related_mql_title, desc: strings.related_mql_desc },
                    ]}
                />
            </main>
            <Footer />
        </div>
    );
}
