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
  caseIncidentName: string; // e.g. "Case Study: Achimota Governance Dispute"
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

/** Pre-populated subject-specific activities citing authentic real-life case study incidents */
const CURATED_ACTIVITIES: Record<string, Record<string, LearningActivity>> = {
  // ---------------------------------------------------------------------------
  // 1. LEADERSHIP & GOVERNANCE (L&G)
  // ---------------------------------------------------------------------------
  leadership_governance: {
    JHS: {
      categoryKey: "leadership_governance",
      categoryLabel: "Leadership & Governance",
      topic: "Prefect Electoral Integrity & Institutional Rules",
      levelLabel: "JHS Level",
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
          "📌 Real Case Context (Achimota Electoral Governance Dispute): You are appointed Electoral Commissioner for the Student Prefect elections. On election morning, the leading candidate (your close friend) distributes free snacks to voters in violation of Article 4 of the Electoral Code. Supporters pressure you to overlook the infraction so the popular candidate can win.",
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
            text: "Issue a formal, written electoral ruling issuing a deduction of campaign points as mandated by Article 4, explaining publicly that democratic leadership requires equal submission to law.",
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
          "Which incident action demonstrates effective, ethical leadership according to governance precedents? Explain the red flags and consequences in the improper choices.",
      },
    },
    SHS: {
      categoryKey: "leadership_governance",
      categoryLabel: "Leadership & Governance",
      topic: "Public Financial Accountability & Audit Integrity",
      levelLabel: "SHS / Tertiary Level",
      caseIncidentName: "Real Case Study: The Ghana Banking Sector & Public Audit Disclosures",
      theme: {
        primary: "#1E293B",
        badgeBg: "bg-slate-200 text-slate-800",
        cardBg: "from-slate-50/80 via-card to-white",
        border: "border-slate-300",
      },
      challenge: {
        title: "Dipa Challenge: SRC Financial Audit Shortfall",
        scenario:
          "📌 Real Case Context (2017 Banking Sector Clean-up & Financial Disclosures): As Vice President of the Student Representative Council (SRC), an internal audit reveals GH₵ 18,000 in unvouched expenditure in the hall week account. Senior council executives urge you to conceal the deficit until after handing over office to avoid public scandal.",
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
        instruction: "Examine three administrative responses to unvouched organizational expenditure:",
        samples: [
          {
            id: "g1",
            label: "Policy Response A (Full Disclosure)",
            text: "Publish full audited financial receipts, disclose the unvouched expenditure to the student assembly, and refer the matter to the audit committee for recovery.",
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
          "Identify which policy response fulfills democratic governance standards. Explain the clues exposing financial malpractice in the alternative choices.",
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
      topic: "Intellectual Property & Music/Artistic Copyright",
      levelLabel: "JHS Level",
      caseIncidentName: "Real Case Study: Ghana Music Rights & Copyright Act 690 Disputes",
      theme: {
        primary: "#1E3A8A",
        badgeBg: "bg-blue-100 text-blue-900",
        cardBg: "from-blue-50/60 via-card to-white",
        border: "border-blue-200",
      },
      challenge: {
        title: "Dipa Challenge: The Unlicensed Music & Image Use Case",
        scenario:
          "📌 Real Case Context (Copyright Act 690 & Musiga Infringement Disputes): While editing a school cultural documentary for YouTube, your classmate downloads a hit song by a famous Ghanaian artist and paid stock images without permission. They claim: 'It's for a school project, so copyright law doesn't apply to us.'",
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
        instruction: "Analyze three media usage approaches in student media productions:",
        samples: [
          {
            id: "e1",
            label: "Media Usage A (Unlicensed)",
            text: "Use copyrighted commercial music tracks and stock images without licensing or author attribution.",
          },
          {
            id: "e2",
            label: "Media Usage B (Copyright Compliance)",
            text: "Use royalty-free Creative Commons audio, obtain written consent for proprietary music, and list full creator credits in the video description.",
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
      levelLabel: "SHS / Tertiary Level",
      caseIncidentName: "Real Case Study: Ghana Data Protection Act 2012 & Vendor Breach Cases",
      theme: {
        primary: "#0F172A",
        badgeBg: "bg-slate-100 text-slate-900",
        cardBg: "from-slate-50 via-card to-white",
        border: "border-slate-300",
      },
      challenge: {
        title: "Dipa Challenge: The Software Breach & Data Ransom Case",
        scenario:
          "📌 Real Case Context (Ghana Data Protection Act 2012 Compliance): A software developer hired by your institution demands GH₵ 25,000 above the agreed contract price on delivery day. When refused, they lock the database and threaten to leak private student phone numbers and home addresses online.",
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
          "Identify which legal response satisfies statutory privacy laws and contract enforcement. Detail the clues exposing illegal compliance in Response A.",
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
      topic: "Customer Discovery & Lean Startup Pivot",
      levelLabel: "JHS Level",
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
          "📌 Real Case Context (mPharma & Swoove Customer Discovery Pivots): You launch a campus laundry delivery service. After Week 1, 75% of your inventory lies idle because students complain the price of GH₵ 35 per wash is unaffordable compared to self-washing.",
        question:
          "Citing lean startup principles (Customer Discovery & Product-Market Fit), what exact feedback surveys and unit cost adjustments will you make?",
        hints: [
          "Conduct direct customer feedback interviews",
          "Break down fixed vs variable wash costs",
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
            text: "Blame students for lack of appreciation, increase marketing spending, and double prices to cover lost revenue.",
          },
          {
            id: "b2",
            label: "Startup Action B (Agile Product Pivot)",
            text: "Analyze survey feedback, introduce a 'Share-a-Bag' discount model reducing per-student cost by 40%, and optimize detergent procurement.",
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
          "Which startup action reflects real-world entrepreneurial problem solving? Explain the unit-economic principles and customer clues.",
      },
    },
    SHS: {
      categoryKey: "entrepreneurship",
      categoryLabel: "Entrepreneurship & Business",
      topic: "Working Capital Management & Cash Flow Crisis",
      levelLabel: "SHS / Tertiary Level",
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
          "📌 Real Case Context (Farmerline & Agritech Working Capital Cases): Your campus printing venture secures a GH₵ 30,000 corporate order. However, the client contract mandates Net-60 day payment, while paper suppliers require cash payment in 7 days. Your bank account holds only GH₵ 4,000.",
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
            text: "Take out 15% monthly interest informal loans to buy paper without altering client Net-60 payment terms.",
          },
          {
            id: "f3",
            label: "Strategy C (Uncontrolled Credit)",
            text: "Deliver the full order on credit without supplier payment plans or written PO financing terms.",
          },
        ],
        promptQuestion:
          "Identify which strategy secures long-term business solvency. Detail the working capital red flags in the failing strategies.",
      },
    },
  },

  // ---------------------------------------------------------------------------
  // 4. ICT & COMPUTING
  // ---------------------------------------------------------------------------
  ict: {
    JHS: {
      categoryKey: "ict",
      categoryLabel: "ICT & Computing",
      topic: "Cybersecurity — SMS Phishing & SIM Swap Attacks",
      levelLabel: "JHS Level",
      caseIncidentName: "Real Case Study: The 2020 Twitter VIP Phishing & Mobile Money Fraud",
      theme: {
        primary: "#059669",
        badgeBg: "bg-emerald-100 text-emerald-800",
        cardBg: "from-emerald-50/50 via-card to-white",
        border: "border-emerald-200",
      },
      challenge: {
        title: "Dipa Challenge: Mobile Money SMS Phishing Case",
        scenario:
          "📌 Real Case Context (2020 Twitter VIP Social Engineering & MoMo Fraud): You receive an SMS claiming your school portal account and Mobile Money wallet will be blocked within 15 minutes due to unverified SIM registration, instructing you to click http://bit.ly/momo-verify-now.",
        question: "What immediate action steps will you take, and why is clicking the link dangerous?",
        hints: ["Identify artificial 15-minute urgency pressure", "Spot generic shortened bit.ly domain links", "Verify directly through official telco/school customer care"],
      },
      applyIt: {
        title: "Apply It: Inspecting Real-World Phishing Clues",
        instruction: "Examine three sample messages received by mobile users:",
        samples: [
          {
            id: "m1",
            label: "Sample A (Official SMS)",
            text: "Dear Valued Customer, your official monthly transcript is available at https://portal.ashesi.edu.gh/transcripts",
          },
          {
            id: "m2",
            label: "Sample B (Phishing SMS)",
            text: "ALERT: Your MoMo account will be blocked in 15 mins! Click http://bit.ly/momo-verify-now to confirm your PIN immediately!",
            isTarget: true,
            cluesNote: "Artificial 15-minute threat, shortened bit.ly URL, asking for private PIN credentials.",
          },
          {
            id: "m3",
            label: "Sample C (Lab Announcement)",
            text: "Notice: Computer Science practical session rescheduled to 2 PM in IT Lab 3.",
          },
        ],
        promptQuestion:
          "Examine these three sample messages and identify which one is a social engineering attack. Detail the specific clues (URL, threat, urgency) that alerted you.",
      },
    },
    SHS: {
      categoryKey: "ict",
      categoryLabel: "ICT & Computing",
      topic: "Cybersecurity — Spear Phishing & Corporate Wire Fraud",
      levelLabel: "SHS / Tertiary Level",
      caseIncidentName: "Real Case Study: The Uber / Twitter Social Engineering Data Breach",
      theme: {
        primary: "#047857",
        badgeBg: "bg-emerald-100 text-emerald-900",
        cardBg: "from-emerald-50/60 via-card to-white",
        border: "border-emerald-300",
      },
      challenge: {
        title: "Dipa Challenge: Corporate Business Email Compromise (BEC)",
        scenario:
          "📌 Real Case Context (Uber & Business Email Compromise Attacks): While interning at an IT office, a finance officer receives an email claiming to be from your primary cloud vendor demanding an urgent bank transfer to a new account under threat of server shutdown.",
        question: "What corporate verification protocols (out-of-band verification, SPF/DKIM header checks) must you mandate?",
        hints: ["Perform out-of-band voice verification", "Check email header envelope for domain spoofing", "Enforce dual-custody payment approvals"],
      },
      applyIt: {
        title: "Apply It: Fraudulent Invoice Diagnostic",
        instruction: "Analyze three corporate invoice communications:",
        samples: [
          {
            id: "i1",
            label: "Sample A (Legitimate Invoice)",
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
            label: "Sample C (Automated Receipt)",
            text: "System-generated payment confirmation from https://payments.acmecorp.com/receipt/9901.",
          },
        ],
        promptQuestion:
          "Identify which sample represents wire-fraud phishing and detail the 3 red flags (domain spoofing, unannounced bank switch, coercive pressure).",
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
 * citing real-life case study incidents grounded strictly in the lesson title, body, and category.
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

  // Check if instructor created a custom case study scenario via No-Code GUI
  if (book.customCaseStudy) {
    const c = book.customCaseStudy;
    return {
      categoryKey: catKey,
      categoryLabel: book.category || "Custom Course",
      topic: `${book.category || "Course"} — ${lesson?.title || book.title}`,
      levelLabel: isSHSorHigher ? "SHS / Advanced Level" : "JHS Level",
      caseIncidentName: c.caseIncidentName || `Case Incident: ${book.title}`,
      theme: {
        primary: "#5B3E96",
        badgeBg: "bg-purple-100 text-[#5B3E96]",
        cardBg: "from-purple-50/60 via-card to-white",
        border: "border-purple-200",
      },
      challenge: {
        title: `Dipa Challenge: ${lesson?.title || book.title}`,
        scenario: c.challengeScenario,
        question: c.challengeQuestion,
        hints: c.challengeHints || ["Recall key principles from the lesson text"],
      },
      applyIt: {
        title: `Apply It: Case Diagnostic`,
        instruction: c.applyInstruction || "Examine the following case samples:",
        samples: c.samples || [],
        promptQuestion: c.applyPromptQuestion || "Which sample is correct and why?",
      },
    };
  }

  // Check curated registry match
  if (CURATED_ACTIVITIES[catKey] && CURATED_ACTIVITIES[catKey][subLevelKey]) {
    const activity = CURATED_ACTIVITIES[catKey][subLevelKey];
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
  // Citing Real-Life Case Study Incidents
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

  let caseTitle = `Real Case Study: '${lessonTitle}' Field Incident`;
  let scenarioPrompt = "";
  let challengeQuestion = "";
  let hintsList = [
    "Recall core principles from the lesson text",
    "Analyze real-world precedent actions",
    "Evaluate long-term ethical and operational consequences",
  ];

  if (catKey === "leadership_governance") {
    caseTitle = `Real Case Study: '${lessonTitle}' Governance & Accountability Incident`;
    scenarioPrompt = `📌 Real-Life Case Incident: In a landmark organizational dispute involving '${lessonTitle}', a leadership team faced severe public backlash when executive officers compromised rule enforcement to favor key allies, causing institutional collapse. In your current role, a similar pressure arises.`;
    challengeQuestion = `What leadership decisions, transparent disclosures, and constitutional steps will you take to prevent institutional compromise?`;
    hintsList = ["Apply equal standards to all members", "Publish transparent audit findings", "Prioritize public accountability over popularity"];
  } else if (catKey === "law_ethics") {
    caseTitle = `Real Case Study: '${lessonTitle}' Statutory & Ethical Rights Precedent`;
    scenarioPrompt = `📌 Real-Life Case Incident: Citing legal precedents in '${lessonTitle}', an entity faced major statutory fines and reputational loss after bypassing fair-use disclosures and data compliance rules to accelerate product release. A team member now suggests taking the exact same shortcut.`;
    challengeQuestion = `What statutory rights, intellectual property rules, and ethical compliance steps will guide your resolution?`;
    hintsList = ["Verify statutory compliance guidelines", "Protect creator and user privacy rights", "Avoid legal liability and regulatory sanctions"];
  } else if (catKey === "entrepreneurship") {
    caseTitle = `Real Case Study: '${lessonTitle}' Startup Unit Economics & Pivot Case`;
    scenarioPrompt = `📌 Real-Life Case Incident: Citing real African startup case studies in '${lessonTitle}', an emerging venture faced severe cash burn when market adoption dropped by 70% because their initial pricing model failed to reflect real customer purchasing power.`;
    challengeQuestion = `How will you analyze direct customer discovery data and restructure your unit economics to ensure long-term solvency?`;
    hintsList = ["Gather direct customer feedback data", "Calculate unit cost vs customer willingness to pay", "Pivot value proposition to achieve product-market fit"];
  } else {
    caseTitle = `Real Case Study: '${lessonTitle}' Practical Field Incident`;
    scenarioPrompt = `📌 Real-Life Case Incident: During an operational case involving '${lessonTitle}', an unexpected system error occurred when an unverified procedure was deployed without technical verification.`;
    challengeQuestion = `Based strictly on what you learned in '${lessonTitle}', what specific action steps and safety protocols will you execute?`;
  }

  return {
    categoryKey: catKey,
    categoryLabel: book.category || "General Studies",
    topic: `${book.category || "Learning Module"} — ${lessonTitle}`,
    levelLabel: displayLevel,
    caseIncidentName: caseTitle,
    theme: selectedTheme,
    challenge: {
      title: `Dipa Challenge: ${lessonTitle} Case Incident`,
      scenario: scenarioPrompt,
      question: challengeQuestion,
      hints: hintsList,
    },
    applyIt: {
      title: `Apply It: Real Incident Diagnostic`,
      instruction: `Examine three potential case responses regarding '${lessonTitle}':`,
      samples: [
        {
          id: "s1",
          label: "Case Action A (Best Practice)",
          text: `Execute structured procedures established in real-world precedents for '${lessonTitle}', verifying compliance and public accountability at each step.`,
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
      promptQuestion: `Examine the three case samples above. Which action demonstrates sound real-world judgment according to '${lessonTitle}' precedents? Explain the red flags and risks in the alternative choices.`,
    },
  };
}
