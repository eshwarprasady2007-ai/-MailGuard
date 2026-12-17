import { EmailInput } from './types';

export const SAMPLE_EMAILS: EmailInput[] = [
  {
    id: 'sample_phish_1',
    title: 'PayPal Account Suspension Phish',
    subject: 'URGENT: Your PayPa1 account has been limited - Action Required',
    sender: 'PayPal Security <support@paypa1-verify-billing.xyz>',
    replyTo: 'claims-desk@fastmail-relay.top',
    headers:
      'From: PayPal Security <support@paypa1-verify-billing.xyz>\nReply-To: claims-desk@fastmail-relay.top\nReturn-Path: <bounce@mailer92.xyz>\nAuthentication-Results: mx.mailguard.local; spf=fail smtp.mailfrom=paypa1-verify-billing.xyz; dkim=fail; dmarc=fail',
    body: `Dear Customer,

We detected unusual login activity on your account. For your protection, access has been temporarily suspended.

You must verify and reconfirm your billing credentials within 24 hours to avoid permanent deactivation:
https://paypa1-verify-billing.xyz/secure/login/verify-account

Click here to confirm your password and linked bank card immediately.

Thank you,
Account Protection Department`,
    trueLabel: 'spam',
  },
  {
    id: 'sample_ham_1',
    title: 'Engineering Sprint Planning (Legitimate)',
    subject: 'Q4 API Migration Sprint Notes & Tuesday Agenda',
    sender: 'Maya Lin <maya.lin@acme-engineering.io>',
    replyTo: 'maya.lin@acme-engineering.io',
    headers:
      'From: Maya Lin <maya.lin@acme-engineering.io>\nAuthentication-Results: mx.mailguard.local; spf=pass; dkim=pass; dmarc=pass',
    body: `Hi team,

Thanks for reviewing the staging deployment checklist this morning. I updated the Jira ticket milestones and pushed the latest pull request to the repository for review.

Agenda for Tuesday 10:00 AM meeting:
1. Review latency benchmark metrics from the staging release
2. Finalize onboarding documentation draft
3. Confirm Q4 roadmap deliverables

Please let me know if you have any questions before tomorrow's standup.

Cheers,
Maya`,
    trueLabel: 'ham',
  },
  {
    id: 'sample_bec_1',
    title: 'CEO Wire Transfer Impersonation (BEC)',
    subject: 'Confidential favor - urgent vendor wire transfer',
    sender: 'Daniel Vance (CEO) <ceo.office.exec@gmail.com>',
    replyTo: 'dvance.private.desk@protonmail.com',
    headers:
      'From: Daniel Vance (CEO) <ceo.office.exec@gmail.com>\nReply-To: dvance.private.desk@protonmail.com\nAuthentication-Results: mx.mailguard.local; spf=pass; dkim=pass; dmarc=none',
    body: `Hi,

Are you at your desk? I am tied up in a board meeting and cannot take calls on my cellphone.

I need you to process a discreet remittance wire transfer of $28,500 for an acquisition invoice before 3 PM today. Kindly reply directly to this email with the bank routing confirmation or send me your WhatsApp number so I can share the beneficiary details.

Do not discuss this with payroll or the rest of the team until tomorrow.

Regards,
Daniel`,
    trueLabel: 'spam',
  },
  {
    id: 'sample_promo_1',
    title: 'Crypto Airdrop & Bonus Spam',
    subject: 'CONGRATULATIONS!! Claim your $5,000 BTC Airdrop Bonus NOW!',
    sender: 'Crypto Rewards <airdrop@claim-token-bonus.click>',
    headers:
      'From: Crypto Rewards <airdrop@claim-token-bonus.click>\nAuthentication-Results: mx.mailguard.local; spf=softfail; dkim=none; dmarc=fail',
    body: `CONGRATULATIONS WINNER!!!

You have been selected for an exclusive 5,000 USD Bitcoin airdrop payout! This limited offer expires tonight.

Connect your crypto wallet and enter your seed phrase to claim guaranteed passive profits risk-free:
http://198.51.100.42/claim-airdrop?token=free-btc

Click now via our partner link: https://bit.ly/3xClaimNow`,
    trueLabel: 'spam',
  },
  {
    id: 'sample_ham_2',
    title: 'Airline Flight Itinerary Receipt (Legitimate)',
    subject: 'Your Flight Itinerary and Receipt - SFO to SEA (Confirmation #K92LM)',
    sender: 'Pacific Air <reservations@pacificair.com>',
    headers:
      'From: Pacific Air <reservations@pacificair.com>\nAuthentication-Results: mx.mailguard.local; spf=pass; dkim=pass; dmarc=pass',
    body: `Hello Eshwar,

Your flight reservation is confirmed. Here is your itinerary summary and tax receipt for your records:

Flight PA-418 · Thursday, Oct 22 · Departure 08:45 AM (SFO) -> Arrival 10:55 AM (SEA)
Subtotal: $214.00
Taxes & Fees: $32.40
Total Paid: $246.40

Online check-in opens 24 hours prior to departure. Manage your reservation anytime at https://www.pacificair.com/manage-trip.

Safe travels,
Pacific Air Customer Care`,
    trueLabel: 'ham',
  },
];

export const BENCHMARK_DATASET: EmailInput[] = [
  ...SAMPLE_EMAILS,
  {
    id: 'bench_6',
    subject: 'Delivery Failed: Redelivery fee required for parcel #US99412',
    sender: 'USPS Tracking <notice@usps-redelivery-desk.top>',
    headers: 'Authentication-Results: spf=fail; dkim=none; dmarc=fail',
    body: 'Your parcel could not be delivered due to incomplete customs clearance. Click http://usps-redelivery-desk.top/pay-fee to pay $3.15 redelivery fee immediately or package returns.',
    trueLabel: 'spam',
  },
  {
    id: 'bench_7',
    subject: 'Re: CS-301 Database Systems Assignment 3 Rubric',
    sender: 'Prof. Elena Rostova <erostova@stateuniversity.edu>',
    headers: 'Authentication-Results: spf=pass; dkim=pass; dmarc=pass',
    body: 'Hi everyone, I uploaded the updated syllabus notes and assignment 3 grading rubric to the course library portal. Remember the Friday deadline for submitting your schema proposal.',
    trueLabel: 'ham',
  },
  {
    id: 'bench_8',
    subject: 'Microsoft 365 Password Expiry Notification',
    sender: 'IT Helpdesk <admin@rnicrosoft-support.icu>',
    replyTo: 'harvest@mail-relay.xyz',
    headers: 'Authentication-Results: spf=fail; dkim=fail; dmarc=fail',
    body: 'Your corporate email password expires today. Keep your current passcode by validating your credentials here: https://rnicrosoft-support.icu/signin/validate',
    trueLabel: 'spam',
  },
  {
    id: 'bench_9',
    subject: 'Design review feedback for Figma prototype v2',
    sender: 'Lucas Meyer <lucas@studio-north.co>',
    headers: 'Authentication-Results: spf=pass; dkim=pass; dmarc=pass',
    body: 'Hey team, left comments on the onboarding slides and dashboard layout in Figma. Let us grab coffee Thursday morning to review the contract deliverables before the client call.',
    trueLabel: 'ham',
  },
  {
    id: 'bench_10',
    subject: 'URGENT: Inheritance Beneficiary Payout $4.5 Million Dollars',
    sender: 'Barrister Williams <chambers@diplomat-consignment.info>',
    headers: 'Authentication-Results: spf=none; dkim=none; dmarc=none',
    body: 'Dear Sir/Madam, I write to inform you of an unclaimed inheritance consignment valued at 4.5 million dollars. Kindly send your bank details and confidential ID copy for immediate payout.',
    trueLabel: 'spam',
  },
  {
    id: 'bench_11',
    subject: 'GitHub: Pull request #412 merged into main',
    sender: 'GitHub <notifications@github.com>',
    headers: 'Authentication-Results: spf=pass; dkim=pass; dmarc=pass',
    body: 'Merged commit 8a94f1c into main repository. All unit tests and production deployment checks passed. View summary on https://github.com/acme/core/pull/412.',
    trueLabel: 'ham',
  },
  {
    id: 'bench_12',
    subject: 'Buy Discount Pharmacy Pills Online - No Prescription Needed',
    sender: 'Wellness Deals <deals@fast-pharma-express.buzz>',
    headers: 'Authentication-Results: spf=softfail; dkim=none; dmarc=fail',
    body: 'Exclusive 80% discount on miracle weight loss pills and pharmacy meds! Free shipping, risk-free guarantee, click here to order cash bonus today!',
    trueLabel: 'spam',
  },
  {
    id: 'bench_13',
    subject: 'Monthly cloud invoice #INV-2026-091',
    sender: 'Billing Team <billing@cloudcompute.com>',
    headers: 'Authentication-Results: spf=pass; dkim=pass; dmarc=pass',
    body: 'Your monthly billing summary is attached. Subtotal $148.00, tax $12.20. No action required as autopay is enabled. View analytics dashboard at https://console.cloudcompute.com/billing.',
    trueLabel: 'ham',
  },
  {
    id: 'bench_14',
    subject: 'Can you grab lunch after Wednesday seminar?',
    sender: 'Priya Nair <priya.nair@acme-engineering.io>',
    headers: 'Authentication-Results: spf=pass; dkim=pass; dmarc=pass',
    body: 'Hey! Great research presentation in the workshop this afternoon. Want to grab lunch tomorrow after the Wednesday seminar? Let me know what time works best.',
    trueLabel: 'ham',
  },
  {
    id: 'bench_15',
    subject: 'LAST WARNING: Netflix billing suspended - update payment',
    sender: 'Netflix Billing <billing@netf1ix-account-help.xyz>',
    headers: 'Authentication-Results: spf=fail; dkim=fail; dmarc=fail',
    body: 'Your membership is on hold due to an overdue payment. Click https://netf1ix-account-help.xyz/billing/update to enter your credit card and restore access immediately.',
    trueLabel: 'spam',
  },
  {
    id: 'bench_16',
    subject: 'Project kickoff notes and next week schedule',
    sender: 'Jordan Patel <jordan@partnerfirm.com>',
    headers: 'Authentication-Results: spf=pass; dkim=pass; dmarc=pass',
    body: 'Hi all, attached is the draft proposal document from our kickoff call. Let us reschedule Monday afternoon review to Tuesday morning if needed. Best regards, Jordan.',
    trueLabel: 'ham',
  },
];
