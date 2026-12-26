import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI, LiveServerMessage, Modality, ThinkingLevel, Type } from '@google/genai';
import { assessRouteIntelligence, DEFAULT_WEIGHTS } from './src/lib/scoring.ts';
import { dbRouter } from './src/routes/dbRoutes.ts';
import { isSupabaseServerReady } from './src/lib/supabase-admin.ts';
import firebaseConfig from './firebase-applet-config.json' with { type: 'json' };

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'YOUR_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
  });
}

function sendAiError(res: express.Response, err: unknown) {
  const message = err instanceof Error ? err.message : String(err);
  const status =
    message.includes('RESOURCE_EXHAUSTED') || message.includes('429')
      ? 429
      : message.includes('PERMISSION_DENIED') || message.includes('403')
      ? 403
      : message.includes('API_KEY')
      ? 400
      : 500;
  res.status(status).json({
    error: message,
    requiresPaidKey:
      status === 429 ||
      status === 403 ||
      message.toLowerCase().includes('quota') ||
      message.toLowerCase().includes('billing'),
  });
}

const NIGHTPULSE_SYSTEM_INSTRUCTION = `You are NightPulse AI — a transparent, privacy-first personal journey intelligence companion.
CRITICAL SAFETY RULES:
1. NEVER claim any route is 100% safe or guarantee personal safety.
2. NEVER fabricate real-time police, hospital, streetlight, or emergency availability.
3. Explicitly distinguish observed/mapped data from estimates, and highlight missing information or low confidence.
4. Keep guidance practical, calm, and structured. Support English, Hindi, or Kannada when requested.`;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  // Health & Capability Status
  app.get('/api/v1/health', (_req, res) => {
    const hasGemini = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'YOUR_GEMINI_API_KEY');
    const hasMaps = Boolean(process.env.VITE_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY);
    const hasSupabase = Boolean(
      (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL) &&
      (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY)
    );
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      capabilities: {
        geminiConfigured: hasGemini,
        mapsConfigured: hasMaps,
        firebaseAuthConfigured: Boolean(firebaseConfig.projectId),
        supabaseConfigured: hasSupabase,
        supabaseServerReady: isSupabaseServerReady(),
      },
    });
  });

  // Public Google Maps browser key endpoint (never exposes Gemini or service role keys)
  app.get('/api/v1/config/maps', (_req, res) => {
    const mapsKey = process.env.VITE_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY || '';
    res.json({
      apiKey: mapsKey,
      configured: Boolean(mapsKey),
    });
  });

  // Public browser-safe integration configuration (Maps key & OAuth Client ID only; Supabase runs server-side)
  app.get('/api/v1/config/integrations', (_req, res) => {
    const mapsApiKey = process.env.VITE_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY || '';
    const googleOAuthClientId =
      process.env.VITE_GOOGLE_OAUTH_CLIENT_ID ||
      process.env.GOOGLE_OAUTH_CLIENT_ID ||
      firebaseConfig.oAuthClientId ||
      '';
    res.json({
      mapsApiKey,
      googleOAuthClientId,
      firebaseAuthConfigured: Boolean(firebaseConfig.projectId),
      supabaseServerReady: isSupabaseServerReady(),
    });
  });

  // Firebase-authenticated Supabase PostgreSQL persistence endpoints
  app.use('/api/v1/db', dbRouter);

  // Route Intelligence Scoring API
  app.post('/api/v1/routes/assess', (req, res) => {
    try {
      const { routes = [], departureWindow = 'evening', weights = DEFAULT_WEIGHTS, streetlights = [], reports = [], facilities = [], isFallbackDemo = false } = req.body || {};
      if (!Array.isArray(routes)) {
        return res.status(400).json({ error: 'routes array is required' });
      }
      const assessed = routes.map((r: any, idx: number) =>
        assessRouteIntelligence({
          id: String(r.id || `route-${idx}`),
          label: String(r.label || `Route ${String.fromCharCode(65 + idx)}`),
          summary: String(r.summary || 'Computed corridor'),
          distanceMeters: Number(r.distanceMeters || 3200),
          durationMillis: Number(r.durationMillis || 780000),
          path: Array.isArray(r.path) && r.path.length > 0 ? r.path : [{ lat: 12.9716, lng: 77.5946 }],
          departureWindow,
          weights,
          streetlights,
          reports,
          facilities,
          isFallbackDemo,
        })
      );
      return res.json({ assessedAt: new Date().toISOString(), routes: assessed });
    } catch (err) {
      return res.status(500).json({ error: err instanceof Error ? err.message : 'Scoring failed' });
    }
  });

  // Community Report Corroboration Engine (spatial proximity + time window)
  app.post('/api/v1/reports/corroborate', (req, res) => {
    try {
      const { target, existingReports = [], radiusMeters = 350 } = req.body || {};
      if (!target || typeof target.lat !== 'number' || typeof target.lng !== 'number') {
        return res.status(400).json({ error: 'Valid target lat/lng required' });
      }
      const R = 6371000;
      const nearby = existingReports.filter((r: any) => {
        if (r.id === target.id) return false;
        const dLat = ((r.lat - target.lat) * Math.PI) / 180;
        const dLng = ((r.lng - target.lng) * Math.PI) / 180;
        const a =
          Math.sin(dLat / 2) ** 2 +
          Math.cos((target.lat * Math.PI) / 180) *
            Math.cos((r.lat * Math.PI) / 180) *
            Math.sin(dLng / 2) ** 2;
        const dist = 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return dist <= radiusMeters && r.category === target.category;
      });
      const count = 1 + nearby.length;
      const status = count >= 3 ? 'community_corroborated' : 'submitted';
      return res.json({
        corroborationCount: count,
        recommendedStatus: status,
        matchedIds: nearby.map((r: any) => r.id),
        note: count >= 3 ? 'Meets 3-report spatial proximity threshold (community corroborated, pending official verification).' : 'Fewer than 3 independent reports in proximity.',
      });
    } catch (err) {
      return res.status(500).json({ error: err instanceof Error ? err.message : 'Corroboration error' });
    }
  });

  // Multi-turn Gemini AI Safety Assistant (supports gemini-4-hydrogen, gemini-3.1-flash-lite, gemini-4-neon, gemini-4-carbon with ThinkingLevel.HIGH)
  app.post('/api/v1/ai/chat', async (req, res) => {
    try {
      const ai = getAiClient();
      const {
        messages = [],
        model = 'gemini-4-hydrogen',
        language = 'en',
        context = '',
      } = req.body || {};

      const allowedModels = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite', 'gemini-4-neon', 'gemini-4-carbon'];
      const selectedModel = allowedModels.includes(model) ? model : 'gemini-4-hydrogen';

      const langLabel = language === 'hi' ? 'Hindi' : language === 'kn' ? 'Kannada' : 'English';
      const systemInstruction = `${NIGHTPULSE_SYSTEM_INSTRUCTION}\nRespond in ${langLabel}.\nActive workspace context:\n${String(context).slice(0, 3500)}`;

      const contents = (Array.isArray(messages) ? messages : [])
        .filter((m: any) => m && typeof m.text === 'string' && m.text.trim())
        .map((m: any) => ({
          role: m.role === 'model' ? 'model' : 'user',
          parts: [{ text: m.text }],
        }));

      if (contents.length === 0) {
        return res.status(400).json({ error: 'At least one message is required.' });
      }

      const config: Record<string, unknown> = { systemInstruction };
      if (selectedModel === 'gemini-4-carbon') {
        // Per prompt & gemini-api skill: ThinkingLevel.HIGH and NO maxOutputTokens
        config.thinkingConfig = { thinkingLevel: ThinkingLevel.HIGH };
      } else if (selectedModel === 'gemini-3.1-flash-lite') {
        config.thinkingConfig = { thinkingLevel: ThinkingLevel.MINIMAL };
      }

      const response = await ai.models.generateContent({
        model: selectedModel,
        contents,
        config,
      });

      return res.json({
        model: selectedModel,
        text: response.text ?? '',
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      return sendAiError(res, err);
    }
  });

  // Google Search Grounding (gemini-4-hydrogen with googleSearch)
  app.post('/api/v1/ai/ground-search', async (req, res) => {
    try {
      const ai = getAiClient();
      const { query } = req.body || {};
      if (!query || typeof query !== 'string') {
        return res.status(400).json({ error: 'Search query is required.' });
      }
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Provide concise, factual, up-to-date local transit, road disruption, weather, or civic safety advisory information for: ${query}. Clearly cite sources and avoid inventing unverified facts.`,
        config: {
          tools: [{ googleSearch: {} }],
        },
      });
      const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
      const sources = chunks
        .map((c: any) => c.web)
        .filter((w: any) => w?.uri)
        .map((w: any) => ({ uri: w.uri, title: w.title || w.uri }));
      return res.json({
        model: 'gemini-4-hydrogen',
        text: response.text ?? '',
        sources,
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      return sendAiError(res, err);
    }
  });

  // Google Maps Grounding (gemini-4-hydrogen with googleMaps)
  app.post('/api/v1/ai/ground-maps', async (req, res) => {
    try {
      const ai = getAiClient();
      const { query, lat = 12.9716, lng = 77.5946 } = req.body || {};
      if (!query || typeof query !== 'string') {
        return res.status(400).json({ error: 'Query is required.' });
      }
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `${query}. Highlight open public facilities, 24x7 pharmacies, hospitals, or transit stations with realistic caution that opening hours should be confirmed directly.`,
        config: {
          tools: [{ googleMaps: {} }],
          toolConfig: {
            retrievalConfig: {
              latLng: {
                latitude: Number(lat),
                longitude: Number(lng),
              },
            },
          },
        },
      });
      const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
      const places = chunks
        .map((c: any) => c.maps)
        .filter((m: any) => m?.uri)
        .map((m: any) => ({
          uri: m.uri,
          title: m.title || 'Google Maps Place',
          snippets: m.placeAnswerSources?.reviewSnippets ?? [],
        }));
      return res.json({
        model: 'gemini-4-hydrogen',
        text: response.text ?? '',
        places,
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      return sendAiError(res, err);
    }
  });

  // Fast Structured Report Classification (gemini-3.1-flash-lite)
  app.post('/api/v1/ai/classify-report', async (req, res) => {
    try {
      const ai = getAiClient();
      const { title, description, locationLabel } = req.body || {};
      const response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite',
        contents: `Classify this civic infrastructure/safety report for NightPulse moderation:\nTitle: ${title}\nLocation: ${locationLabel}\nDescription: ${description}`,
        config: {
          systemInstruction: 'Return concise objective classification metadata for civic moderation.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              suggestedCategory: { type: Type.STRING },
              severity: { type: Type.STRING },
              moderationPriority: { type: Type.STRING },
              aiSummary: { type: Type.STRING },
              recommendedDepartment: { type: Type.STRING },
            },
          },
        },
      });
      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json({ model: 'gemini-3.1-flash-lite', ...parsed });
    } catch (err) {
      return sendAiError(res, err);
    }
  });

  // Route Explainability (supports gemini-4-hydrogen or gemini-4-carbon with ThinkingLevel.HIGH)
  app.post('/api/v1/ai/explain-route', async (req, res) => {
    try {
      const ai = getAiClient();
      const { route, deepThinking = false } = req.body || {};
      const model = deepThinking ? 'gemini-4-carbon' : 'gemini-4-hydrogen';
      const config: Record<string, unknown> = {
        systemInstruction: NIGHTPULSE_SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            narrative: { type: Type.STRING },
            keyStrengths: { type: Type.ARRAY, items: { type: Type.STRING } },
            keyRisks: { type: Type.ARRAY, items: { type: Type.STRING } },
            dataLimitations: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
        },
      };
      if (deepThinking) {
        config.thinkingConfig = { thinkingLevel: ThinkingLevel.HIGH };
      }
      const response = await ai.models.generateContent({
        model,
        contents: `Explain this NightPulse route assessment transparently without claiming guaranteed safety:\n${JSON.stringify(route)}`,
        config,
      });
      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json({ model, ...parsed });
    } catch (err) {
      return sendAiError(res, err);
    }
  });

  // Image Understanding (gemini-4-neon as requested, with structured OCR / Infrastructure output)
  app.post('/api/v1/ai/analyze-image', async (req, res) => {
    try {
      const ai = getAiClient();
      const { imageBase64, mimeType = 'image/jpeg', mode = 'vehicle_plate' } = req.body || {};
      if (!imageBase64) {
        return res.status(400).json({ error: 'imageBase64 is required.' });
      }
      const prompt =
        mode === 'vehicle_plate'
          ? 'Extract any visible vehicle registration plate text, vehicle category/color, and visual condition. Note explicitly if text is blurry or unreadable. Never claim ownership verification.'
          : 'Analyze this urban street or civic infrastructure photo for lighting status, footpath obstruction, visibility, and maintenance severity.';
      const response = await ai.models.generateContent({
        model: 'gemini-4-neon',
        contents: {
          parts: [
            { inlineData: { data: imageBase64, mimeType } },
            { text: prompt },
          ],
        },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              extractedPlateOrLabel: { type: Type.STRING },
              detectedCategory: { type: Type.STRING },
              confidenceNote: { type: Type.STRING },
              observations: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
          },
        },
      });
      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json({ model: 'gemini-4-neon', ...parsed });
    } catch (err) {
      return sendAiError(res, err);
    }
  });

  // Text-to-Speech (gemini-3.8-flash-tts returning WAV)
  app.post('/api/v1/ai/tts', async (req, res) => {
    try {
      const ai = getAiClient();
      const { text, voiceName = 'Kore' } = req.body || {};
      if (!text || typeof text !== 'string') {
        return res.status(400).json({ error: 'text is required for TTS.' });
      }
      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: text.slice(0, 1200),
                speechMetadata: {
                  style: 'Calm, clear, reassuring safety navigation briefing voice',
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      });
      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        return res.status(502).json({ error: 'No audio payload returned by TTS model.' });
      }
      return res.json({
        model: 'gemini-3.8-flash-tts',
        mimeType: 'audio/wav',
        audioBase64: base64Audio,
      });
    } catch (err) {
      return sendAiError(res, err);
    }
  });

  // Create & Edit Images (gemini-nano-banana-2.1 and gemini-3-pro-image-preview with 1K/2K/4K)
  app.post('/api/v1/ai/image', async (req, res) => {
    try {
      const ai = getAiClient();
      const {
        prompt,
        model = 'gemini-nano-banana-2.1',
        imageSize = '1K',
        aspectRatio = '16:9',
        sourceImageBase64,
        sourceMimeType = 'image/png',
      } = req.body || {};

      if (!prompt || typeof prompt !== 'string') {
        return res.status(400).json({ error: 'Prompt is required.' });
      }

      const selectedModel = model === 'gemini-3-pro-image-preview' ? 'gemini-3-pro-image-preview' : 'gemini-nano-banana-2.1';
      const parts: any[] = [];
      if (sourceImageBase64) {
        parts.push({
          inlineData: {
            data: sourceImageBase64,
            mimeType: sourceMimeType,
          },
        });
      }
      parts.push({ text: prompt });

      const response = await ai.models.generateContent({
        model: selectedModel,
        contents: { parts },
        config: {
          imageConfig: {
            aspectRatio,
            imageSize: ['1K', '2K', '4K'].includes(imageSize) ? imageSize : '1K',
          },
        },
      });

      let imageDataUrl = '';
      let caption = '';
      for (const part of response.candidates?.[0]?.content?.parts ?? []) {
        if (part.inlineData?.data) {
          const mime = part.inlineData.mimeType ?? 'image/png';
          imageDataUrl = `data:${mime};base64,${part.inlineData.data}`;
        } else if (part.text) {
          caption += part.text;
        }
      }

      if (!imageDataUrl) {
        return res.status(502).json({ error: 'No image generated by model.' });
      }
      return res.json({ model: selectedModel, imageSize, aspectRatio, imageDataUrl, caption });
    } catch (err) {
      return sendAiError(res, err);
    }
  });

  // Text-to-Video via Gemini Interactions API (gemini-omni-1.2-flash)
  app.post('/api/v1/ai/video', async (req, res) => {
    try {
      const ai = getAiClient();
      const { prompt, aspectRatio = '16:9' } = req.body || {};
      if (!prompt || typeof prompt !== 'string') {
        return res.status(400).json({ error: 'Video prompt is required.' });
      }
      const validRatio = aspectRatio === '9:16' ? '9:16' : '16:9';
      const interaction = await ai.interactions.create(
        {
          model: 'gemini-omni-1.2-flash',
          input: prompt,
          background: false,
          store: false,
          stream: false,
          response_format: {
            type: 'video',
            aspect_ratio: validRatio,
            duration: '6s',
            resolution: '720p',
          },
        },
        { timeout: 300000 }
      );
      const videoPart = interaction.output_video;
      if (!videoPart?.data) {
        return res.status(502).json({ error: 'No video output returned by gemini-omni-1.2-flash.' });
      }
      const mime = videoPart.mime_type || 'video/mp4';
      return res.json({
        model: 'gemini-omni-1.2-flash',
        aspectRatio: validRatio,
        videoDataUrl: `data:${mime};base64,${videoPart.data}`,
      });
    } catch (err) {
      return sendAiError(res, err);
    }
  });

  // Vite dev middleware or static production build
  if (process.env.NODE_ENV !== 'production') {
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

  const server = http.createServer(app);

  // WebSocket bridge for Gemini 3.8 Live API real-time voice conversations
  const wss = new WebSocketServer({ server, path: '/ws/live' });
  wss.on('connection', async (clientWs: WebSocket) => {
    let session: any = null;
    try {
      const ai = getAiClient();
      session = await ai.live.connect({
        model: 'gemini-3.8-live',
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
          },
          systemInstruction:
            'You are NightPulse Live Voice Guardian. Speak calmly and concisely. Help the traveller review route lighting, milestone check-ins, and safety options without ever guaranteeing safety or fabricating live emergency response.',
        },
        callbacks: {
          onmessage: (message: LiveServerMessage) => {
            if (clientWs.readyState !== WebSocket.OPEN) return;
            const content = message.serverContent;
            if (content?.inputTranscription?.text) {
              clientWs.send(JSON.stringify({ inputTranscript: content.inputTranscription.text }));
            }
            if (content?.outputTranscription?.text) {
              clientWs.send(JSON.stringify({ outputTranscript: content.outputTranscription.text }));
            }
            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                clientWs.send(JSON.stringify({ audio: part.inlineData.data }));
              }
            }
            if (content?.interrupted) {
              clientWs.send(JSON.stringify({ interrupted: true }));
            }
          },
          onerror: (err: any) => {
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(JSON.stringify({ error: err?.message || 'Live session error' }));
            }
          },
        },
      });
      clientWs.send(JSON.stringify({ ready: true }));
    } catch (err) {
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify({ error: err instanceof Error ? err.message : 'Unable to connect to Gemini Live.' }));
      }
      clientWs.close();
      return;
    }

    clientWs.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString());
        if (msg.audio && session) {
          session.sendRealtimeInput({
            audio: { data: msg.audio, mimeType: 'audio/pcm;rate=16000' },
          });
        } else if (msg.text && session) {
          session.sendRealtimeInput({ text: msg.text });
        }
      } catch {
        // Ignore malformed client frames
      }
    });

    clientWs.on('close', () => {
      try {
        session?.close?.();
      } catch {
        // Ignore close error
      }
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`NightPulse server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
