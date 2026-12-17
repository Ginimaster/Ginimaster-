import 'dotenv/config';
import express from 'express';
import fs from 'fs/promises';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import {
  GoogleGenAI,
  LiveServerMessage,
  Modality,
  Type,
  FunctionDeclaration,
} from '@google/genai';
import {
  CurriculumBookId,
  TEACHERS,
  TeacherId,
  TeachingMethodId,
  buildTutorSystemInstruction,
} from './src/server/tutorPrompt.ts';
import {
  DEFAULT_SITE_SETTINGS,
  MarqueeSpeed,
  SiteSettings,
} from './src/types/siteSettings.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SETTINGS_FILE = path.resolve(__dirname, 'data', 'site-settings.json');
const ADMIN_PIN = process.env.ADMIN_PIN || '2213';

function sanitizeString(val: unknown, fallback: string, maxLen = 500): string {
  if (typeof val !== 'string') return fallback;
  return val.slice(0, maxLen);
}

function mergeSettings(raw: Partial<SiteSettings> | null | undefined): SiteSettings {
  if (!raw || typeof raw !== 'object') return DEFAULT_SITE_SETTINGS;
  const speed: MarqueeSpeed =
    raw.marqueeSpeed === '0.5' || raw.marqueeSpeed === '1' || raw.marqueeSpeed === '2'
      ? raw.marqueeSpeed
      : DEFAULT_SITE_SETTINGS.marqueeSpeed;

  return {
    brandName: sanitizeString(raw.brandName, DEFAULT_SITE_SETTINGS.brandName, 60) || DEFAULT_SITE_SETTINGS.brandName,
    headerTagline: sanitizeString(raw.headerTagline, DEFAULT_SITE_SETTINGS.headerTagline, 120),
    marqueeEnabled: typeof raw.marqueeEnabled === 'boolean' ? raw.marqueeEnabled : DEFAULT_SITE_SETTINGS.marqueeEnabled,
    marqueeText: sanitizeString(raw.marqueeText, DEFAULT_SITE_SETTINGS.marqueeText, 400),
    marqueeSpeed: speed,
    heroEyebrow: sanitizeString(raw.heroEyebrow, DEFAULT_SITE_SETTINGS.heroEyebrow, 140),
    heroTitle: sanitizeString(raw.heroTitle, DEFAULT_SITE_SETTINGS.heroTitle, 220),
    heroDescription: sanitizeString(raw.heroDescription, DEFAULT_SITE_SETTINGS.heroDescription, 600),
    tutors: {
      gini: {
        nameKa: sanitizeString(raw.tutors?.gini?.nameKa, DEFAULT_SITE_SETTINGS.tutors.gini.nameKa, 40),
        nameEn: sanitizeString(raw.tutors?.gini?.nameEn, DEFAULT_SITE_SETTINGS.tutors.gini.nameEn, 40),
        genderLabelKa: sanitizeString(raw.tutors?.gini?.genderLabelKa, DEFAULT_SITE_SETTINGS.tutors.gini.genderLabelKa, 60),
        genderLabelEn: sanitizeString(raw.tutors?.gini?.genderLabelEn, DEFAULT_SITE_SETTINGS.tutors.gini.genderLabelEn, 60),
        styleKa: sanitizeString(raw.tutors?.gini?.styleKa, DEFAULT_SITE_SETTINGS.tutors.gini.styleKa, 240),
        greetingPreviewKa: sanitizeString(raw.tutors?.gini?.greetingPreviewKa, DEFAULT_SITE_SETTINGS.tutors.gini.greetingPreviewKa, 240),
      },
      gina: {
        nameKa: sanitizeString(raw.tutors?.gina?.nameKa, DEFAULT_SITE_SETTINGS.tutors.gina.nameKa, 40),
        nameEn: sanitizeString(raw.tutors?.gina?.nameEn, DEFAULT_SITE_SETTINGS.tutors.gina.nameEn, 40),
        genderLabelKa: sanitizeString(raw.tutors?.gina?.genderLabelKa, DEFAULT_SITE_SETTINGS.tutors.gina.genderLabelKa, 60),
        genderLabelEn: sanitizeString(raw.tutors?.gina?.genderLabelEn, DEFAULT_SITE_SETTINGS.tutors.gina.genderLabelEn, 60),
        styleKa: sanitizeString(raw.tutors?.gina?.styleKa, DEFAULT_SITE_SETTINGS.tutors.gina.styleKa, 240),
        greetingPreviewKa: sanitizeString(raw.tutors?.gina?.greetingPreviewKa, DEFAULT_SITE_SETTINGS.tutors.gina.greetingPreviewKa, 240),
      },
    },
    contact: {
      showContact: typeof raw.contact?.showContact === 'boolean' ? raw.contact.showContact : DEFAULT_SITE_SETTINGS.contact.showContact,
      phone: sanitizeString(raw.contact?.phone, DEFAULT_SITE_SETTINGS.contact.phone, 80),
      email: sanitizeString(raw.contact?.email, DEFAULT_SITE_SETTINGS.contact.email, 120),
      address: sanitizeString(raw.contact?.address, DEFAULT_SITE_SETTINGS.contact.address, 200),
      websiteOrSocial: sanitizeString(raw.contact?.websiteOrSocial, DEFAULT_SITE_SETTINGS.contact.websiteOrSocial, 120),
    },
    footerNote: sanitizeString(raw.footerNote, DEFAULT_SITE_SETTINGS.footerNote, 200),
  };
}

async function readSiteSettings(): Promise<SiteSettings> {
  try {
    const content = await fs.readFile(SETTINGS_FILE, 'utf-8');
    return mergeSettings(JSON.parse(content) as Partial<SiteSettings>);
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}

async function writeSiteSettings(next: SiteSettings): Promise<void> {
  await fs.mkdir(path.dirname(SETTINGS_FILE), { recursive: true });
  await fs.writeFile(SETTINGS_FILE, JSON.stringify(next, null, 2), 'utf-8');
}

const PORT = Number(process.env.PORT || 3000);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: { 'User-Agent': 'aistudio-build' },
  },
});

// Live API (BidiGenerateContent) requires v1beta
const liveAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: { 'User-Agent': 'aistudio-build' },
  },
});

const reportEnglishLevelTool: FunctionDeclaration = {
  name: 'report_english_level',
  description:
    'Records or recalibrates the assessed CEFR English proficiency level (A1, A2, B1, B2, C1, C2) of the student after evaluating their English diagnostic answers or ongoing speech.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      level: {
        type: Type.STRING,
        description: 'Detected CEFR level: A1, A2, B1, B2, C1, or C2',
      },
      rationaleKa: {
        type: Type.STRING,
        description: 'Brief 1-sentence note in Georgian explaining the level.',
      },
    },
    required: ['level'],
  },
};

const app = express();
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, hasKey: Boolean(process.env.GEMINI_API_KEY) });
});

app.get('/api/settings', async (_req, res) => {
  const settings = await readSiteSettings();
  res.json(settings);
});

app.post('/api/admin/verify', (req, res) => {
  const { pin } = (req.body || {}) as { pin?: string };
  if (typeof pin === 'string' && pin.trim() === ADMIN_PIN) {
    res.json({ ok: true });
    return;
  }
  res.status(401).json({ ok: false, error: 'არასწორი პინ კოდი' });
});

app.put('/api/settings', async (req, res) => {
  const headerPin = req.headers['x-admin-pin'];
  const pin = typeof headerPin === 'string' ? headerPin.trim() : '';
  if (pin !== ADMIN_PIN) {
    res.status(401).json({ ok: false, error: 'ავტორიზაცია უარყოფილია' });
    return;
  }

  try {
    const merged = mergeSettings(req.body as Partial<SiteSettings>);
    await writeSiteSettings(merged);
    res.json({ ok: true, settings: merged });
  } catch (err) {
    console.error('Error saving site settings:', err);
    res.status(500).json({ ok: false, error: 'შენახვა ვერ მოხერხდა' });
  }
});

app.post('/api/settings/reset', async (req, res) => {
  const headerPin = req.headers['x-admin-pin'];
  const pin = typeof headerPin === 'string' ? headerPin.trim() : '';
  if (pin !== ADMIN_PIN) {
    res.status(401).json({ ok: false, error: 'ავტორიზაცია უარყოფილია' });
    return;
  }

  try {
    await writeSiteSettings(DEFAULT_SITE_SETTINGS);
    res.json({ ok: true, settings: DEFAULT_SITE_SETTINGS });
  } catch (err) {
    console.error('Error resetting site settings:', err);
    res.status(500).json({ ok: false, error: 'აღდგენა ვერ მოხერხდა' });
  }
});

app.post('/api/lesson-summary', async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({ error: 'GEMINI_API_KEY is not configured.' });
      return;
    }

    const { teacherId, detectedLevel, transcript } = req.body as {
      teacherId?: TeacherId;
      detectedLevel?: string | null;
      transcript?: Array<{ speaker: string; text: string }>;
    };

    if (!Array.isArray(transcript) || transcript.length === 0) {
      res.json({
        level: detectedLevel || 'A2',
        summaryKa: 'დღეს პირველი გაცნობითი საუბარი ჩავატარეთ.',
        keyPhrases: [],
        encouragementKa:
          'დღეს ვისწავლეთ ეს და გუშინდელ შენს თავზე ცოტათი წინ ხარ',
      });
      return;
    }

    const formattedTranscript = transcript
      .slice(-40)
      .map((entry) => `${entry.speaker === 'teacher' ? 'Teacher' : 'Student'}: ${entry.text}`)
      .join('\n');

    const teacherName = teacherId === 'gina' ? 'ჯინა (Gina)' : 'ჯინი (Gini)';

    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      system_instruction: `You are ${teacherName}, summarizing an English tutoring voice session for a Georgian-speaking student. Write clear, warm Georgian explanations alongside exact natural English spoken chunks/phrases practiced (Chunking method). Always keep keyPhrases concise (2 to 5 items).`,
      input: `Detected level so far: ${detectedLevel || 'Not yet set'}\n\nConversation transcript:\n${formattedTranscript}\n\nGenerate a structured JSON summary of what the student practiced and learned today.`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            level: {
              type: 'string',
              description: 'CEFR level (A1, A2, B1, B2, C1, or C2)',
            },
            summaryKa: {
              type: 'string',
              description: '2-3 warm sentences in Georgian summarizing today’s lesson.',
            },
            keyPhrases: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  english: { type: 'string' },
                  georgian: { type: 'string' },
                },
                required: ['english', 'georgian'],
              },
            },
            encouragementKa: {
              type: 'string',
              description:
                'Must be: დღეს ვისწავლეთ ეს და გუშინდელ შენს თავზე ცოტათი წინ ხარ',
            },
          },
          required: ['level', 'summaryKa', 'keyPhrases', 'encouragementKa'],
        },
      },
    });

    const raw = interaction.output_text?.trim() || '{}';
    const parsed = JSON.parse(raw);
    res.json({
      ...parsed,
      encouragementKa:
        'დღეს ვისწავლეთ ეს და გუშინდელ შენს თავზე ცოტათი წინ ხარ',
    });
  } catch (err) {
    console.error('Error generating lesson summary:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to summarize lesson.',
    });
  }
});

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws/live' });

wss.on('connection', async (clientWs, req) => {
  const url = new URL(req.url || '/ws/live', `http://${req.headers.host || 'localhost'}`);
  const rawTeacher = url.searchParams.get('teacher');
  const teacherId: TeacherId = rawTeacher === 'gina' ? 'gina' : 'gini';
  const teacher = TEACHERS[teacherId];

  const rawMethod = url.searchParams.get('method') as TeachingMethodId | null;
  const methodId: TeachingMethodId =
    rawMethod && ['auto', 'roleplay', 'shadowing', 'chunking', 'i_plus_1'].includes(rawMethod)
      ? rawMethod
      : 'auto';

  const rawBook = url.searchParams.get('book') as CurriculumBookId | null;
  const bookId: CurriculumBookId =
    rawBook && ['auto', 'english_file', 'speakout', 'cutting_edge', 'vocab_in_use'].includes(rawBook)
      ? rawBook
      : 'auto';

  if (!process.env.GEMINI_API_KEY) {
    clientWs.send(
      JSON.stringify({
        type: 'error',
        message: 'API key is not configured in Settings > Secrets.',
      })
    );
    clientWs.close();
    return;
  }

  let liveSession: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;
  let closed = false;

  const safeSend = (payload: Record<string, unknown>) => {
    if (!closed && clientWs.readyState === WebSocket.OPEN) {
      clientWs.send(JSON.stringify(payload));
    }
  };

  try {
    liveSession = await liveAi.live.connect({
      model: 'gemini-4-live',
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: teacher.voiceName,
            },
          },
        },
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        tools: [{ functionDeclarations: [reportEnglishLevelTool] }],
        systemInstruction: buildTutorSystemInstruction(teacherId, methodId, bookId),
      },
      callbacks: {
        onopen: () => {
          safeSend({ type: 'ready', teacher: teacherId });
        },
        onmessage: (message: LiveServerMessage) => {
          const content = message.serverContent;

          if (content?.interrupted) {
            safeSend({ type: 'interrupted' });
          }

          if (content?.inputTranscription?.text) {
            safeSend({
              type: 'input_transcript',
              text: content.inputTranscription.text,
              finished: Boolean(content.inputTranscription.finished),
            });
          }

          if (content?.outputTranscription?.text) {
            safeSend({
              type: 'output_transcript',
              text: content.outputTranscription.text,
              finished: Boolean(content.outputTranscription.finished),
            });
          }

          for (const part of content?.modelTurn?.parts ?? []) {
            if (part.inlineData?.data) {
              safeSend({
                type: 'audio',
                data: part.inlineData.data,
              });
            }
          }

          if (content?.turnComplete) {
            safeSend({ type: 'turn_complete' });
          }

          for (const call of message.toolCall?.functionCalls ?? []) {
            if (call.name === 'report_english_level') {
              const args = (call.args || {}) as {
                level?: string;
                rationaleKa?: string;
              };
              const normalizedLevel = (args.level || '').toUpperCase().trim();
              if (/^(A1|A2|B1|B2|C1|C2)$/.test(normalizedLevel)) {
                safeSend({
                  type: 'level',
                  level: normalizedLevel,
                  rationaleKa: args.rationaleKa || '',
                });
              }
              liveSession?.sendToolResponse({
                functionResponses: [
                  {
                    id: call.id,
                    name: call.name,
                    response: { ok: true, recordedLevel: normalizedLevel },
                  },
                ],
              });
            }
          }
        },
        onerror: (errorEvent) => {
          console.error('Gemini Live error:', errorEvent);
          safeSend({
            type: 'error',
            message: 'Voice connection interrupted. Please try reconnecting.',
          });
        },
        onclose: () => {
          safeSend({ type: 'closed' });
        },
      },
    });

    // Trigger ultra-brief warm Georgian greeting from the AI tutor
    liveSession.sendRealtimeInput({
      text: 'The student just joined. Greet them very briefly in Georgian (1-2 short sentences max: say hello, ask how they are, and ask if they are ready to start). Once they say yes, ask ALL diagnostic test questions strictly in English.',
    });
  } catch (err) {
    console.error('Failed to connect to Gemini Live:', err);
    safeSend({
      type: 'error',
      message:
        err instanceof Error
          ? err.message
          : 'Unable to start voice session with Gemini Live.',
    });
    clientWs.close();
    return;
  }

  clientWs.on('message', (rawData) => {
    if (!liveSession || closed) return;
    try {
      const msg = JSON.parse(rawData.toString()) as {
        type: string;
        data?: string;
        text?: string;
      };

      if (msg.type === 'audio' && msg.data) {
        liveSession.sendRealtimeInput({
          audio: {
            data: msg.data,
            mimeType: 'audio/pcm;rate=16000',
          },
        });
      } else if (msg.type === 'text' && msg.text) {
        liveSession.sendRealtimeInput({
          text: msg.text,
        });
      } else if (msg.type === 'finish') {
        liveSession.sendRealtimeInput({
          text: 'მოსწავლემ დააჭირა გაკვეთილის დასრულების ღილაკს. გთხოვ, თბილად დაემშვიდობე ქართულად, მოკლედ შეაჯამე რა ვისწავლეთ დღეს და აუცილებლად დაასრულე ფრაზით: "დღეს ვისწავლეთ ეს და გუშინდელ შენს თავზე ცოტათი წინ ხარ".',
        });
      }
    } catch (err) {
      console.error('Error parsing client WebSocket message:', err);
    }
  });

  clientWs.on('close', () => {
    closed = true;
    try {
      liveSession?.close();
    } catch {
      // ignore close error
    }
  });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Ginimaster server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
