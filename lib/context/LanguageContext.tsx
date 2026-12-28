'use client';
import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { strings } from '@/lib/utils/strings';
import { isFeatureHidden } from '@/lib/config/featureFlags';
import { LANGUAGE_STORAGE_KEY, type Language } from '@/lib/constants/i18n/settings';
import { setErrorLanguage } from '@/lib/utils/errorHandler';
import { appLanguage as resolveAppLanguage, parseLanguage, readStoredLanguage, siteLanguage, writeStoredLanguage } from '@/lib/utils/language';

interface LanguageContextProps {
    /** The public site's language (Navbar ID/EN button, `strings`). */
    language: Language;
    /** The logged-in app's language (`useT`). */
    appLanguage: Language;
    setLanguage: (lang: Language) => void;
}

const LanguageContext = createContext<LanguageContextProps | undefined>(undefined);

function browserStorage(): Storage | null {
    try {
        return typeof window === 'undefined' ? null : window.localStorage;
    } catch {
        return null;
    }
}

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
    // While the app's switch is hidden, everything works as before: the site
    // starts in Indonesian, its choice is not saved, and the app stays English.
    const switchHidden = isFeatureHidden('languageSwitch');
    const [choice, setChoice] = useState<Language | null>(null);
    const language = siteLanguage(choice);
    const appLanguage = resolveAppLanguage(choice, switchHidden);

    // The public pages read `strings` while they render, so it is set here,
    // before they render, and not in an effect: an effect of the first render
    // put Indonesian back after the saved choice was applied, and the login
    // page stayed Indonesian until something re-rendered it (a keystroke).
    // It is only ever set while rendering (here and in useLanguage), never from
    // an effect or a click: see useLanguage.
    strings.setLanguage(language);

    const setLanguage = (lang: Language) => {
        setChoice(lang);
        if (!switchHidden) writeStoredLanguage(browserStorage(), lang);
    };

    // The saved choice, and a choice made in another tab.
    useEffect(() => {
        if (switchHidden) return;
        const stored = readStoredLanguage(browserStorage());
        if (stored) setChoice(stored);
        const onStorage = (event: StorageEvent) => {
            const next = event.key === LANGUAGE_STORAGE_KEY ? parseLanguage(event.newValue) : null;
            if (next) setChoice(next);
        };
        window.addEventListener('storage', onStorage);
        return () => window.removeEventListener('storage', onStorage);
    }, [switchHidden]);

    useEffect(() => {
        document.documentElement.lang = language;
    }, [language]);

    useEffect(() => {
        setErrorLanguage(appLanguage);
    }, [appLanguage]);

    return (
        <LanguageContext.Provider value={{ language, appLanguage, setLanguage }}>
            {children}
        </LanguageContext.Provider>
    );
};

export const useLanguage = () => {
    const context = useContext(LanguageContext);
    if (!context) {
        throw new Error('useLanguage must be used within a LanguageProvider');
    }
    // `strings` is one shared object, read while rendering. React hydrates a
    // page part inside a Suspense boundary (every page, under app/loading.tsx)
    // AFTER the provider's effect has applied the saved choice. That part must
    // still draw the language of its server HTML, which is the language this
    // render sees, or React reports "Text content does not match
    // server-rendered HTML". So every reader sets it to its own language first.
    strings.setLanguage(context.language);
    return context;
};
