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
  theme: {
    primary: string; // e.g. "#5B3E96" or "emerald-700"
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

/** Pre-populated subject-specific activities */
const CURATED_ACTIVITIES: Record<string, Record<string, LearningActivity>> = {
  // ---------------------------------------------------------------------------
  // 1. LEADERSHIP & GOVERNANCE (L&G)
  // ---------------------------------------------------------------------------
  leadership_governance: {
    JHS: {
      categoryKey: "leadership_governance",
      categoryLabel: "Leadership & Governance",
      topic: "Prefect Integrity & Team Accountability",
      levelLabel: "JHS Level",
      theme: {
        primary: "#5B3E96",
        badgeBg: "bg-purple-100 text-[#5B3E96]",
        cardBg: "from-purple-50/60 via-card to-white",
        border: "border-purple-200",
      },
      challenge: {
        title: "Dipa Challenge: The Prefect's Integrity Dilemma",
        scenario:
          "You are appointed Senior House Prefect. During inspection, your closest friend violates house rules by bringing prohibited items. They beg you to leave their name off the punishment list so they don't miss the inter-school sports tournament.",
        question:
          "What decision do you make as a leader to balance personal empathy, fairness to other students, and institutional integrity?",
        hints: [
          "Apply equal standards to all students",
          "Explain decisions transparently without malice",
          "Demonstrate accountability over favoritism",
        ],
      },
      applyIt: {
        title: "Apply It: Leadership Decision Case Analysis",
        instruction: "Examine three leadership approaches taken by student leaders facing rule violations:",
        samples: [
          {
            id: "l1",
            label: "Leader Action A (Favoritism)",
            text: "Quietly remove the friend's name from the report while punishing other students for the exact same offense.",
          },
          {
            id: "l2",
            label: "Leader Action B (Fair Governance)",
            text: "Report the infraction objectively according to school guidelines, while holding a private conversation with the friend to explain why rules must apply equally to protect community trust.",
            isTarget: true,
            cluesNote: "Demonstrates integrity, transparent rule enforcement, and constructive personal leadership.",
          },
          {
            id: "l3",
            label: "Leader Action C (Harsh Dictatorship)",
            text: "Publicly humiliate the friend in front of the entire assembly to prove you don't show favor.",
          },
        ],
        promptQuestion:
          "Which leader action demonstrates effective, ethical governance? Explain the leadership clues and consequences of the other choices.",
      },
    },
    SHS: {
      categoryKey: "leadership_governance",
      categoryLabel: "Leadership & Governance",
      topic: "Public Accountability & Resource Allocation",
      levelLabel: "SHS / Tertiary Level",
      theme: {
        primary: "#1E293B",
        badgeBg: "bg-slate-200 text-slate-800",
        cardBg: "from-slate-50/80 via-card to-white",
        border: "border-slate-300",
      },
      challenge: {
        title: "Dipa Challenge: Student Council Budget Shortfall",
        scenario:
          "As President of the Student Representative Council (SRC), you discover an unapproved financial deficit in the event account. A council executive suggests covering up the discrepancy until after elections.",
        question:
          "What governance disclosure protocols and corrective actions must you execute immediately?",
        hints: [
          "Mandate an immediate financial audit",
          "Disclose findings transparently to stakeholders",
          "Establish preventative internal controls",
        ],
      },
      applyIt: {
        title: "Apply It: Governance Transparency Diagnostic",
        instruction: "Examine three administrative responses to organizational audit findings:",
        samples: [
          {
            id: "g1",
            label: "Policy Response A",
            text: "Publish full audited financial receipts, disclose the deficit root cause, and present a restructured budget plan to the assembly.",
            isTarget: true,
            cluesNote: "Meets public accountability standards, restores stakeholder trust, and institutes checks and balances.",
          },
          {
            id: "g2",
            label: "Policy Response B",
            text: "Alter transaction dates on financial logs to make the deficit appear in the next administration's cycle.",
          },
          {
            id: "g3",
            label: "Policy Response C",
            text: "Blame previous council executives without providing documented financial evidence or audit logs.",
          },
        ],
        promptQuestion:
          "Identify which policy response fulfills democratic governance and public trust. Explain the clues that expose corrupt practices in the alternative samples.",
      },
    },
  },

  // ---------------------------------------------------------------------------
  // 2. LAW & ETHICS
  // ---------------------------------------------------------------------------
  law_ethics: {
    JHS: {
      categoryKey: "law_ethics",
      categoryLabel: "Law & Ethics",
      topic: "Intellectual Property & Plagiarism",
      levelLabel: "JHS Level",
      theme: {
        primary: "#1E3A8A",
        badgeBg: "bg-blue-100 text-blue-900",
        cardBg: "from-blue-50/60 via-card to-white",
        border: "border-blue-200",
      },
      challenge: {
        title: "Dipa Challenge: The Copy-Paste Assignment Dilemma",
        scenario:
          "While researching a science essay, you find a well-written online article. A classmate suggests copying paragraphs directly into your project without quotation marks or author credits because 'no one will notice.'",
        question:
          "What legal and ethical principles regarding intellectual property will guide your decision?",
        hints: [
          "Respect original creator rights",
          "Use proper citations and references",
          "Understand plagiarism consequences",
        ],
      },
      applyIt: {
        title: "Apply It: Academic Ethics Inspection",
        instruction: "Examine three student research submissions:",
        samples: [
          {
            id: "e1",
            label: "Submission A",
            text: "Copied 3 full pages verbatim from a blog, changing only 2 words, with no author attribution.",
          },
          {
            id: "e2",
            label: "Submission B",
            text: "Paraphrased key findings in original words, enclosed direct quotes in quotation marks, and cited the author and source URL in references.",
            isTarget: true,
            cluesNote: "Adheres to copyright fair use, ethical citation standards, and academic honesty.",
          },
          {
            id: "e3",
            label: "Submission C",
            text: "Submitted a paper written entirely by another student from last year under a new name.",
          },
        ],
        promptQuestion:
          "Which submission upholds intellectual property laws and academic ethics? Explain the legal and moral violations in the improper samples.",
      },
    },
    SHS: {
      categoryKey: "law_ethics",
      categoryLabel: "Law & Ethics",
      topic: "Contractual Obligations & Duty of Care",
      levelLabel: "SHS / Tertiary Level",
      theme: {
        primary: "#0F172A",
        badgeBg: "bg-slate-100 text-slate-900",
        cardBg: "from-slate-50 via-card to-white",
        border: "border-slate-300",
      },
      challenge: {
        title: "Dipa Challenge: The Freelance Contract Breach",
        scenario:
          "A freelance web developer signs a written contract to deliver a school portal by Friday. On Thursday night, they demand double payment before releasing access keys, threatening to delete the project.",
        question:
          "What legal remedies, contract terms, and ethical duties of care apply to resolve this dispute?",
        hints: [
          "Review offer, acceptance, and consideration",
          "Assess breach of contract remedies",
          "Document communications for legal enforcement",
        ],
      },
      applyIt: {
        title: "Apply It: Contract & Ethics Diagnostic",
        instruction: "Analyze three business agreement scenarios:",
        samples: [
          {
            id: "c1",
            label: "Scenario A",
            text: "Party A unilaterally alters agreed terms mid-project and withholds deliverables to extort additional funds.",
          },
          {
            id: "c2",
            label: "Scenario B",
            text: "Both parties sign a clear scope document with milestone payments; deliverables are tested against agreed specifications prior to final release.",
            isTarget: true,
            cluesNote: "Legally enforceable contract with mutual assent, clear terms, and ethical execution.",
          },
          {
            id: "c3",
            label: "Scenario C",
            text: "Verbal agreement with vague deadlines where one party refuses to pay after work is completed.",
          },
        ],
        promptQuestion:
          "Identify which scenario meets legal contract standards. Detail the clues that constitute breach of contract and extortion in Scenario A.",
      },
    },
  },

  // ---------------------------------------------------------------------------
  // 3. ENTREPRENEURSHIP & BUSINESS
  // ---------------------------------------------------------------------------
  entrepreneurship: {
    JHS: {
      categoryKey: "entrepreneurship",
      categoryLabel: "Entrepreneurship & Business",
      topic: "Customer Discovery & Market Validation",
      levelLabel: "JHS Level",
      theme: {
        primary: "#D97706",
        badgeBg: "bg-amber-100 text-amber-900",
        cardBg: "from-amber-50/60 via-card to-white",
        border: "border-amber-200",
      },
      challenge: {
        title: "Dipa Challenge: The Unsold Product Dilemma",
        scenario:
          "You launch a school snack delivery service selling homemade hibiscus juice (Sobolo). After Day 1, 80% of your stock remains unsold because students complain the price is too high and it lacks sugar.",
        question:
          "Instead of giving up, what customer discovery steps will you take to adjust your product and pricing?",
        hints: [
          "Gather direct customer feedback data",
          "Calculate unit cost vs student budget",
          "Pivot recipe and packaging based on demand",
        ],
      },
      applyIt: {
        title: "Apply It: Market Feedback Diagnostic",
        instruction: "Examine three entrepreneur responses to low initial sales:",
        samples: [
          {
            id: "b1",
            label: "Response A",
            text: "Blame the students for not buying, keep prices high, and buy double inventory for Day 2.",
          },
          {
            id: "b2",
            label: "Response B",
            text: "Conduct a quick 5-question survey, adjust sweetening to customer preference, reduce bottle size slightly to offer a lower budget price point.",
            isTarget: true,
            cluesNote: "Customer-centric product iteration, unit-economic pricing adjustment, and agile testing.",
          },
          {
            id: "b3",
            label: "Response C",
            text: "Immediately shut down the business without analyzing why sales failed.",
          },
        ],
        promptQuestion:
          "Which response demonstrates sound entrepreneurial problem-solving? Explain the business clues and unit-economic principles involved.",
      },
    },
    SHS: {
      categoryKey: "entrepreneurship",
      categoryLabel: "Entrepreneurship & Business",
      topic: "Cash Flow & Unit Economics",
      levelLabel: "SHS / Tertiary Level",
      theme: {
        primary: "#059669",
        badgeBg: "bg-emerald-100 text-emerald-900",
        cardBg: "from-emerald-50/60 via-card to-white",
        border: "border-emerald-200",
      },
      challenge: {
        title: "Dipa Challenge: The Growing Business Cash Crunch",
        scenario:
          "Your student printing service generates GH₵ 5,000 in monthly sales, but at month end, you cannot pay paper suppliers because client payments are delayed by 60 days while supplier bills are due in 7 days.",
        question:
          "What cash flow management and working capital adjustments must you institute to prevent bankruptcy?",
        hints: [
          "Institute upfront deposits for orders",
          "Negotiate payment terms with suppliers",
          "Separate cash flow from accounting profit",
        ],
      },
      applyIt: {
        title: "Apply It: Financial Model Diagnostic",
        instruction: "Examine three cash flow management strategies:",
        samples: [
          {
            id: "f1",
            label: "Strategy A",
            text: "Require 50% advance deposit from clients on large jobs, offer a 5% discount for prompt payments, and maintain a 30-day cash reserve buffer.",
            isTarget: true,
            cluesNote: "Positive operating cash flow, working capital protection, and credit risk mitigation.",
          },
          {
            id: "f2",
            label: "Strategy B",
            text: "Take out high-interest personal loans to pay suppliers without changing client credit terms.",
          },
          {
            id: "f3",
            label: "Strategy C",
            text: "Offer credit to all customers without credit checks or follow-up invoicing systems.",
          },
        ],
        promptQuestion:
          "Identify which strategy secures long-term financial viability. Detail the working capital red flags in the ineffective samples.",
      },
    },
  },

  // ---------------------------------------------------------------------------
  // 4. ICT & COMPUTING (Preserved & Enhanced)
  // ---------------------------------------------------------------------------
  ict: {
    JHS: {
      categoryKey: "ict",
      categoryLabel: "ICT & Computing",
      topic: "Cybersecurity & Phishing",
      levelLabel: "JHS Level",
      theme: {
        primary: "#059669",
        badgeBg: "bg-emerald-100 text-emerald-800",
        cardBg: "from-emerald-50/50 via-card to-white",
        border: "border-emerald-200",
      },
      challenge: {
        title: "Dipa Challenge: The Urgent Account Alert",
        scenario:
          "You receive a text message saying your school portal account will be permanently deleted in 10 minutes unless you click a link immediately and re-enter your password.",
        question: "What would you do, and why should you NOT click the link?",
        hints: ["Check for artificial urgency", "Look at the sender's URL", "Verify with school admin"],
      },
      applyIt: {
        title: "Apply It: Inspecting Message Clues",
        instruction: "Examine three sample messages received by students:",
        samples: [
          {
            id: "m1",
            label: "Sample A (SMS)",
            text: "Dear Student, your term report is available on the official school portal at https://portal.ashesi.edu.gh/reports",
          },
          {
            id: "m2",
            label: "Sample B (SMS)",
            text: "URGENT ACTION REQUIRED!! Your school account will be deleted in 10 mins. Click http://bit.ly/login-verify-account-school NOW to keep your files!",
            isTarget: true,
            cluesNote: "Artificial 10-minute threat urgency, shortened bit.ly URL, non-official domain.",
          },
          {
            id: "m3",
            label: "Sample C (Email)",
            text: "Reminder from ICT Lab: Computer Science practical exam starts tomorrow at 10:00 AM in Lab 2.",
          },
        ],
        promptQuestion:
          "Examine these three sample messages and identify which one is most likely to be phishing. Explain the specific clues (URL, urgency, domain) that made you suspicious.",
      },
    },
    SHS: {
      categoryKey: "ict",
      categoryLabel: "ICT & Computing",
      topic: "Cybersecurity — Spear Phishing & Wire Fraud",
      levelLabel: "SHS / Tertiary Level",
      theme: {
        primary: "#047857",
        badgeBg: "bg-emerald-100 text-emerald-900",
        cardBg: "from-emerald-50/60 via-card to-white",
        border: "border-emerald-300",
      },
      challenge: {
        title: "Dipa Challenge: Vendor Payment Anomaly",
        scenario:
          "You are interning at an IT office. A finance manager receives an email claiming a hardware vendor changed bank accounts and demands immediate wire payment for Invoice #9021.",
        question: "What organizational verification protocols must you mandate before transferring funds?",
        hints: ["Out-of-band phone verification", "Domain & SPF header check", "Dual-approval policy"],
      },
      applyIt: {
        title: "Apply It: Fraudulent Invoice Diagnostic",
        instruction: "Examine three corporate invoice notifications:",
        samples: [
          {
            id: "i1",
            label: "Sample A",
            text: "Signed PDF invoice from vendor domain @acmecorp.com matching Purchase Order #PO-4402.",
          },
          {
            id: "i2",
            label: "Sample B",
            text: "Plaintext email from @acme-corp-billing.net: 'Our bank changed. Wire funds for Invoice #9021 to Account #99211 immediately to avoid late penalties.'",
            isTarget: true,
            cluesNote: "Hyphenated fake domain (@acme-corp-billing.net), unannounced bank change, aggressive penalty threat.",
          },
          {
            id: "i3",
            label: "Sample C",
            text: "Automated payment receipt generated via official payment gateway https://payments.acmecorp.com/receipt/9021.",
          },
        ],
        promptQuestion:
          "Identify which sample represents wire-fraud phishing and detail the 3 red flags (domain spoofing, sudden account switch, artificial deadline).",
      },
    },
  },
};

/** Normalizes category string to canonical registry key */
export function resolveCategoryKey(cat?: string, tag?: string): string {
  const c = (cat || "").toLowerCase();
  const t = (tag || "").toLowerCase();

  if (c.includes("leader") || c.includes("govern") || c.includes("l&g") || t.includes("leadership")) {
    return "leadership_governance";
  }
  if (c.includes("law") || c.includes("ethic") || t.includes("ethics")) {
    return "law_ethics";
  }
  if (c.includes("entrepreneur") || c.includes("business") || c.includes("market") || t.includes("startup")) {
    return "entrepreneurship";
  }
  if (c.includes("ict") || c.includes("comput") || c.includes("tech") || c.includes("code") || c.includes("cyber")) {
    return "ict";
  }
  return "general";
}

/**
 * Returns a subject- and level-appropriate Learning Activity (Dipa Challenge & Apply It pair)
 * grounded strictly in the lesson title, body, and category.
 */
export function getLearningActivityForLesson(
  book: Book,
  lesson?: Lesson,
  userLevel?: string
): LearningActivity {
  const catKey = resolveCategoryKey(book.category, book.subjectTag);
  const rawLevel = userLevel || book.level || "JHS";
  const levelStr = rawLevel.toLowerCase();
  const isSHSorHigher = levelStr.includes("shs") || levelStr.includes("tert") || levelStr.includes("prof");
  const subLevelKey = isSHSorHigher ? "SHS" : "JHS";

  // Check curated registry match
  if (CURATED_ACTIVITIES[catKey] && CURATED_ACTIVITIES[catKey][subLevelKey]) {
    const activity = CURATED_ACTIVITIES[catKey][subLevelKey];
    // Custom title overlay if lesson provided
    if (lesson?.title) {
      return {
        ...activity,
        topic: `${activity.categoryLabel} — ${lesson.title}`,
      };
    }
    return activity;
  }

  // ---------------------------------------------------------------------------
  // DYNAMIC FALLBACK GENERATOR FOR CUSTOM / FUTURE UPLOADED MATERIALS
  // ---------------------------------------------------------------------------
  const lessonTitle = lesson?.title || book.title || "Core Learning Module";
  const displayLevel = isSHSorHigher ? "SHS / Advanced Level" : "JHS Level";

  const themeMap: Record<string, LearningActivity["theme"]> = {
    leadership_governance: {
      primary: "#5B3E96",
      badgeBg: "bg-purple-100 text-[#5B3E96]",
      cardBg: "from-purple-50/60 via-card to-white",
      border: "border-purple-200",
    },
    law_ethics: {
      primary: "#1E3A8A",
      badgeBg: "bg-blue-100 text-blue-900",
      cardBg: "from-blue-50/60 via-card to-white",
      border: "border-blue-200",
    },
    entrepreneurship: {
      primary: "#D97706",
      badgeBg: "bg-amber-100 text-amber-900",
      cardBg: "from-amber-50/60 via-card to-white",
      border: "border-amber-200",
    },
    ict: {
      primary: "#059669",
      badgeBg: "bg-emerald-100 text-emerald-800",
      cardBg: "from-emerald-50/50 via-card to-white",
      border: "border-emerald-200",
    },
    general: {
      primary: "#5B3E96",
      badgeBg: "bg-purple-100 text-[#5B3E96]",
      cardBg: "from-purple-50/50 via-card to-white",
      border: "border-purple-200",
    },
  };

  const selectedTheme = themeMap[catKey] || themeMap.general;

  // Category specific challenge prompt framing
  let scenarioPrompt = "";
  let challengeQuestion = "";
  let hintsList = [
    "Recall core principles from the lesson text",
    "Identify step-by-step resolution actions",
    "Evaluate long-term consequences and ethics",
  ];

  if (catKey === "leadership_governance") {
    scenarioPrompt = `You are leading a team during a critical project based on '${lessonTitle}'. A major conflict arises between team members regarding workload and responsibility, threatening team unity.`;
    challengeQuestion = `What leadership decisions and communication steps will you take to resolve this dilemma while maintaining integrity and team trust?`;
    hintsList = ["Demonstrate empathetic communication", "Enforce transparent rules fairly", "Prioritize group accountability"];
  } else if (catKey === "law_ethics") {
    scenarioPrompt = `During a practical situation involving '${lessonTitle}', an individual proposes bypassing regulatory guidelines or fair-use rules to speed up completion.`;
    challengeQuestion = `What legal rights, ethical responsibilities, and compliance actions will guide your decision?`;
    hintsList = ["Consult statutory guidelines", "Protect victim & creator rights", "Avoid legal liabilities"];
  } else if (catKey === "entrepreneurship") {
    scenarioPrompt = `You launch a new product initiative based on '${lessonTitle}'. Initial customer adoption is slow and production costs exceed your budget.`;
    challengeQuestion = `How will you analyze customer feedback data and restructure your unit economics to achieve business sustainability?`;
    hintsList = ["Gather direct customer feedback", "Analyze cash flow vs revenue", "Iterate product features quickly"];
  } else {
    scenarioPrompt = `You are applying the concepts from '${lessonTitle}' in your school or work environment. An unexpected situation occurs: a team member asks how to proceed safely without breaking system guidelines.`;
    challengeQuestion = `Based strictly on what you learned in '${lessonTitle}', what specific action steps will you take to solve this situation?`;
  }

  return {
    categoryKey: catKey,
    categoryLabel: book.category || "General Studies",
    topic: `${book.category || "Learning Module"} — ${lessonTitle}`,
    levelLabel: displayLevel,
    theme: selectedTheme,
    challenge: {
      title: `Dipa Challenge: ${lessonTitle} Scenario`,
      scenario: scenarioPrompt,
      question: challengeQuestion,
      hints: hintsList,
    },
    applyIt: {
      title: `Apply It: Case & Sample Analysis`,
      instruction: `Examine three potential approaches/samples regarding '${lessonTitle}':`,
      samples: [
        {
          id: "s1",
          label: "Sample A (Standard Practice)",
          text: `Apply structured methods outlined in '${lessonTitle}', documenting decisions and verifying compliance at each milestone.`,
          isTarget: true,
          cluesNote: "Demonstrates correct application of core lesson principles and ethical standards.",
        },
        {
          id: "s2",
          label: "Sample B (Shortcut Approach)",
          text: "Bypass verification steps and standard protocols to complete the work quickly.",
        },
        {
          id: "s3",
          label: "Sample C (Unverified Source)",
          text: "Rely on unverified third-party advice that ignores local regulatory or safety rules.",
        },
      ],
      promptQuestion: `Examine the three samples above. Which approach is correct according to '${lessonTitle}'? Explain the specific clues and risks associated with the wrong choices.`,
    },
  };
}
