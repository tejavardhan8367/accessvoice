export const LANGUAGES = [
  { code: 'en', locale: 'en-IN', name: 'English', native: 'English' },
  { code: 'hi', locale: 'hi-IN', name: 'Hindi', native: 'हिन्दी' },
  { code: 'te', locale: 'te-IN', name: 'Telugu', native: 'తెలుగు' },
  { code: 'ta', locale: 'ta-IN', name: 'Tamil', native: 'தமிழ்' },
  { code: 'kn', locale: 'kn-IN', name: 'Kannada', native: 'ಕನ್ನಡ' },
  { code: 'ml', locale: 'ml-IN', name: 'Malayalam', native: 'മലയാളം' },
];
export const languageByCode = code => LANGUAGES.find(language => language.code === code);
export const MAX_TEXT_LENGTH = 4000;
