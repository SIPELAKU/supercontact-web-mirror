// lib/constants/assistant.ts

import { DICTIONARIES, type Language } from "@/lib/constants/i18n";

// The assistant has Indonesian articles only, and its cards and answers come
// in this language. So the panel's own text stays in it too, whatever the app
// is set to: the AI tells people to click "Ya". Once English articles exist,
// use the app's language (useT) here and in `locale`.
export const ASSISTANT_LANGUAGE: Language = "id";

export const ASSISTANT_TEXT = DICTIONARIES[ASSISTANT_LANGUAGE].assistant;
