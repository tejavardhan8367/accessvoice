import { Mic, Volume2, Languages, TextCursorInput } from 'lucide-react';
export const FEATURES = [
  {
    id: 'speech-to-text', title: 'Speech to Text', description: 'Speak naturally and see your words appear as text, ready to edit or share.',
    action: 'Start speaking', icon: Mic, color: 'blue',
  },
  {
    id: 'text-to-speech', title: 'Text to Speech', description: 'Type your message and let a clear digital voice speak it for you.',
    action: 'Read a message', icon: Volume2, color: 'purple',
  },
  {
    id: 'translator', title: 'AI Translator', description: 'Connect across languages with AI-powered translation across six languages.',
    action: 'Translate text', icon: Languages, color: 'teal',
  },
  {
    id: 'simplify', title: 'Simplify My Message', description: 'Make complicated sentences easier to read, understand and communicate.',
    action: 'Simplify text', icon: TextCursorInput, color: 'indigo',
  },
];
