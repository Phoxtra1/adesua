import type { Book, Lesson } from "@/lib/types";

export interface LearningSample {
  id: string;
  label: string;
  text: string;
  isTarget?: boolean;
  cluesNote?: string;
}

export interface LearningActivity {
  categoryKey: string; // "ict" | "leadership_governance" | "law_ethics" | "entrepreneurship" | "general"
  categoryLabel: string;
  topic: string;
  levelLabel: string;
  caseIncidentName: string;
  theme: {
    primary: string;
    badgeBg: string;
    cardBg: string;
    border: string;
  };
  challenge: {
    title: string;
    scenario: string;
    question: string;
    hints?: string[];
  };
  applyIt: {
    title: string;
    instruction: string;
    samples: LearningSample[];
    promptQuestion: string;
  };
}

export interface ThinkDeeperPrompt {
  id: string;
  number: number;
  label: string;
  question: string;
  placeholder: string;
  contextHint?: string;
  levelLabel: string;
}

/** Normalizes level string onto 4 distinct learning tiers */
export function resolveLevelKey(level?: string): "JHS" | "SHS" | "Tertiary" | "Professional" {
  if (!level) return "JHS";
  const l = level.trim().toLowerCase();
  if (l.includes("prof")) return "Professional";
  if (l.includes("tert") || l.includes("univ") || l.includes("degree") || l.includes("level 3") || l.includes("level 300") || l.includes("level 400")) {
    return "Tertiary";
  }
  if (l.includes("shs") || l.includes("sec") || l.includes("level 2") || l.includes("level 200") || l.includes("form 1") || l.includes("form 2") || l.includes("form 3")) {
    return "SHS";
  }
  if (l.includes("jhs") || l.includes("basic") || l.includes("level 1") || l.includes("level 100") || l.includes("primary")) {
    return "JHS";
  }
  return "JHS";
}

/** Normalizes category string to canonical registry key */
export function resolveCategoryKey(cat?: string, tag?: string): string {
  const c = (cat || "").toLowerCase();
  const t = (tag || "").toLowerCase();

  if (c.includes("leader") || c.includes("govern") || c.includes("l&g") || c.includes("l & g") || t.includes("leadership")) {
    return "leadership_governance";
  }
  if (c.includes("law") || c.includes("ethic") || t.includes("ethics")) {
    return "law_ethics";
  }
  if (c.includes("entrepreneur") || c.includes("business") || c.includes("market") || t.includes("startup")) {
    return "entrepreneurship";
  }
  if (c.includes("ict") || c.includes("comput") || c.includes("tech") || c.includes("code") || c.includes("cyber") || c.includes("digital")) {
    return "ict";
  }
  return "general";
}

/** Pre-populated subject- and level-specific activities citing authentic real-life case study incidents */
const CURATED_ACTIVITIES: Record<string, Record<string, LearningActivity>> = {
  // ---------------------------------------------------------------------------
  // 1. ICT & COMPUTING
  // ---------------------------------------------------------------------------
  ict: {
    JHS: {
      categoryKey: "ict",
      categoryLabel: "ICT & Computing",
      topic: "Computer Systems, File Management & SMS/MoMo Phishing",
      levelLabel: "Level 1 (JHS / Foundation)",
      caseIncidentName: "Real Case Study: Mobile Money SMS Phishing & Data Security",
      theme: {
        primary: "#1E3A8A",
        badgeBg: "bg-blue-100 text-[#1E3A8A]",
        cardBg: "from-blue-50/60 via-card to-white",
        border: "border-blue-200",
      },
      challenge: {
        title: "Dipa Challenge: ICT Level 1 Digital Security Dilemma",
        scenario:
          "📌 Real Case Context (2020 Social Engineering & SMS Phishing Incident): While working in your ICT Level 1 computer lab, a user receives an SMS claiming their school portal account and Mobile Money wallet will be blocked within 15 minutes unless they click http://bit.ly/school-momo-verify and input their 4-digit PIN.",
        question:
          "As an ICT Level 1 student, what immediate verification and safety steps will you execute to protect your system and identity?",
        hints: [
          "Identify artificial 15-minute pressure tactics",
          "Spot generic shortened domain URLs (bit.ly)",
          "Verify directly through official school/telco channels",
        ],
      },
      applyIt: {
        title: "Apply It: ICT Level 1 System & Security Diagnostic",
        instruction: "Examine three real-life digital communication and system handling samples:",
        samples: [
          {
            id: "m1",
            label: "Sample A (Official Portal Communication)",
            text: "Official email from registrar@school.edu.gh instructing students to log into https://portal.school.edu.gh using standard credentials.",
          },
          {
            id: "m2",
            label: "Sample B (Phishing Social Engineering Attack)",
            text: "ALERT: Your MoMo account will be blocked in 15 mins! Click http://bit.ly/momo-verify-now to confirm your PIN immediately!",
            isTarget: true,
            cluesNote: "Artificial 15-minute threat, shortened bit.ly URL, asking for private PIN credentials.",
          },
          {
            id: "m3",
            label: "Sample C (Lab System Announcement)",
            text: "Notice: Computer Science Level 1 practical session rescheduled to 2 PM in IT Lab 3.",
          },
        ],
        promptQuestion:
          "Examine these sample messages. Which one represents a social engineering attack? Explain the specific clues (URL, threat urgency, credential request) that guided your reasoning.",
      },
    },
    SHS: {
      categoryKey: "ict",
      categoryLabel: "ICT & Computing",
      topic: "Network Administration, Database Architecture & Spear Phishing",
      levelLabel: "Level 2 (SHS / Intermediate)",
      caseIncidentName: "Real Case Study: Corporate Business Email Compromise & Cloud Breach",
      theme: {
        primary: "#1E3A8A",
        badgeBg: "bg-blue-100 text-[#1E3A8A]",
        cardBg: "from-blue-50/60 via-card to-white",
        border: "border-blue-200",
      },
      challenge: {
        title: "Dipa Challenge: Corporate Business Email Compromise (BEC)",
        scenario:
          "📌 Real Case Context (Uber & Business Email Compromise Incident): While managing an IT network, a finance officer receives an email claiming to be from your primary cloud database vendor demanding an urgent wire transfer to a new account under threat of immediate server shutdown.",
        question:
          "What network verification protocols (out-of-band phone calls, SPF/DKIM header checks, dual-custody authorization) must you enforce?",
        hints: [
          "Perform out-of-band voice verification",
          "Inspect email header envelope for domain spoofing",
          "Enforce dual-custody payment approvals",
        ],
      },
      applyIt: {
        title: "Apply It: Fraudulent Invoice & Network Diagnostic",
        instruction: "Analyze three corporate network communications:",
        samples: [
          {
            id: "i1",
            label: "Sample A (Legitimate Signed Invoice)",
            text: "Digitally signed PDF invoice from verified domain @acmecorp.com matching Purchase Order #PO-9901.",
          },
          {
            id: "i2",
            label: "Sample B (BEC Spear-Phish)",
            text: "Plaintext email from @acme-corp-billing.net: 'Our bank account changed. Wire payment for Invoice #9901 to Account #00921 immediately to prevent server lockout.'",
            isTarget: true,
            cluesNote: "Hyphenated spoof domain (@acme-corp-billing.net), sudden unverified bank switch, coercive lockout threat.",
          },
          {
            id: "i3",
            label: "Sample C (Automated Gateway Receipt)",
            text: "System-generated payment confirmation from https://payments.acmecorp.com/receipt/9901.",
          },
        ],
        promptQuestion:
          "Identify which sample represents wire-fraud phishing and detail the 3 red flags (domain spoofing, unannounced bank switch, coercive pressure).",
      },
    },
    Tertiary: {
      categoryKey: "ict",
      categoryLabel: "ICT & Computing",
      topic: "Distributed Systems, Data Protection Act & Cyber Defense",
      levelLabel: "Level 3 (Tertiary / Advanced)",
      caseIncidentName: "Real Case Study: Ghana Data Protection Act 2012 & AWS Breach Cases",
      theme: {
        primary: "#1E3A8A",
        badgeBg: "bg-blue-100 text-[#1E3A8A]",
        cardBg: "from-blue-50/60 via-card to-white",
        border: "border-blue-200",
      },
      challenge: {
        title: "Dipa Challenge: Database SQL Injection & Breach Containment",
        scenario:
          "📌 Real Case Context (Data Protection Act 2012 Audit & Database Leak): A web application database suffers an unauthenticated SQL injection attack. The hacker demands GH₵ 50,000 ransom or threatens to dump 100,000 user records online.",
        question:
          "What technical remediation (parameterized queries, API key rotation) and statutory disclosures under the Data Protection Act must be executed immediately?",
        hints: [
          "Notify the Data Protection Commission within statutory timeframe",
          "Apply parameterized queries to eliminate SQL injection",
          "Revoke compromised database connection tokens and restore backups",
        ],
      },
      applyIt: {
        title: "Apply It: Advanced Cybersecurity Diagnostic",
        instruction: "Examine three system architecture remediation proposals:",
        samples: [
          {
            id: "t1",
            label: "Proposal A (Ransom Compliance)",
            text: "Quietly pay the hacker ransom and suppress incident reports from regulators and users.",
          },
          {
            id: "t2",
            label: "Proposal B (Statutory Incident Containment)",
            text: "Notify Data Protection Commission, patch SQL vulnerability using prepared statements, rotate all environment keys, and issue transparent user advisories.",
            isTarget: true,
            cluesNote: "Meets Data Protection Act obligations, eliminates vulnerable query paths, and preserves audit trail.",
          },
          {
            id: "t3",
            label: "Proposal C (System Shutdown)",
            text: "Permanently delete database tables without backing up logs or fixing the root vulnerability.",
          },
        ],
        promptQuestion:
          "Which proposal fulfills legal and technical cybersecurity standards? Explain why Response A exposes the organization to criminal and regulatory liability.",
      },
    },
    Professional: {
      categoryKey: "ict",
      categoryLabel: "ICT & Computing",
      topic: "DevSecOps Infrastructure, High Availability & Enterprise Incident Response",
      levelLabel: "Level 4 (Professional / Executive)",
      caseIncidentName: "Real Case Study: Global Financial Gateway Outage & Zero-Day Patching",
      theme: {
        primary: "#1E3A8A",
        badgeBg: "bg-blue-100 text-[#1E3A8A]",
        cardBg: "from-blue-50/60 via-card to-white",
        border: "border-blue-200",
      },
      challenge: {
        title: "Dipa Challenge: Enterprise DevSecOps Zero-Day Vulnerability",
        scenario:
          "📌 Real Case Context (Enterprise Infrastructure Outage): A critical zero-day exploit is disclosed in a dependency used across your payment gateway processing 50,000 transactions hourly. Taking the service offline causes massive financial loss, but leaving it unpatched risks catastrophic data theft.",
        question:
          "How do you orchestrate zero-downtime hot-patching, blue-green deployment, and stakeholder communications under SLA constraints?",
        hints: [
          "Deploy blue-green container isolation",
          "Apply web application firewall (WAF) hot-rules",
          "Execute automated CI/CD security pipeline checks",
        ],
      },
      applyIt: {
        title: "Apply It: Enterprise Infrastructure Diagnostic",
        instruction: "Examine three executive infrastructure response strategies:",
        samples: [
          {
            id: "p1",
            label: "Strategy A (Unverified Hot-Fix)",
            text: "Directly modify production server code without staging tests or version control rollback points.",
          },
          {
            id: "p2",
            label: "Strategy B (Automated Blue-Green Hot-Patch)",
            text: "Inject temporary WAF mitigation rules, execute automated test pipeline on green staging containers, and seamlessly route live traffic upon validation.",
            isTarget: true,
            cluesNote: "Maintains high availability SLAs, validates security patches, and prevents downtime.",
          },
          {
            id: "p3",
            label: "Strategy C (Delayed Action)",
            text: "Wait until the next scheduled quarterly maintenance window to apply the critical patch.",
          },
        ],
        promptQuestion:
          "Identify which strategy balances operational availability with zero-day security. Detail the operational risks in Strategies A and C.",
      },
    },
  },

  // ---------------------------------------------------------------------------
  // 2. LEADERSHIP & GOVERNANCE (L&G)
  // ---------------------------------------------------------------------------
  leadership_governance: {
    JHS: {
      categoryKey: "leadership_governance",
      categoryLabel: "Leadership & Governance",
      topic: "Prefect Electoral Integrity & Institutional Rules",
      levelLabel: "Level 1 (JHS / Foundation)",
      caseIncidentName: "Real Case Study: Achimota School Prefectural Election Dispute",
      theme: {
        primary: "#5B3E96",
        badgeBg: "bg-purple-100 text-[#5B3E96]",
        cardBg: "from-purple-50/60 via-card to-white",
        border: "border-purple-200",
      },
      challenge: {
        title: "Dipa Challenge: Electoral Integrity Dilemma",
        scenario:
          "📌 Real Case Context (Achimota Electoral Governance Dispute): You are appointed Electoral Commissioner for student elections. On election morning, a leading candidate distributes snacks to voters in violation of Article 4 of the Electoral Code. Supporters pressure you to overlook the infraction.",
        question:
          "As a governance leader, what decision do you make to uphold constitutional integrity, equal rule enforcement, and public trust?",
        hints: [
          "Apply equal constitutional standards regardless of friendship",
          "Publish transparent electoral rulings to prevent mob rule",
          "Demonstrate accountability over personal popularity",
        ],
      },
      applyIt: {
        title: "Apply It: Leadership & Election Case Diagnostic",
        instruction: "Examine three real-life electoral governance decisions taken during student leadership disputes:",
        samples: [
          {
            id: "l1",
            label: "Incident Action A (Favoritism)",
            text: "Quietly destroy complaint forms filed against the popular candidate to ensure they win without public controversy.",
          },
          {
            id: "l2",
            label: "Incident Action B (Constitutional Governance)",
            text: "Issue a formal, written electoral ruling applying point deductions as mandated by Article 4, explaining publicly that democratic leadership requires equal submission to law.",
            isTarget: true,
            cluesNote: "Aligns with constitutional governance precedents, transparent rule enforcement, and institutional integrity.",
          },
          {
            id: "l3",
            label: "Incident Action C (Arbitrary Punishment)",
            text: "Cancel the entire election indefinitely without consulting the electoral commission board.",
          },
        ],
        promptQuestion:
          "Which incident action demonstrates effective, ethical leadership according to governance precedents? Explain the red flags in improper choices.",
      },
    },
    SHS: {
      categoryKey: "leadership_governance",
      categoryLabel: "Leadership & Governance",
      topic: "Public Financial Accountability & Audit Integrity",
      levelLabel: "Level 2 (SHS / Intermediate)",
      caseIncidentName: "Real Case Study: The Banking Sector Clean-up & Public Audit Disclosures",
      theme: {
        primary: "#1E293B",
        badgeBg: "bg-slate-200 text-slate-800",
        cardBg: "from-slate-50/80 via-card to-white",
        border: "border-slate-300",
      },
      challenge: {
        title: "Dipa Challenge: Financial Audit Shortfall",
        scenario:
          "📌 Real Case Context (2017 Banking Sector Clean-up & Financial Disclosures): As Vice President of the Student Representative Council, an internal audit reveals unvouched expenditure in accounts. Senior council executives urge you to conceal the deficit until after handing over office.",
        question:
          "Citing governance principles of fiduciary duty, transparency, and public accountability, what immediate disclosure protocols and audit steps must you execute?",
        hints: [
          "Order an independent third-party financial audit",
          "Publish transparent financial statements to stakeholders",
          "Institute mandatory dual-authorization internal controls",
        ],
      },
      applyIt: {
        title: "Apply It: Financial Governance Diagnostic",
        instruction: "Examine three administrative responses to unvouched expenditure:",
        samples: [
          {
            id: "g1",
            label: "Policy Response A (Full Disclosure)",
            text: "Publish full audited financial receipts, disclose the unvouched expenditure to the assembly, and refer the matter to the audit committee for recovery.",
            isTarget: true,
            cluesNote: "Fulfills fiduciary duties, aligns with public audit precedents, and restores public trust.",
          },
          {
            id: "g2",
            label: "Policy Response B (Financial Alteration)",
            text: "Reclassify unvouched receipts as 'miscellaneous administrative costs' without supporting invoices.",
          },
          {
            id: "g3",
            label: "Policy Response C (Blame Shift)",
            text: "Delay the financial report until after graduation so no current executive can be held accountable.",
          },
        ],
        promptQuestion:
          "Identify which policy response fulfills democratic governance standards. Explain the clues exposing financial malpractice in alternative choices.",
      },
    },
  },

  // ---------------------------------------------------------------------------
  // 3. LAW & ETHICS
  // ---------------------------------------------------------------------------
  law_ethics: {
    JHS: {
      categoryKey: "law_ethics",
      categoryLabel: "Law & Ethics",
      topic: "Intellectual Property & Copyright Act 690",
      levelLabel: "Level 1 (JHS / Foundation)",
      caseIncidentName: "Real Case Study: Ghana Music Rights & Copyright Act 690 Disputes",
      theme: {
        primary: "#1E3A8A",
        badgeBg: "bg-blue-100 text-blue-900",
        cardBg: "from-blue-50/60 via-card to-white",
        border: "border-blue-200",
      },
      challenge: {
        title: "Dipa Challenge: The Unlicensed Music & Media Case",
        scenario:
          "📌 Real Case Context (Copyright Act 690 & Musiga Infringement Disputes): While editing a school documentary, your team downloads commercial songs and stock images without permission, claiming: 'It's for a school project, so copyright law doesn't apply.'",
        question:
          "Citing intellectual property laws and fair-use principles, what legal risks exist, and how do you resolve this ethically?",
        hints: [
          "Check Copyright Act fair-use educational exemptions",
          "Obtain licenses or use Creative Commons audio/images",
          "Provide full creator attribution and reference links",
        ],
      },
      applyIt: {
        title: "Apply It: Intellectual Property Diagnostic",
        instruction: "Analyze three media usage approaches in media productions:",
        samples: [
          {
            id: "e1",
            label: "Media Usage A (Unlicensed)",
            text: "Use copyrighted commercial music tracks and stock images without licensing or author attribution.",
          },
          {
            id: "e2",
            label: "Media Usage B (Copyright Compliance)",
            text: "Use royalty-free Creative Commons audio, obtain written consent for proprietary music, and list full creator credits in the description.",
            isTarget: true,
            cluesNote: "Complies with Copyright Act 690, respects author moral rights, and avoids legal takedown notices.",
          },
          {
            id: "e3",
            label: "Media Usage C (Plagiarism)",
            text: "Re-upload another creator's complete documentary claiming it as original school work.",
          },
        ],
        promptQuestion:
          "Which media usage complies with intellectual property law and ethical standards? Detail the legal violations in the non-compliant samples.",
      },
    },
    SHS: {
      categoryKey: "law_ethics",
      categoryLabel: "Law & Ethics",
      topic: "Data Privacy & Software Contract Extortion",
      levelLabel: "Level 2 (SHS / Intermediate)",
      caseIncidentName: "Real Case Study: Ghana Data Protection Act 2012 & Vendor Breach Cases",
      theme: {
        primary: "#0F172A",
        badgeBg: "bg-slate-100 text-slate-900",
        cardBg: "from-slate-50 via-card to-white",
        border: "border-slate-300",
      },
      challenge: {
        title: "Dipa Challenge: Software Breach & Data Ransom Case",
        scenario:
          "📌 Real Case Context (Ghana Data Protection Act 2012 Compliance): A software developer hired by your institution demands payment above contract price on delivery day. When refused, they lock the database and threaten to leak private student phone numbers online.",
        question:
          "What immediate legal remedies (breach of contract, extortion, Data Protection Act compliance) and technical actions do you institute?",
        hints: [
          "Report data exposure threat to Data Protection Commission",
          "File emergency court injunction for contract enforcement",
          "Revoke unauthorized API access and restore backed-up keys",
        ],
      },
      applyIt: {
        title: "Apply It: Data Privacy & Legal Remedies Diagnostic",
        instruction: "Examine three institutional legal responses to vendor breach and data extortion:",
        samples: [
          {
            id: "c1",
            label: "Legal Response A (Extortion Compliance)",
            text: "Pay the extortion demand quietly in cash without reporting the data threat to regulators or affected individuals.",
          },
          {
            id: "c2",
            label: "Legal Response B (Statutory Enforcement)",
            text: "Notify the Data Protection Commission, file an emergency injunction for specific performance under contract law, and revoke vendor system permissions.",
            isTarget: true,
            cluesNote: "Meets Data Protection Act 2012 statutory requirements, enforces contract law remedies, and mitigates liability.",
          },
          {
            id: "c3",
            label: "Legal Response C (Negligent Inaction)",
            text: "Ignore the data leak threats and hope the vendor does not release the private student database.",
          },
        ],
        promptQuestion:
          "Identify which legal response satisfies statutory privacy laws and contract enforcement. Detail clues exposing illegal compliance in Response A.",
      },
    },
  },

  // ---------------------------------------------------------------------------
  // 4. ENTREPRENEURSHIP & BUSINESS
  // ---------------------------------------------------------------------------
  entrepreneurship: {
    JHS: {
      categoryKey: "entrepreneurship",
      categoryLabel: "Entrepreneurship & Business",
      topic: "Customer Discovery & Lean Startup Pivot",
      levelLabel: "Level 1 (JHS / Foundation)",
      caseIncidentName: "Real Case Study: mPharma & African Agritech Product Pivots",
      theme: {
        primary: "#D97706",
        badgeBg: "bg-amber-100 text-amber-900",
        cardBg: "from-amber-50/60 via-card to-white",
        border: "border-amber-200",
      },
      challenge: {
        title: "Dipa Challenge: The Unsold Product & Customer Discovery Case",
        scenario:
          "📌 Real Case Context (mPharma & Swoove Customer Discovery Pivots): You launch a delivery service. After Week 1, 75% of your inventory lies idle because customers complain the price is unaffordable.",
        question:
          "Citing lean startup principles (Customer Discovery & Product-Market Fit), what exact feedback surveys and unit cost adjustments will you make?",
        hints: [
          "Conduct direct customer feedback interviews",
          "Break down fixed vs variable operational costs",
          "Pivot to a bundle or shared bag model to lower entry price",
        ],
      },
      applyIt: {
        title: "Apply It: Startup Pivot & Market Feedback Diagnostic",
        instruction: "Examine three startup responses to poor initial product adoption:",
        samples: [
          {
            id: "b1",
            label: "Startup Action A (Rigid Stagnation)",
            text: "Blame customers for lack of appreciation, increase marketing spending, and double prices to cover lost revenue.",
          },
          {
            id: "b2",
            label: "Startup Action B (Agile Product Pivot)",
            text: "Analyze survey feedback, introduce a shared group discount model reducing per-person cost by 40%, and optimize procurement.",
            isTarget: true,
            cluesNote: "Demonstrates data-driven customer discovery, unit-economic optimization, and agile market validation.",
          },
          {
            id: "b3",
            label: "Startup Action C (Premature Closure)",
            text: "Shut down operations immediately without evaluating why customers rejected the initial pricing model.",
          },
        ],
        promptQuestion:
          "Which startup action reflects real-world entrepreneurial problem solving? Explain unit-economic principles and customer clues.",
      },
    },
    SHS: {
      categoryKey: "entrepreneurship",
      categoryLabel: "Entrepreneurship & Business",
      topic: "Working Capital Management & Cash Flow Crisis",
      levelLabel: "Level 2 (SHS / Intermediate)",
      caseIncidentName: "Real Case Study: Farmerline & Supply Chain Working Capital Management",
      theme: {
        primary: "#059669",
        badgeBg: "bg-emerald-100 text-emerald-900",
        cardBg: "from-emerald-50/60 via-card to-white",
        border: "border-emerald-200",
      },
      challenge: {
        title: "Dipa Challenge: The Net-60 Working Capital Crunch",
        scenario:
          "📌 Real Case Context (Farmerline & Agritech Working Capital Cases): Your printing venture secures a GH₵ 30,000 corporate order. However, the client contract mandates Net-60 day payment, while paper suppliers require cash payment in 7 days. Your bank account holds only GH₵ 4,000.",
        question:
          "Citing working capital and cash-flow management precedents, how do you prevent insolvency while fulfilling the contract?",
        hints: [
          "Negotiate purchase order (PO) financing or supplier credit",
          "Structure a 40% upfront advance deposit clause",
          "Offer early payment discounts (e.g. 2/10 Net 30)",
        ],
      },
      applyIt: {
        title: "Apply It: Cash Flow & Insolvency Risk Diagnostic",
        instruction: "Examine three cash flow management strategies for high-growth ventures:",
        samples: [
          {
            id: "f1",
            label: "Strategy A (Working Capital Protection)",
            text: "Negotiate Purchase Order financing with a local lender, require a 40% upfront deposit from the client, and secure 30-day trade credit with suppliers.",
            isTarget: true,
            cluesNote: "Protects cash reserves, matches cash inflows to outflows, and eliminates insolvency risk.",
          },
          {
            id: "f2",
            label: "Strategy B (High-Risk Debt)",
            text: "Take out high-interest informal loans to buy paper without altering client Net-60 payment terms.",
          },
          {
            id: "f3",
            label: "Strategy C (Uncontrolled Credit)",
            text: "Deliver the full order on credit without supplier payment plans or written PO financing terms.",
          },
        ],
        promptQuestion:
          "Identify which strategy secures long-term business solvency. Detail working capital red flags in failing strategies.",
      },
    },
  },
};

/**
 * Returns a subject- and level-appropriate Learning Activity (Dipa Challenge & Apply It pair)
 * citing real-life case study incidents grounded strictly in the lesson title, body, category, and level.
 */
export function getLearningActivityForLesson(
  book: Book,
  lesson?: Lesson,
  userLevel?: string
): LearningActivity {
  const catKey = resolveCategoryKey(book.category, book.subjectTag);
  const levelKey = resolveLevelKey(userLevel || book.level);
  const lessonTitle = lesson?.title || book.title || "Core Learning Module";
  const rawBody = (lesson?.body || book.description || "").trim().replace(/^[#\s=*-]+/, "");
  const bodyExcerpt = rawBody ? rawBody.slice(0, 160) : "";

  const displayLevel =
    levelKey === "JHS"
      ? "Level 1 (JHS / Foundation)"
      : levelKey === "SHS"
      ? "Level 2 (SHS / Intermediate)"
      : levelKey === "Tertiary"
      ? "Level 3 (Tertiary)"
      : "Level 4 (Professional)";

  // Check if instructor created a custom case study scenario via No-Code GUI
  if (book.customCaseStudy) {
    const c = book.customCaseStudy;
    return {
      categoryKey: catKey,
      categoryLabel: book.category || "Custom Course",
      topic: `${book.category || "Course"} — ${lessonTitle}`,
      levelLabel: displayLevel,
      caseIncidentName: c.caseIncidentName || `Case Incident: ${lessonTitle}`,
      theme: {
        primary: "#1E3A8A",
        badgeBg: "bg-blue-100 text-[#1E3A8A]",
        cardBg: "from-blue-50/60 via-card to-white",
        border: "border-blue-200",
      },
      challenge: {
        title: `Dipa Challenge: ${lessonTitle}`,
        scenario: bodyExcerpt ? `📌 Case Context ("${lessonTitle}"): ${c.challengeScenario}\n\n📖 Lesson Excerpt: "${bodyExcerpt}..."` : c.challengeScenario,
        question: c.challengeQuestion,
        hints: c.challengeHints || ["Recall key principles from the lesson text"],
      },
      applyIt: {
        title: `Apply It: ${lessonTitle} Diagnostic`,
        instruction: bodyExcerpt ? `${c.applyInstruction || "Examine the following case samples"} regarding "${lessonTitle}" ("${bodyExcerpt}..."):` : (c.applyInstruction || "Examine the following case samples:"),
        samples: c.samples || [],
        promptQuestion: c.applyPromptQuestion || "Which sample is correct and why?",
      },
    };
  }

  // Check curated registry match
  const fallbackKey = levelKey === "Professional" || levelKey === "Tertiary" ? "SHS" : "JHS";
  const curatedActivity =
    (CURATED_ACTIVITIES[catKey] && (CURATED_ACTIVITIES[catKey][levelKey] || CURATED_ACTIVITIES[catKey][fallbackKey])) || null;

  if (curatedActivity) {
    const groundedScenario = bodyExcerpt
      ? `${curatedActivity.challenge.scenario}\n\n📖 Lesson Excerpt ("${lessonTitle}"): "${bodyExcerpt}..."`
      : curatedActivity.challenge.scenario;

    const groundedInstruction = bodyExcerpt
      ? `${curatedActivity.applyIt.instruction} (Grounded in "${lessonTitle}"):`
      : curatedActivity.applyIt.instruction;

    return {
      ...curatedActivity,
      levelLabel: displayLevel,
      topic: `${curatedActivity.categoryLabel} (${displayLevel}) — ${lessonTitle}`,
      challenge: {
        ...curatedActivity.challenge,
        title: `Dipa Challenge: ${lessonTitle}`,
        scenario: groundedScenario,
      },
      applyIt: {
        ...curatedActivity.applyIt,
        title: `Apply It: ${lessonTitle} Case Diagnostic`,
        instruction: groundedInstruction,
      },
    };
  }

  // ---------------------------------------------------------------------------
  // DYNAMIC FALLBACK GENERATOR FOR CUSTOM / FUTURE UPLOADED MATERIALS
  // Grounded in Lesson Title, Category & Level
  // ---------------------------------------------------------------------------
  const themeMap: Record<string, LearningActivity["theme"]> = {
    ict: {
      primary: "#1E3A8A",
      badgeBg: "bg-blue-100 text-[#1E3A8A]",
      cardBg: "from-blue-50/60 via-card to-white",
      border: "border-blue-200",
    },
    leadership_governance: {
      primary: "#5B3E96",
      badgeBg: "bg-purple-100 text-[#5B3E96]",
      cardBg: "from-purple-50/60 via-card to-white",
      border: "border-purple-200",
    },
    law_ethics: {
      primary: "#0F172A",
      badgeBg: "bg-slate-200 text-slate-900",
      cardBg: "from-slate-50 via-card to-white",
      border: "border-slate-300",
    },
    entrepreneurship: {
      primary: "#D97706",
      badgeBg: "bg-amber-100 text-amber-900",
      cardBg: "from-amber-50/60 via-card to-white",
      border: "border-amber-200",
    },
    general: {
      primary: "#1E3A8A",
      badgeBg: "bg-blue-100 text-[#1E3A8A]",
      cardBg: "from-blue-50/50 via-card to-white",
      border: "border-blue-200",
    },
  };

  const selectedTheme = themeMap[catKey] || themeMap.general;

  let caseTitle = `Real Case Study: '${lessonTitle}' (${displayLevel})`;
  let scenarioPrompt = "";
  let challengeQuestion = "";
  let hintsList = [
    "Recall core principles from the lesson text",
    "Analyze real-world precedent actions",
    "Evaluate long-term ethical and operational consequences",
  ];

  if (catKey === "ict") {
    caseTitle = `Real Case Study: '${lessonTitle}' Digital Systems Incident (${displayLevel})`;
    scenarioPrompt = `📌 Real-Life Case Incident: While deploying systems for '${lessonTitle}', an unexpected security configuration fault occurred under ${displayLevel} operational constraints. Unverified procedures compromised user credential access.`;
    challengeQuestion = `Based strictly on what you learned in '${lessonTitle}' for ${displayLevel}, what technical verification steps and safety controls will you execute?`;
    hintsList = ["Check system access authentication", "Apply parameterized inputs & secure headers", "Perform out-of-band verification"];
  } else if (catKey === "leadership_governance") {
    caseTitle = `Real Case Study: '${lessonTitle}' Governance & Audit Incident (${displayLevel})`;
    scenarioPrompt = `📌 Real-Life Case Incident: In an organizational dispute involving '${lessonTitle}' (${displayLevel}), a leadership team faced severe public backlash when executive officers compromised rule enforcement to favor key allies.`;
    challengeQuestion = `What leadership decisions, transparent disclosures, and constitutional steps will you take to prevent institutional compromise?`;
    hintsList = ["Apply equal standards to all members", "Publish transparent audit findings", "Prioritize public accountability over popularity"];
  } else if (catKey === "law_ethics") {
    caseTitle = `Real Case Study: '${lessonTitle}' Statutory & Ethical Precedent (${displayLevel})`;
    scenarioPrompt = `📌 Real-Life Case Incident: Citing legal precedents in '${lessonTitle}' (${displayLevel}), an entity faced statutory fines after bypassing fair-use disclosures and data compliance rules to accelerate delivery.`;
    challengeQuestion = `What statutory rights, intellectual property rules, and ethical compliance steps will guide your resolution?`;
    hintsList = ["Verify statutory compliance guidelines", "Protect creator and user privacy rights", "Avoid legal liability and regulatory sanctions"];
  } else if (catKey === "entrepreneurship") {
    caseTitle = `Real Case Study: '${lessonTitle}' Venture Unit Economics & Pivot Case (${displayLevel})`;
    scenarioPrompt = `📌 Real-Life Case Incident: In a real-world venture case involving '${lessonTitle}' (${displayLevel}), an emerging enterprise faced severe cash burn when initial pricing failed to match customer purchasing power.`;
    challengeQuestion = `How will you analyze direct customer discovery data and restructure your unit economics to ensure long-term solvency?`;
    hintsList = ["Gather direct customer feedback data", "Calculate unit cost vs willingness to pay", "Pivot value proposition to achieve product-market fit"];
  } else {
    caseTitle = `Real Case Study: '${lessonTitle}' Field Incident (${displayLevel})`;
    scenarioPrompt = `📌 Real-Life Case Incident: During an operational case involving '${lessonTitle}' (${displayLevel}), an unexpected error occurred when unverified procedures were executed.`;
    challengeQuestion = `Based strictly on what you learned in '${lessonTitle}' (${displayLevel}), what specific action steps and safety protocols will you execute?`;
  }

  const groundedScenario = bodyExcerpt
    ? `${scenarioPrompt}\n\n📖 Lesson Excerpt ("${lessonTitle}"): "${bodyExcerpt}..."`
    : scenarioPrompt;

  return {
    categoryKey: catKey,
    categoryLabel: book.category || "General Studies",
    topic: `${book.category || "Learning Module"} (${displayLevel}) — ${lessonTitle}`,
    levelLabel: displayLevel,
    caseIncidentName: caseTitle,
    theme: selectedTheme,
    challenge: {
      title: `Dipa Challenge: ${lessonTitle}`,
      scenario: groundedScenario,
      question: challengeQuestion,
      hints: hintsList,
    },
    applyIt: {
      title: `Apply It: ${lessonTitle} Case Diagnostic`,
      instruction: `Examine three potential case responses regarding '${lessonTitle}'${bodyExcerpt ? ` ("${bodyExcerpt}...")` : ""}:`,
      samples: [
        {
          id: "s1",
          label: "Case Action A (Best Practice)",
          text: `Execute structured procedures established in real-world precedents for '${lessonTitle}' (${displayLevel}), verifying compliance and public accountability at each step.`,
          isTarget: true,
          cluesNote: "Aligns with legal, governance, and operational case study precedents.",
        },
        {
          id: "s2",
          label: "Case Action B (High-Risk Shortcut)",
          text: "Bypass verification and statutory compliance steps to complete the task quickly.",
        },
        {
          id: "s3",
          label: "Case Action C (Negligent Inaction)",
          text: "Ignore the operational fault and defer action until forced by public regulators.",
        },
      ],
      promptQuestion: `Examine the three case samples above regarding '${lessonTitle}'. Which action demonstrates sound real-world judgment according to '${lessonTitle}' precedents? Explain the red flags and risks in alternative choices.`,
    },
  };
}

/**
 * Generates dynamic, subject- and level-specific Think Deeper Socratic reflection prompts.
 */
export function getThinkDeeperPrompts(
  book: Book,
  lesson?: Lesson | { title?: string; body?: string },
  userLevel?: string
): ThinkDeeperPrompt[] {
  const catKey = resolveCategoryKey(book.category, book.subjectTag);
  const levelKey = resolveLevelKey(userLevel || book.level);
  const lessonTitle = lesson?.title || book.title || "Core Learning Module";
  const rawBody = (lesson?.body || "").trim().replace(/^[#\s=*-]+/, "");
  const bodyExcerpt = rawBody ? rawBody.slice(0, 150) : "";

  const displayLevel =
    levelKey === "JHS"
      ? "Level 1 (JHS / Foundation)"
      : levelKey === "SHS"
      ? "Level 2 (SHS / Intermediate)"
      : levelKey === "Tertiary"
      ? "Level 3 (Tertiary)"
      : "Level 4 (Professional)";

  if (catKey === "ict") {
    if (levelKey === "JHS") {
      return [
        {
          id: "ict_l1_q1",
          number: 1,
          label: "1. Practical Digital Setup & System Hygiene",
          question: `Based on '${lessonTitle}' for ${displayLevel}, how would you structure a safe, organized ICT workflow to prevent unauthorized file access or computer lab hardware damage?`,
          placeholder: "Describe your step-by-step ICT setup, file backup routine, and user permission policy...",
          contextHint: "Focus on level 1 computing fundamentals, safe passwords, and file organization.",
          levelLabel: displayLevel,
        },
        {
          id: "ict_l1_q2",
          number: 2,
          label: "2. Phishing & SMS Security Defense",
          question: `What SMS/MoMo phishing red flags or social engineering tactics should users watch out for when interacting with digital services mentioned in '${lessonTitle}'?`,
          placeholder: "Identify artificial urgency, suspicious bit.ly domain links, and PIN credential protection...",
          contextHint: "Relates to level 1 mobile security, SMS phishing, and safe link verification.",
          levelLabel: displayLevel,
        },
        {
          id: "ict_l1_q3",
          number: 3,
          label: "3. Tool Selection & System Maintenance",
          question: `When applying the concepts in '${lessonTitle}', what are the risks of using unverified software vs official system tools, and how do you handle unexpected system crashes?`,
          placeholder: "Explain your troubleshooting steps and software licensing choices...",
          contextHint: "Focuses on software verification, basic troubleshooting, and system maintenance.",
          levelLabel: displayLevel,
        },
      ];
    } else {
      return [
        {
          id: "ict_l2_q1",
          number: 1,
          label: "1. Network Architecture & System Design",
          question: `Applying '${lessonTitle}' for ${displayLevel}, how would you architect a secure local network and database schema to handle high-concurrency requests while preserving data integrity?`,
          placeholder: "Outline your database indexing, network subnetting, and authentication strategy...",
          contextHint: "Focuses on advanced ICT systems, database security, and network architecture.",
          levelLabel: displayLevel,
        },
        {
          id: "ict_l2_q2",
          number: 2,
          label: "2. Enterprise Breach & Statutory Compliance",
          question: `What emergency response protocols and statutory notifications under the Data Protection Act 2012 must be executed if a server running '${lessonTitle}' services experiences a data exposure?`,
          placeholder: "Detail your incident response, API key revocation, and Data Protection Commission disclosure steps...",
          contextHint: "Covers corporate Business Email Compromise, data privacy laws, and breach mitigation.",
          levelLabel: displayLevel,
        },
        {
          id: "ict_l2_q3",
          number: 3,
          label: "3. Optimization & Trade-Off Analysis",
          question: `What performance trade-offs exist between client-side rendering vs server-side processing for '${lessonTitle}', and how do you mitigate security bottlenecks?`,
          placeholder: "Analyze latency, server load, encryption overhead, and caching strategies...",
          contextHint: "Encourages deep technical reasoning about system scalability and security.",
          levelLabel: displayLevel,
        },
      ];
    }
  } else if (catKey === "law_ethics") {
    return [
      {
        id: "law_q1",
        number: 1,
        label: "1. Statutory Rights & Fair-Use Analysis",
        question: `Citing legal principles from '${lessonTitle}' (${displayLevel}), how do statutory rights (such as Copyright Act 690 or data privacy laws) protect creators and users in this scenario?`,
        placeholder: "Analyze fair-use exemptions, licensing requirements, and creator attribution...",
        contextHint: "Ground your answer in statutory laws and ethical rights.",
        levelLabel: displayLevel,
      },
      {
        id: "law_q2",
        number: 2,
        label: "2. Legal Liability & Contract Breach",
        question: `What legal liability or regulatory sanctions arise if an individual or institution violates the obligations outlined in '${lessonTitle}'?`,
        placeholder: "Identify breach of contract, statutory fines, and court injunction precedents...",
        contextHint: "Focus on legal remedies, regulatory compliance, and liability mitigation.",
        levelLabel: displayLevel,
      },
      {
        id: "law_q3",
        number: 3,
        label: "3. Ethical Dilemma & Conflict Resolution",
        question: `When public interest conflicts with private contractual demands regarding '${lessonTitle}', what ethical framework should guide a legal practitioner's ruling?`,
        placeholder: "Detail your constitutional reasoning, precedent evaluation, and ethical resolution...",
        contextHint: "Requires balancing legal precedents against public ethical duty.",
        levelLabel: displayLevel,
      },
    ];
  } else if (catKey === "leadership_governance") {
    return [
      {
        id: "lg_q1",
        number: 1,
        label: "1. Constitutional Integrity & Equal Rule",
        question: `Applying governance principles from '${lessonTitle}' (${displayLevel}), how do you uphold constitutional integrity when senior allies pressure you to bypass institutional rules?`,
        placeholder: "Explain your transparent ruling process and commitment to equal rule enforcement...",
        contextHint: "Focus on rule of law, institutional integrity, and leadership ethics.",
        levelLabel: displayLevel,
      },
      {
        id: "lg_q2",
        number: 2,
        label: "2. Financial Accountability & Audit Controls",
        question: `What internal audit procedures, dual-authorization controls, and public disclosures must be instituted to resolve financial shortfalls linked to '${lessonTitle}'?`,
        placeholder: "Detail your independent audit steps and public disclosure protocols...",
        contextHint: "Relates to public audit precedents, fiduciary duty, and transparency.",
        levelLabel: displayLevel,
      },
      {
        id: "lg_q3",
        number: 3,
        label: "3. Institutional Resilience & Stakeholder Trust",
        question: `How do you restore public trust and institutional stability after an executive crisis involving '${lessonTitle}'?`,
        placeholder: "Outline your stakeholder communication, policy reform, and accountability metrics...",
        contextHint: "Focuses on long-term institutional governance and stakeholder trust.",
        levelLabel: displayLevel,
      },
    ];
  } else if (catKey === "entrepreneurship") {
    return [
      {
        id: "ent_q1",
        number: 1,
        label: "1. Customer Discovery & Market Validation",
        question: `Using lean startup principles from '${lessonTitle}' (${displayLevel}), how would you conduct customer discovery to validate market willingness to pay before launching?`,
        placeholder: "Detail your customer interview questions, prototype testing, and pricing metrics...",
        contextHint: "Focus on data-driven customer discovery and value proposition fit.",
        levelLabel: displayLevel,
      },
      {
        id: "ent_q2",
        number: 2,
        label: "2. Cash Flow & Working Capital Solvency",
        question: `What cash flow management tools (e.g. PO financing, upfront deposits, Net-30 terms) would you deploy to prevent insolvency when scaling operations in '${lessonTitle}'?`,
        placeholder: "Explain how you align cash inflows with supplier payment deadlines...",
        contextHint: "Covers unit economics, working capital management, and insolvency risk.",
        levelLabel: displayLevel,
      },
      {
        id: "ent_q3",
        number: 3,
        label: "3. Strategic Pivot & Unit Economics",
        question: `When key metrics reveal low customer retention for '${lessonTitle}' services, what exact data indicators would trigger a strategic pivot?`,
        placeholder: "Analyze cost per acquisition, customer lifetime value, and model pivot steps...",
        contextHint: "Focuses on strategic decision making and lean startup agility.",
        levelLabel: displayLevel,
      },
    ];
  } else {
    return [
      {
        id: "gen_q1",
        number: 1,
        label: "1. Practical Application & Core Synthesis",
        question: `Reflecting on '${lessonTitle}' (${displayLevel}), how can the core concepts be applied to solve an operational or academic challenge in your community?`,
        placeholder: "Detail your practical solution, step-by-step implementation, and expected impact...",
        contextHint: "Synthesize the main lesson concepts into a real-world action plan.",
        levelLabel: displayLevel,
      },
      {
        id: "gen_q2",
        number: 2,
        label: "2. Critical Assumptions & Edge Cases",
        question: `What underlying assumptions does '${lessonTitle}' make, and what potential bottlenecks or edge cases could happen when putting these ideas into practice?`,
        placeholder: "Identify hidden assumptions, technical or social edge cases, and fallback solutions...",
        contextHint: "Examine risks, assumptions, and edge-case scenarios.",
        levelLabel: displayLevel,
      },
      {
        id: "gen_q3",
        number: 3,
        label: "3. Ethics, Accountability & Long-Term Impact",
        question: `What ethical responsibilities and accountability measures should guide individuals applying the material in '${lessonTitle}'?`,
        placeholder: "Discuss ethical safeguards, peer accountability, and long-term societal impact...",
        contextHint: "Focus on ethical considerations and long-term responsibility.",
        levelLabel: displayLevel,
      },
    ];
  }
}
