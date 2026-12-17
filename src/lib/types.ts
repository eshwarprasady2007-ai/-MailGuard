export type SpamVerdict = 'legitimate' | 'suspicious' | 'spam' | 'phishing';

export type ThreatCategory =
  | 'legitimate'
  | 'promotional_spam'
  | 'phishing'
  | 'bec_impersonation'
  | 'advance_fee_fraud'
  | 'malware_lure';

export interface EmailInput {
  id?: string;
  title?: string;
  subject: string;
  sender: string;
  replyTo?: string;
  headers?: string;
  body: string;
  trueLabel?: 'spam' | 'ham';
}

export interface TokenWeight {
  token: string;
  count: number;
  logOdds: number;
  impact: number;
  category: 'spam_indicator' | 'ham_indicator' | 'neutral';
}

export interface UrlFinding {
  url: string;
  displayText?: string;
  domain: string;
  riskLevel: 'safe' | 'caution' | 'high';
  reasons: string[];
}

export interface HeaderFinding {
  spf: 'pass' | 'fail' | 'softfail' | 'none' | 'unknown';
  dkim: 'pass' | 'fail' | 'none' | 'unknown';
  dmarc: 'pass' | 'fail' | 'none' | 'unknown';
  replyToMismatch: boolean;
  lookalikeDomain: string | null;
  senderDomain: string;
  returnPathDomain: string | null;
  anomalies: string[];
}

export interface HeuristicSignal {
  id: string;
  label: string;
  severity: 'low' | 'medium' | 'high';
  scoreDelta: number;
  detail: string;
}

export interface AiThreatAnalysis {
  category: ThreatCategory;
  confidence: number;
  verdict: SpamVerdict;
  summary: string;
  tactics: string[];
  suspiciousQuotes: string[];
  recommendation: string;
  model: string;
}

export interface SpamAnalysisResult {
  id: string;
  timestamp: string;
  input: EmailInput;
  mlProbability: number;
  heuristicScore: number;
  combinedScore: number;
  verdict: SpamVerdict;
  thresholdUsed: number;
  topTokens: TokenWeight[];
  urlFindings: UrlFinding[];
  headerFindings: HeaderFinding;
  heuristics: HeuristicSignal[];
  aiAnalysis?: AiThreatAnalysis;
  aiError?: string;
  userFeedback?: 'spam' | 'ham';
}

export interface ClassifierConfig {
  threshold: number;
  customBlockDomains: string[];
  customAllowDomains: string[];
  customSpamKeywords: string[];
  customHamKeywords: string[];
  learnedSpamCounts: Record<string, number>;
  learnedHamCounts: Record<string, number>;
  totalLearnedSpamDocs: number;
  totalLearnedHamDocs: number;
}

export interface BatchEmailResult {
  id: string;
  subject: string;
  sender: string;
  trueLabel?: 'spam' | 'ham';
  predictedLabel: 'spam' | 'ham';
  verdict: SpamVerdict;
  combinedScore: number;
  mlProbability: number;
  heuristicScore: number;
  topReason: string;
  input: EmailInput;
}

export interface BatchMetrics {
  total: number;
  labeledCount: number;
  tp: number;
  fp: number;
  tn: number;
  fn: number;
  accuracy: number;
  precision: number;
  recall: number;
  f1Score: number;
  spamDetected: number;
  hamDetected: number;
}
