import {
  BatchEmailResult,
  BatchMetrics,
  ClassifierConfig,
  EmailInput,
  HeaderFinding,
  HeuristicSignal,
  SpamAnalysisResult,
  SpamVerdict,
  TokenWeight,
  UrlFinding,
} from './types';

export const DEFAULT_CLASSIFIER_CONFIG: ClassifierConfig = {
  threshold: 0.55,
  customBlockDomains: [],
  customAllowDomains: [],
  customSpamKeywords: [],
  customHamKeywords: [],
  learnedSpamCounts: {},
  learnedHamCounts: {},
  totalLearnedSpamDocs: 0,
  totalLearnedHamDocs: 0,
};

// Calibrated log-likelihood ratios: log(P(token | spam) / P(token | ham))
// Positive weights increase spam probability; negative weights indicate legitimate mail.
export const BASE_TOKEN_LOG_ODDS: Record<string, number> = {
  // Credential phishing & urgency
  verify: 1.65,
  suspended: 2.35,
  suspension: 2.25,
  unauthorized: 1.85,
  unusual: 1.35,
  locked: 1.9,
  deactivate: 2.2,
  deactivation: 2.3,
  expire: 1.75,
  expires: 1.7,
  immediately: 1.55,
  urgent: 1.8,
  urgently: 1.95,
  action: 0.85,
  required: 1.15,
  confirm: 1.1,
  reconfirm: 2.15,
  validate: 1.7,
  credential: 2.0,
  credentials: 2.1,
  password: 1.25,
  passcode: 1.65,
  login: 1.1,
  signin: 1.3,
  billing: 1.2,
  invoice: 0.75,
  overdue: 1.75,
  refund: 1.65,
  claim: 1.85,
  payout: 2.1,
  wire: 1.75,
  transfer: 1.1,
  giftcard: 2.6,
  bitcoin: 2.3,
  crypto: 2.05,
  wallet: 1.75,
  seed: 1.35,
  airdrop: 2.45,
  kyc: 1.9,

  // Promotional & commercial spam
  winner: 2.65,
  won: 1.95,
  congratulations: 2.2,
  lottery: 2.9,
  prize: 2.55,
  jackpot: 2.85,
  cash: 1.75,
  bonus: 1.6,
  free: 1.15,
  discount: 1.4,
  limited: 1.1,
  offer: 1.15,
  exclusive: 1.1,
  click: 1.55,
  unsubscribe: 0.55,
  guarantee: 1.6,
  guaranteed: 1.85,
  riskfree: 2.3,
  miracle: 2.55,
  weight: 1.3,
  pills: 2.75,
  pharmacy: 2.8,
  viagra: 3.1,
  cialis: 3.1,
  casino: 2.75,
  betting: 2.4,
  forex: 2.25,
  million: 1.95,
  billion: 2.0,
  dollars: 1.35,
  profit: 1.6,
  profits: 1.8,
  earn: 1.45,
  income: 1.35,
  passive: 1.75,
  investment: 1.25,
  beneficiary: 2.75,
  inheritance: 2.85,
  diplomat: 2.6,
  consignment: 2.55,
  parcel: 1.4,
  customs: 1.6,
  clearance: 1.55,
  redelivery: 2.15,
  tracking: 0.65,

  // BEC / executive impersonation
  confidential: 1.2,
  discreet: 1.85,
  favor: 1.55,
  cellphone: 1.45,
  whatsapp: 1.65,
  telegram: 1.7,
  payroll: 1.35,
  routing: 1.4,
  bank: 1.1,
  swift: 1.35,
  remittance: 1.7,
  kindly: 1.95,
  dear: 1.1,
  madam: 2.1,
  sir: 1.65,

  // Legitimate / ham indicators
  meeting: -1.65,
  agenda: -1.85,
  sprint: -1.9,
  standup: -2.0,
  roadmap: -1.7,
  quarterly: -1.45,
  pull: -1.1,
  commit: -1.45,
  repository: -1.75,
  deployment: -1.5,
  release: -0.9,
  staging: -1.6,
  production: -1.1,
  ticket: -1.0,
  jira: -1.95,
  github: -1.55,
  figma: -1.75,
  slides: -1.4,
  deck: -1.1,
  notes: -1.45,
  minutes: -1.3,
  calendar: -1.4,
  reschedule: -1.55,
  tuesday: -1.25,
  wednesday: -1.25,
  thursday: -1.25,
  friday: -1.15,
  monday: -1.15,
  morning: -1.1,
  afternoon: -1.25,
  lunch: -1.4,
  coffee: -1.35,
  colleagues: -1.35,
  team: -1.1,
  project: -1.2,
  milestone: -1.45,
  deliverable: -1.5,
  feedback: -1.3,
  review: -1.05,
  reviewed: -1.35,
  attached: -0.7,
  spreadsheet: -1.4,
  document: -0.95,
  draft: -1.45,
  proposal: -1.15,
  contract: -0.85,
  onboarding: -1.55,
  receipt: -0.95,
  order: -0.55,
  subtotal: -1.6,
  tax: -0.75,
  itinerary: -1.7,
  boarding: -1.6,
  flight: -1.35,
  reservation: -1.5,
  hotel: -1.1,
  checkin: -1.35,
  thanks: -1.25,
  regards: -0.95,
  sincerely: -0.6,
  cheers: -1.45,
  best: -0.85,
  talk: -1.1,
  soon: -0.95,
  let: -0.7,
  know: -0.8,
  questions: -1.15,
  clarify: -1.25,
  update: -0.65,
  updated: -0.9,
  summary: -1.25,
  dashboard: -1.3,
  metrics: -1.4,
  analytics: -1.2,
  benchmark: -1.4,
  research: -1.35,
  seminar: -1.45,
  workshop: -1.4,
  university: -1.45,
  professor: -1.5,
  syllabus: -1.85,
  assignment: -1.45,
  deadline: -0.9,
  transcript: -1.3,
  library: -1.35,
};

const KNOWN_PROTECTED_BRANDS = [
  'paypal.com',
  'microsoft.com',
  'apple.com',
  'google.com',
  'amazon.com',
  'netflix.com',
  'chase.com',
  'bankofamerica.com',
  'wellsfargo.com',
  'dhl.com',
  'fedex.com',
  'usps.com',
  'stripe.com',
  'github.com',
  'dropbox.com',
  'linkedin.com',
  'okta.com',
];

const URL_SHORTENERS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'goo.gl',
  'ow.ly',
  'is.gd',
  'buff.ly',
  'rb.gy',
  'cutt.ly',
  'shorturl.at',
]);

const RISKY_TLDS = new Set([
  'xyz',
  'top',
  'click',
  'link',
  'club',
  'work',
  'zip',
  'mov',
  'tk',
  'ml',
  'ga',
  'cf',
  'gq',
  'buzz',
  'icu',
  'info',
  'support',
  'security',
]);

export function tokenizeText(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/[^a-z0-9\s'-]/g, ' ')
    .split(/\s+/)
    .map((t) => t.replace(/^['-]+|['-]+$/g, ''))
    .filter((t) => t.length >= 2 && t.length <= 32);
}

export function extractEmailAddress(raw: string): string {
  const angleMatch = raw.match(/<([^>]+)>/);
  if (angleMatch) return angleMatch[1].trim().toLowerCase();
  const simpleMatch = raw.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  return simpleMatch ? simpleMatch[0].toLowerCase() : raw.trim().toLowerCase();
}

export function extractDomain(emailOrHost: string): string {
  const clean = extractEmailAddress(emailOrHost);
  const atIndex = clean.lastIndexOf('@');
  if (atIndex !== -1) {
    return clean.slice(atIndex + 1).replace(/[^a-z0-9.-]/g, '');
  }
  return clean.replace(/^www\./, '');
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

function detectLookalikeDomain(domain: string): string | null {
  if (!domain) return null;
  // Normalize common homoglyph substitutions
  const normalized = domain
    .replace(/rn/g, 'm')
    .replace(/vv/g, 'w')
    .replace(/0/g, 'o')
    .replace(/1/g, 'l')
    .replace(/3/g, 'e')
    .replace(/5/g, 's');

  const rootParts = domain.split('.');
  const baseDomain = rootParts.length >= 2 ? rootParts.slice(-2).join('.') : domain;
  const normBaseParts = normalized.split('.');
  const normBase = normBaseParts.length >= 2 ? normBaseParts.slice(-2).join('.') : normalized;

  for (const brand of KNOWN_PROTECTED_BRANDS) {
    if (baseDomain === brand) return null;
    if (normBase === brand) return brand;
    const brandName = brand.split('.')[0];
    const domainName = baseDomain.split('.')[0];
    const dist = levenshtein(domainName, brandName);
    if (dist > 0 && dist <= 2 && brandName.length >= 5) {
      return brand;
    }
    if (domain.includes(brandName) && !domain.endsWith(`.${brand}`) && baseDomain !== brand) {
      return brand;
    }
  }
  return null;
}

export function analyzeHeaders(input: EmailInput): HeaderFinding {
  const rawHeaders = input.headers || '';
  const senderDomain = extractDomain(input.sender);
  const replyToAddress = input.replyTo ? extractEmailAddress(input.replyTo) : '';
  const senderAddress = extractEmailAddress(input.sender);
  const replyToDomain = replyToAddress ? extractDomain(replyToAddress) : '';

  const spfMatch = rawHeaders.match(/spf=(pass|fail|softfail|none|neutral)/i);
  const dkimMatch = rawHeaders.match(/dkim=(pass|fail|none|neutral)/i);
  const dmarcMatch = rawHeaders.match(/dmarc=(pass|fail|none)/i);
  const returnPathMatch = rawHeaders.match(/return-path:\s*<?([^\s>;\n]+)>?/i);

  const spf = (spfMatch?.[1]?.toLowerCase() as HeaderFinding['spf']) || 'unknown';
  const dkim = (dkimMatch?.[1]?.toLowerCase() as HeaderFinding['dkim']) || 'unknown';
  const dmarc = (dmarcMatch?.[1]?.toLowerCase() as HeaderFinding['dmarc']) || 'unknown';
  const returnPathDomain = returnPathMatch ? extractDomain(returnPathMatch[1]) : null;

  const replyToMismatch =
    Boolean(replyToDomain) && Boolean(senderDomain) && replyToDomain !== senderDomain;

  const lookalikeDomain = detectLookalikeDomain(senderDomain);
  const anomalies: string[] = [];

  if (spf === 'fail' || spf === 'softfail') {
    anomalies.push(`SPF authentication ${spf} for ${senderDomain || 'sender domain'}.`);
  }
  if (dkim === 'fail') {
    anomalies.push('DKIM cryptographic signature verification failed.');
  }
  if (dmarc === 'fail') {
    anomalies.push('DMARC alignment policy failed.');
  }
  if (replyToMismatch) {
    anomalies.push(
      `Reply-To domain (${replyToDomain}) differs from From domain (${senderDomain}).`
    );
  }
  if (returnPathDomain && senderDomain && returnPathDomain !== senderDomain) {
    anomalies.push(
      `Return-Path domain (${returnPathDomain}) does not match From domain (${senderDomain}).`
    );
  }
  if (lookalikeDomain) {
    anomalies.push(
      `Sender domain "${senderDomain}" visually mimics protected brand "${lookalikeDomain}".`
    );
  }
  if (senderDomain.includes('xn--')) {
    anomalies.push('Punycode (IDN homograph) domain detected in sender address.');
  }
  if (senderAddress && replyToAddress && senderAddress !== replyToAddress && !replyToMismatch) {
    anomalies.push(`Replies redirect to a different mailbox (${replyToAddress}).`);
  }

  return {
    spf,
    dkim,
    dmarc,
    replyToMismatch,
    lookalikeDomain,
    senderDomain,
    returnPathDomain,
    anomalies,
  };
}

export function extractAndAnalyzeUrls(body: string, senderDomain: string): UrlFinding[] {
  const findings: UrlFinding[] = [];
  const seenUrls = new Set<string>();

  // Check HTML anchor tags first: <a href="...">text</a>
  const anchorRegex = /<a\s+[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let match: RegExpExecArray | null;
  while ((match = anchorRegex.exec(body)) !== null) {
    const url = match[1].trim();
    const displayText = match[2].replace(/<[^>]+>/g, '').trim();
    if (!seenUrls.has(url)) {
      seenUrls.add(url);
      findings.push(evaluateUrl(url, displayText, senderDomain));
    }
  }

  // Check Markdown links: [text](url)
  const mdRegex = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/gi;
  while ((match = mdRegex.exec(body)) !== null) {
    const displayText = match[1].trim();
    const url = match[2].trim();
    if (!seenUrls.has(url)) {
      seenUrls.add(url);
      findings.push(evaluateUrl(url, displayText, senderDomain));
    }
  }

  // Plain URLs
  const plainRegex = /https?:\/\/[^\s<>"')]+/gi;
  while ((match = plainRegex.exec(body)) !== null) {
    const url = match[0].replace(/[.,;!?]+$/, '');
    if (!seenUrls.has(url)) {
      seenUrls.add(url);
      findings.push(evaluateUrl(url, undefined, senderDomain));
    }
  }

  return findings;
}

function evaluateUrl(url: string, displayText: string | undefined, senderDomain: string): UrlFinding {
  const reasons: string[] = [];
  let riskPoints = 0;
  let domain = '';

  try {
    const parsed = new URL(url);
    domain = parsed.hostname.toLowerCase();

    if (parsed.protocol === 'http:') {
      reasons.push('Unencrypted HTTP link');
      riskPoints += 1;
    }

    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(domain)) {
      reasons.push('Raw IP address instead of domain name');
      riskPoints += 3;
    }

    if (domain.includes('xn--')) {
      reasons.push('Punycode IDN domain');
      riskPoints += 3;
    }

    if (URL_SHORTENERS.has(domain)) {
      reasons.push('Obscured via URL shortener');
      riskPoints += 2;
    }

    const tld = domain.split('.').pop() || '';
    if (RISKY_TLDS.has(tld)) {
      reasons.push(`High-abuse TLD (.${tld})`);
      riskPoints += 2;
    }

    const lookalike = detectLookalikeDomain(domain);
    if (lookalike) {
      reasons.push(`Lookalike domain mimicking ${lookalike}`);
      riskPoints += 3;
    }

    if (/@/.test(parsed.username || url.split('://')[1]?.split('/')[0] || '')) {
      reasons.push('Embedded @ credential-masking syntax in URL');
      riskPoints += 3;
    }

    const pathLower = `${parsed.pathname}${parsed.search}`.toLowerCase();
    if (/(login|signin|verify|secure|update-account|webscr|banking|confirm)/.test(pathLower)) {
      if (senderDomain && !domain.endsWith(senderDomain) && !senderDomain.endsWith(domain)) {
        reasons.push('Credential/verification path on external domain');
        riskPoints += 2;
      }
    }

    if (displayText && /https?:\/\//i.test(displayText)) {
      const displayDomainMatch = displayText.match(/https?:\/\/([^/\s]+)/i);
      const shownDomain = displayDomainMatch?.[1]?.toLowerCase();
      if (shownDomain && shownDomain !== domain) {
        reasons.push(`Displayed URL (${shownDomain}) does not match destination (${domain})`);
        riskPoints += 3;
      }
    }
  } catch {
    reasons.push('Malformed URL syntax');
    riskPoints += 2;
  }

  const riskLevel: UrlFinding['riskLevel'] =
    riskPoints >= 3 ? 'high' : riskPoints >= 1 ? 'caution' : 'safe';

  return {
    url,
    displayText,
    domain: domain || 'unknown',
    riskLevel,
    reasons,
  };
}

export function getEffectiveLogOdds(
  token: string,
  config: ClassifierConfig
): number {
  let weight = BASE_TOKEN_LOG_ODDS[token] ?? 0;

  if (config.customSpamKeywords.some((k) => k.toLowerCase() === token)) {
    weight += 2.4;
  }
  if (config.customHamKeywords.some((k) => k.toLowerCase() === token)) {
    weight -= 2.4;
  }

  const learnedSpam = config.learnedSpamCounts[token] ?? 0;
  const learnedHam = config.learnedHamCounts[token] ?? 0;
  if (learnedSpam > 0 || learnedHam > 0) {
    const spamDenom = Math.max(1, config.totalLearnedSpamDocs) + 2;
    const hamDenom = Math.max(1, config.totalLearnedHamDocs) + 2;
    const pSpam = (learnedSpam + 1) / spamDenom;
    const pHam = (learnedHam + 1) / hamDenom;
    weight += Math.log(pSpam / pHam) * 0.85;
  }

  return weight;
}

function sigmoid(x: number): number {
  return 1 / (1 + Math.exp(-x));
}

export function analyzeEmailLocal(
  input: EmailInput,
  config: ClassifierConfig = DEFAULT_CLASSIFIER_CONFIG
): SpamAnalysisResult {
  const id = input.id || `scan_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const timestamp = new Date().toISOString();

  const subjectTokens = tokenizeText(input.subject);
  const bodyTokens = tokenizeText(input.body);

  // Subject tokens carry 1.5x weight in Naive Bayes log-odds aggregation
  const tokenStats = new Map<string, { count: number; weightedCount: number }>();

  for (const t of subjectTokens) {
    const prev = tokenStats.get(t) || { count: 0, weightedCount: 0 };
    tokenStats.set(t, { count: prev.count + 1, weightedCount: prev.weightedCount + 1.5 });
  }
  for (const t of bodyTokens) {
    const prev = tokenStats.get(t) || { count: 0, weightedCount: 0 };
    tokenStats.set(t, { count: prev.count + 1, weightedCount: prev.weightedCount + 1 });
  }

  // Slight prior toward ham (-0.35) reflecting typical inbox priors
  let logOddsSum = -0.35;
  const topTokens: TokenWeight[] = [];

  for (const [token, stats] of tokenStats.entries()) {
    const logOdds = getEffectiveLogOdds(token, config);
    if (Math.abs(logOdds) > 0.05) {
      // Diminishing returns for repeated occurrences of the same token
      const tfScale = 1 + Math.log(stats.weightedCount);
      const impact = logOdds * tfScale;
      logOddsSum += impact;
      topTokens.push({
        token,
        count: stats.count,
        logOdds: Number(logOdds.toFixed(2)),
        impact: Number(impact.toFixed(2)),
        category: logOdds > 0 ? 'spam_indicator' : 'ham_indicator',
      });
    }
  }

  topTokens.sort((a, b) => Math.abs(b.impact) - Math.abs(a.impact));
  const mlProbability = Number(sigmoid(logOddsSum * 0.45).toFixed(4));

  // Header & URL forensics
  const headerFindings = analyzeHeaders(input);
  const urlFindings = extractAndAnalyzeUrls(input.body, headerFindings.senderDomain);

  // Heuristic risk signals (0 to 100 scale, normalized to 0..1)
  const heuristics: HeuristicSignal[] = [];
  let heuristicPoints = 0;

  if (
    headerFindings.senderDomain &&
    config.customBlockDomains.some(
      (d) => d.toLowerCase() === headerFindings.senderDomain.toLowerCase()
    )
  ) {
    heuristicPoints += 45;
    heuristics.push({
      id: 'custom-blocklist',
      label: 'Custom Blocklisted Domain',
      severity: 'high',
      scoreDelta: 45,
      detail: `${headerFindings.senderDomain} matches your custom domain blocklist.`,
    });
  }

  if (
    headerFindings.senderDomain &&
    config.customAllowDomains.some(
      (d) => d.toLowerCase() === headerFindings.senderDomain.toLowerCase()
    )
  ) {
    heuristicPoints -= 35;
    heuristics.push({
      id: 'custom-allowlist',
      label: 'Trusted Allowlist Domain',
      severity: 'low',
      scoreDelta: -35,
      detail: `${headerFindings.senderDomain} is in your trusted allowlist.`,
    });
  }

  if (headerFindings.lookalikeDomain) {
    heuristicPoints += 35;
    heuristics.push({
      id: 'lookalike-domain',
      label: 'Brand Lookalike Spoofing',
      severity: 'high',
      scoreDelta: 35,
      detail: `Sender domain "${headerFindings.senderDomain}" impersonates "${headerFindings.lookalikeDomain}".`,
    });
  }

  if (headerFindings.replyToMismatch) {
    heuristicPoints += 22;
    heuristics.push({
      id: 'reply-to-mismatch',
      label: 'Reply-To Domain Mismatch',
      severity: 'high',
      scoreDelta: 22,
      detail: `From (${headerFindings.senderDomain}) differs from Reply-To (${extractDomain(input.replyTo || '')}).`,
    });
  }

  if (headerFindings.spf === 'fail' || headerFindings.dmarc === 'fail' || headerFindings.dkim === 'fail') {
    heuristicPoints += 25;
    heuristics.push({
      id: 'auth-fail',
      label: 'Email Authentication Failure',
      severity: 'high',
      scoreDelta: 25,
      detail: `Failed authentication check (SPF: ${headerFindings.spf}, DKIM: ${headerFindings.dkim}, DMARC: ${headerFindings.dmarc}).`,
    });
  }

  const highRiskUrls = urlFindings.filter((u) => u.riskLevel === 'high');
  const cautionUrls = urlFindings.filter((u) => u.riskLevel === 'caution');
  if (highRiskUrls.length > 0) {
    const delta = Math.min(35, highRiskUrls.length * 22);
    heuristicPoints += delta;
    heuristics.push({
      id: 'high-risk-urls',
      label: 'High-Risk Destination URLs',
      severity: 'high',
      scoreDelta: delta,
      detail: `${highRiskUrls.length} link(s) flagged: ${highRiskUrls[0].reasons.join(', ')}.`,
    });
  } else if (cautionUrls.length > 0) {
    heuristicPoints += 12;
    heuristics.push({
      id: 'caution-urls',
      label: 'Unverified External Links',
      severity: 'medium',
      scoreDelta: 12,
      detail: `${cautionUrls.length} link(s) require caution: ${cautionUrls[0].reasons.join(', ')}.`,
    });
  }

  // Punctuation / ALL CAPS / Financial symbol checks
  const upperLetters = (input.subject + ' ' + input.body).replace(/[^A-Z]/g, '').length;
  const totalLetters = (input.subject + ' ' + input.body).replace(/[^a-zA-Z]/g, '').length;
  const capsRatio = totalLetters > 20 ? upperLetters / totalLetters : 0;
  if (capsRatio > 0.3) {
    heuristicPoints += 14;
    heuristics.push({
      id: 'excessive-caps',
      label: 'Excessive Capitalization',
      severity: 'medium',
      scoreDelta: 14,
      detail: `${Math.round(capsRatio * 100)}% uppercase characters detected across subject and body.`,
    });
  }

  const exclamations = (input.subject + input.body).match(/!/g)?.length || 0;
  if (exclamations >= 3) {
    heuristicPoints += 10;
    heuristics.push({
      id: 'exclamation-burst',
      label: 'Urgency Punctuation Spikes',
      severity: 'low',
      scoreDelta: 10,
      detail: `${exclamations} exclamation marks detected.`,
    });
  }

  if (/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b|ssn|social security|routing number|wire transfer/i.test(input.body)) {
    heuristicPoints += 20;
    heuristics.push({
      id: 'sensitive-data-request',
      label: 'Sensitive Financial / PII Solicitation',
      severity: 'high',
      scoreDelta: 20,
      detail: 'Message references sensitive financial routing, wire transfer, or personal identifiers.',
    });
  }

  // Zero-width or obfuscation characters
  if (/[\u200B-\u200D\uFEFF]/.test(input.body)) {
    heuristicPoints += 20;
    heuristics.push({
      id: 'zero-width-obfuscation',
      label: 'Hidden Zero-Width Characters',
      severity: 'high',
      scoreDelta: 20,
      detail: 'Invisible Unicode characters detected (common filter-evasion technique).',
    });
  }

  const boundedHeuristic = Math.max(0, Math.min(100, heuristicPoints));
  const heuristicNorm = boundedHeuristic / 100;

  // Blend ML Naive Bayes probability (60%) + Forensic Heuristics (40%)
  // If severe header/URL spoofing exists, allow heuristics to pull score up decisively.
  let combinedScore = mlProbability * 0.6 + heuristicNorm * 0.4;
  if (headerFindings.lookalikeDomain || highRiskUrls.length > 0) {
    combinedScore = Math.max(combinedScore, 0.72);
  }
  if (
    headerFindings.senderDomain &&
    config.customAllowDomains.some(
      (d) => d.toLowerCase() === headerFindings.senderDomain.toLowerCase()
    ) &&
    highRiskUrls.length === 0
  ) {
    combinedScore = Math.min(combinedScore, 0.25);
  }
  combinedScore = Number(Math.max(0.01, Math.min(0.99, combinedScore)).toFixed(4));

  const verdict = deriveVerdict(combinedScore, config.threshold, headerFindings, highRiskUrls.length);

  return {
    id,
    timestamp,
    input,
    mlProbability,
    heuristicScore: boundedHeuristic,
    combinedScore,
    verdict,
    thresholdUsed: config.threshold,
    topTokens: topTokens.slice(0, 14),
    urlFindings,
    headerFindings,
    heuristics,
  };
}

export function deriveVerdict(
  combinedScore: number,
  threshold: number,
  headers: HeaderFinding,
  highRiskUrlCount: number
): SpamVerdict {
  if (
    combinedScore >= threshold &&
    (headers.lookalikeDomain || headers.replyToMismatch || highRiskUrlCount > 0 || headers.spf === 'fail')
  ) {
    return 'phishing';
  }
  if (combinedScore >= threshold) {
    return 'spam';
  }
  if (combinedScore >= Math.max(0.35, threshold - 0.18)) {
    return 'suspicious';
  }
  return 'legitimate';
}

export function evaluateBatch(
  emails: EmailInput[],
  config: ClassifierConfig
): { results: BatchEmailResult[]; metrics: BatchMetrics } {
  const results: BatchEmailResult[] = emails.map((email, idx) => {
    const analysis = analyzeEmailLocal({ ...email, id: email.id || `batch_${idx}` }, config);
    const predictedLabel: 'spam' | 'ham' =
      analysis.combinedScore >= config.threshold ? 'spam' : 'ham';
    const topReason =
      analysis.heuristics[0]?.label ||
      (analysis.topTokens[0]
        ? `Token "${analysis.topTokens[0].token}" (${analysis.topTokens[0].impact > 0 ? '+' : ''}${analysis.topTokens[0].impact})`
        : 'Baseline prior');

    return {
      id: analysis.id,
      subject: email.subject || '(No subject)',
      sender: email.sender || '(Unknown sender)',
      trueLabel: email.trueLabel,
      predictedLabel,
      verdict: analysis.verdict,
      combinedScore: analysis.combinedScore,
      mlProbability: analysis.mlProbability,
      heuristicScore: analysis.heuristicScore,
      topReason,
      input: email,
    };
  });

  let tp = 0;
  let fp = 0;
  let tn = 0;
  let fn = 0;
  let labeledCount = 0;

  for (const r of results) {
    if (r.trueLabel) {
      labeledCount++;
      if (r.trueLabel === 'spam' && r.predictedLabel === 'spam') tp++;
      else if (r.trueLabel === 'ham' && r.predictedLabel === 'spam') fp++;
      else if (r.trueLabel === 'ham' && r.predictedLabel === 'ham') tn++;
      else if (r.trueLabel === 'spam' && r.predictedLabel === 'ham') fn++;
    }
  }

  const accuracy = labeledCount > 0 ? (tp + tn) / labeledCount : 0;
  const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
  const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
  const f1Score = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;

  return {
    results,
    metrics: {
      total: results.length,
      labeledCount,
      tp,
      fp,
      tn,
      fn,
      accuracy,
      precision,
      recall,
      f1Score,
      spamDetected: results.filter((r) => r.predictedLabel === 'spam').length,
      hamDetected: results.filter((r) => r.predictedLabel === 'ham').length,
    },
  };
}

export function parseRawEml(raw: string): EmailInput {
  const normalized = raw.replace(/\r\n/g, '\n');
  const splitIdx = normalized.indexOf('\n\n');
  const headerPart = splitIdx !== -1 ? normalized.slice(0, splitIdx) : '';
  const bodyPart = splitIdx !== -1 ? normalized.slice(splitIdx + 2) : normalized;

  // Unfold multiline headers
  const unfolded = headerPart.replace(/\n[ \t]+/g, ' ');
  const getHeader = (name: string) => {
    const match = unfolded.match(new RegExp(`^${name}:\\s*(.+)$`, 'im'));
    return match ? match[1].trim() : '';
  };

  return {
    subject: getHeader('Subject') || '(Imported EML)',
    sender: getHeader('From') || 'unknown@sender.example',
    replyTo: getHeader('Reply-To') || undefined,
    headers: headerPart,
    body: bodyPart.trim(),
  };
}

export function parseCsvEmails(csvText: string): EmailInput[] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    const next = csvText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        currentRow.push(currentField.trim());
        currentField = '';
      } else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && next === '\n') i++;
        currentRow.push(currentField.trim());
        if (currentRow.some((cell) => cell.length > 0)) {
          rows.push(currentRow);
        }
        currentRow = [];
        currentField = '';
      } else {
        currentField += ch;
      }
    }
  }
  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    if (currentRow.some((cell) => cell.length > 0)) {
      rows.push(currentRow);
    }
  }

  if (rows.length < 2) return [];
  const header = rows[0].map((h) => h.toLowerCase());
  const idxLabel = header.findIndex((h) => ['label', 'class', 'category', 'is_spam', 'spam'].includes(h));
  const idxSubject = header.findIndex((h) => ['subject', 'title'].includes(h));
  const idxSender = header.findIndex((h) => ['sender', 'from', 'email'].includes(h));
  const idxBody = header.findIndex((h) => ['body', 'text', 'message', 'content'].includes(h));

  const emails: EmailInput[] = [];
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const rawLabel = idxLabel >= 0 ? row[idxLabel]?.toLowerCase() : '';
    let trueLabel: 'spam' | 'ham' | undefined;
    if (['spam', '1', 'true', 'phishing', 'malicious'].includes(rawLabel)) trueLabel = 'spam';
    else if (['ham', '0', 'false', 'legitimate', 'safe'].includes(rawLabel)) trueLabel = 'ham';

    const body = idxBody >= 0 ? row[idxBody] || '' : row[row.length - 1] || '';
    const subject = idxSubject >= 0 ? row[idxSubject] || 'Imported Message' : body.slice(0, 60);
    const sender = idxSender >= 0 ? row[idxSender] || 'unknown@imported.local' : 'unknown@imported.local';

    if (body || subject) {
      emails.push({ subject, sender, body, trueLabel });
    }
  }
  return emails;
}
