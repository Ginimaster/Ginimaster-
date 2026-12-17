/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { ActiveLessonScreen } from './components/ActiveLessonScreen';
import { AdminPanel } from './components/AdminPanel';
import { HomeScreen } from './components/HomeScreen';
import { LessonSummarySheet } from './components/LessonSummarySheet';
import { PinModal } from './components/PinModal';
import {
  CefrLevel,
  CurriculumBookId,
  LessonSummary,
  TeacherId,
  TeachingMethodId,
  TranscriptEntry,
} from './types/lesson';
import { DEFAULT_SITE_SETTINGS, SiteSettings } from './types/siteSettings';

type AppView = 'home' | 'lesson' | 'summary' | 'admin';

const SUMMARY_STORAGE_KEY = 'ginimaster_last_summary_v1';
const SETTINGS_STORAGE_KEY = 'ginimaster_site_settings_v1';

export default function App() {
  const [view, setView] = useState<AppView>('home');
  const [selectedTeacher, setSelectedTeacher] = useState<TeacherId>('gini');
  const [selectedMethod, setSelectedMethod] =
    useState<TeachingMethodId>('auto');
  const [selectedBook, setSelectedBook] = useState<CurriculumBookId>('auto');
  const [activeSummary, setActiveSummary] = useState<LessonSummary | null>(null);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [lastSavedSummary, setLastSavedSummary] =
    useState<LessonSummary | null>(null);

  const [siteSettings, setSiteSettings] = useState<SiteSettings>(() => {
    try {
      const cached = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (cached) {
        return { ...DEFAULT_SITE_SETTINGS, ...(JSON.parse(cached) as Partial<SiteSettings>) };
      }
    } catch {
      // ignore invalid cache
    }
    return DEFAULT_SITE_SETTINGS;
  });

  const [showPinModal, setShowPinModal] = useState(false);
  const [adminPin, setAdminPin] = useState<string>('');

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SUMMARY_STORAGE_KEY);
      if (raw) {
        setLastSavedSummary(JSON.parse(raw) as LessonSummary);
      }
    } catch {
      // ignore invalid storage
    }

    fetch('/api/settings')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: SiteSettings | null) => {
        if (data && typeof data === 'object') {
          setSiteSettings(data);
          try {
            localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(data));
          } catch {
            // ignore
          }
        }
      })
      .catch(() => {
        // keep cached or default settings
      });
  }, []);

  const handleSaveSiteSettings = useCallback(
    async (next: SiteSettings): Promise<boolean> => {
      try {
        const res = await fetch('/api/settings', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'x-admin-pin': adminPin,
          },
          body: JSON.stringify(next),
        });
        if (!res.ok) return false;
        const data = (await res.json()) as { ok: boolean; settings?: SiteSettings };
        if (data.settings) {
          setSiteSettings(data.settings);
          try {
            localStorage.setItem(
              SETTINGS_STORAGE_KEY,
              JSON.stringify(data.settings)
            );
          } catch {
            // ignore
          }
        }
        return true;
      } catch {
        return false;
      }
    },
    [adminPin]
  );

  const handleResetSiteSettings = useCallback(async (): Promise<SiteSettings | null> => {
    try {
      const res = await fetch('/api/settings/reset', {
        method: 'POST',
        headers: {
          'x-admin-pin': adminPin,
        },
      });
      if (!res.ok) return null;
      const data = (await res.json()) as { ok: boolean; settings?: SiteSettings };
      if (data.settings) {
        setSiteSettings(data.settings);
        try {
          localStorage.setItem(
            SETTINGS_STORAGE_KEY,
            JSON.stringify(data.settings)
          );
        } catch {
          // ignore
        }
        return data.settings;
      }
      return null;
    } catch {
      return null;
    }
  }, [adminPin]);

  const handleStartLesson = useCallback((teacherId: TeacherId) => {
    setSelectedTeacher(teacherId);
    setActiveSummary(null);
    setView('lesson');
  }, []);

  const handleLessonComplete = useCallback(
    async (
      transcript: TranscriptEntry[],
      detectedLevel: CefrLevel | null,
      durationSeconds: number
    ) => {
      setView('summary');
      setIsSummarizing(true);

      const fallbackSummary: LessonSummary = {
        teacherId: selectedTeacher,
        level: detectedLevel || 'A2',
        summaryKa:
          'დღეს ვივარჯიშეთ ბუნებრივ საუბარში და გავამყარეთ სასაუბრო ინგლისურის უნარები.',
        keyPhrases: [],
        encouragementKa:
          'დღეს ვისწავლეთ ეს და გუშინდელ შენს თავზე ცოტათი წინ ხარ',
        completedAt: new Date().toISOString(),
        durationSeconds,
      };

      try {
        const res = await fetch('/api/lesson-summary', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            teacherId: selectedTeacher,
            detectedLevel,
            transcript: transcript.map((t) => ({
              speaker: t.speaker,
              text: t.text,
            })),
          }),
        });

        if (!res.ok) {
          throw new Error('Summary request failed');
        }

        const data = (await res.json()) as {
          level?: string;
          summaryKa?: string;
          keyPhrases?: Array<{ english: string; georgian: string }>;
          encouragementKa?: string;
        };

        const fullSummary: LessonSummary = {
          teacherId: selectedTeacher,
          level: data.level || detectedLevel || 'A2',
          summaryKa: data.summaryKa || fallbackSummary.summaryKa,
          keyPhrases: Array.isArray(data.keyPhrases) ? data.keyPhrases : [],
          encouragementKa:
            data.encouragementKa || fallbackSummary.encouragementKa,
          completedAt: new Date().toISOString(),
          durationSeconds,
        };

        setActiveSummary(fullSummary);
        setLastSavedSummary(fullSummary);
        try {
          localStorage.setItem(SUMMARY_STORAGE_KEY, JSON.stringify(fullSummary));
        } catch {
          // ignore storage quota errors
        }
      } catch {
        setActiveSummary(fallbackSummary);
        setLastSavedSummary(fallbackSummary);
      } finally {
        setIsSummarizing(false);
      }
    },
    [selectedTeacher]
  );

  const handleDismissLastSummary = useCallback(() => {
    setLastSavedSummary(null);
    try {
      localStorage.removeItem(SUMMARY_STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  if (view === 'lesson') {
    return (
      <ActiveLessonScreen
        teacherId={selectedTeacher}
        methodId={selectedMethod}
        bookId={selectedBook}
        onExitHome={() => setView('home')}
        onLessonComplete={handleLessonComplete}
      />
    );
  }

  if (view === 'summary') {
    return (
      <LessonSummarySheet
        summary={activeSummary}
        isLoading={isSummarizing}
        onPracticeAgain={() => handleStartLesson(selectedTeacher)}
        onGoHome={() => setView('home')}
      />
    );
  }

  if (view === 'admin') {
    return (
      <AdminPanel
        settings={siteSettings}
        adminPin={adminPin}
        onSaveSettings={handleSaveSiteSettings}
        onResetSettings={handleResetSiteSettings}
        onBack={() => setView('home')}
      />
    );
  }

  return (
    <>
      <HomeScreen
        siteSettings={siteSettings}
        selectedMethod={selectedMethod}
        selectedBook={selectedBook}
        onChangeMethod={setSelectedMethod}
        onChangeBook={setSelectedBook}
        onSelectTeacher={handleStartLesson}
        onSecretAdminTrigger={() => setShowPinModal(true)}
        lastSummary={lastSavedSummary}
        onDismissSummary={handleDismissLastSummary}
      />
      <PinModal
        isOpen={showPinModal}
        onClose={() => setShowPinModal(false)}
        onVerified={(pin) => {
          setAdminPin(pin);
          setShowPinModal(false);
          setView('admin');
        }}
      />
    </>
  );
}
