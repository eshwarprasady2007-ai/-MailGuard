import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  analyzeEmailLocal,
  DEFAULT_CLASSIFIER_CONFIG,
  evaluateBatch,
} from './src/lib/spamEngine.ts';
import type { AiThreatAnalysis, ClassifierConfig, EmailInput } from './src/lib/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

const AI_THREAT_SCHEMA = {
  type: 'object',
  properties: {
    category: {
      type: 'string',
      enum: [
        'legitimate',
        'promotional_spam',
        'phishing',
        'bec_impersonation',
        'advance_fee_fraud',
        'malware_lure',
      ],
      description: 'Primary classification category of the email.',
    },
    verdict: {
      type: 'string',
      enum: ['legitimate', 'suspicious', 'spam', 'phishing'],
      description: 'Recommended security disposition.',
    },
    confidence: {
      type: 'number',
      description: 'Confidence score between 0 and 1.',
    },
    summary: {
      type: 'string',
      description: 'Concise 2-sentence security assessment explaining the intent and risk.',
    },
    tactics: {
      type: 'array',
      items: { type: 'string' },
      description: 'Specific social-engineering, spoofing, or spam tactics observed (empty if legitimate).',
    },
    suspiciousQuotes: {
      type: 'array',
      items: { type: 'string' },
      description: 'Short verbatim excerpts from the email that reveal malicious or spam intent.',
    },
    recommendation: {
      type: 'string',
      description: 'Actionable next step for the recipient or security analyst.',
    },
  },
  required: [
    'category',
    'verdict',
    'confidence',
    'summary',
    'tactics',
    'suspiciousQuotes',
    'recommendation',
  ],
};

async function runGeminiThreatScan(
  email: EmailInput,
  localScore: number,
  anomalies: string[]
): Promise<AiThreatAnalysis> {
  if (!ai) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Add it in Settings > Secrets to enable semantic AI inspection.'
    );
  }

  const promptPayload = [
    `Subject: ${email.subject || '(empty)'}`,
    `From: ${email.sender || '(empty)'}`,
    email.replyTo ? `Reply-To: ${email.replyTo}` : '',
    email.headers ? `Headers:\n${email.headers}` : '',
    `Deterministic Local Score: ${(localScore * 100).toFixed(1)}%`,
    anomalies.length > 0 ? `Header/URL Anomalies: ${anomalies.join(' | ')}` : '',
    `\nBody:\n${email.body}`,
  ]
    .filter(Boolean)
    .join('\n');

  const interaction = await ai.interactions.create({
    model: 'gemini-4-hydrogen',
    system_instruction:
      'You are a senior email security and anti-abuse analyst. Evaluate the provided email headers, sender, links, and body for spam, phishing, business email compromise (BEC), advance-fee fraud, or malware lures. Be precise, objective, and avoid false positives on normal business, transactional, or academic emails.',
    input: promptPayload,
    generation_config: {
      thinking_level: 'low',
    },
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: AI_THREAT_SCHEMA,
    },
    store: false,
  });

  const rawText = interaction.output_text?.trim();
  if (!rawText) {
    throw new Error('Empty response returned from semantic analysis model.');
  }

  const parsed = JSON.parse(rawText) as Omit<AiThreatAnalysis, 'model'>;
  return {
    ...parsed,
    confidence: Math.max(0, Math.min(1, Number(parsed.confidence) || 0.5)),
    model: 'Gemini 4 Hydrogen',
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.post('/api/analyze-email', async (req, res) => {
    try {
      const { email, config, includeAi = true } = req.body as {
        email?: EmailInput;
        config?: ClassifierConfig;
        includeAi?: boolean;
      };

      if (!email || (!email.body && !email.subject)) {
        res.status(400).json({ error: 'Provide an email subject or body to analyze.' });
        return;
      }

      const activeConfig: ClassifierConfig = config || DEFAULT_CLASSIFIER_CONFIG;
      const localResult = analyzeEmailLocal(email, activeConfig);

      if (!includeAi) {
        res.json(localResult);
        return;
      }

      try {
        const aiAnalysis = await runGeminiThreatScan(
          email,
          localResult.combinedScore,
          localResult.headerFindings.anomalies
        );

        // Blend AI confidence slightly into final combined score when AI flags phishing/BEC
        // while keeping deterministic ML + heuristic telemetry transparent.
        const aiRiskProb =
          aiAnalysis.verdict === 'legitimate'
            ? 1 - aiAnalysis.confidence
            : aiAnalysis.verdict === 'suspicious'
            ? Math.max(0.45, aiAnalysis.confidence * 0.7)
            : aiAnalysis.confidence;

        const blendedCombined = Number(
          Math.max(
            0.01,
            Math.min(0.99, localResult.combinedScore * 0.65 + aiRiskProb * 0.35)
          ).toFixed(4)
        );

        const finalVerdict =
          aiAnalysis.verdict === 'phishing' && blendedCombined >= 0.5
            ? 'phishing'
            : localResult.verdict === 'phishing'
            ? 'phishing'
            : blendedCombined >= activeConfig.threshold
            ? 'spam'
            : blendedCombined >= Math.max(0.35, activeConfig.threshold - 0.18)
            ? 'suspicious'
            : 'legitimate';

        res.json({
          ...localResult,
          combinedScore: blendedCombined,
          verdict: finalVerdict,
          aiAnalysis,
        });
      } catch (aiErr: unknown) {
        const message =
          aiErr instanceof Error
            ? aiErr.message
            : 'Semantic AI inspection failed due to an upstream error.';
        res.json({
          ...localResult,
          aiError: message,
        });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unexpected server error.';
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/analyze-batch', (req, res) => {
    try {
      const { emails, config } = req.body as {
        emails?: EmailInput[];
        config?: ClassifierConfig;
      };
      if (!Array.isArray(emails) || emails.length === 0) {
        res.status(400).json({ error: 'Provide a non-empty array of emails.' });
        return;
      }
      const result = evaluateBatch(emails, config || DEFAULT_CLASSIFIER_CONFIG);
      res.json(result);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Batch evaluation error.';
      res.status(500).json({ error: msg });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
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

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`MailGuard server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
