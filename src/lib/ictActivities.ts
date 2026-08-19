import type { Book, Lesson } from "@/lib/types";

export interface IctSample {
  id: string;
  label: string;
  text: string;
  isTarget?: boolean;
  cluesNote?: string;
}

export interface IctActivity {
  topic: string;
  levelLabel: string;
  challenge: {
    title: string;
    scenario: string;
    question: string;
    hints?: string[];
  };
  applyIt: {
    title: string;
    instruction: string;
    samples: IctSample[];
    promptQuestion: string;
  };
}

/** Pre-populated ICT MasterClass activities keyed by topic and level */
const ICT_ACTIVITY_REGISTRY: Record<string, Record<string, IctActivity>> = {
  phishing: {
    JHS1: {
      topic: "Cybersecurity & Phishing",
      levelLabel: "JHS Level 1",
      challenge: {
        title: "Dipa Challenge: The Urgent Account Alert",
        scenario:
          "You receive a text message on your phone saying your school portal account will be permanently deleted in 10 minutes unless you click a link immediately and re-enter your password.",
        question: "What would you do, and why should you NOT click the link?",
        hints: ["Check for artificial urgency", "Look at the sender's web address/URL", "Contact school admin directly"],
      },
      applyIt: {
        title: "Apply It: Inspecting Message Clues",
        instruction: "Examine these three sample messages received by students:",
        samples: [
          {
            id: "msg1",
            label: "Sample A (SMS)",
            text: "Dear Student, your term report is now available on the official school portal at https://portal.ashesi.edu.gh/reports",
          },
          {
            id: "msg2",
            label: "Sample B (SMS)",
            text: "URGENT ACTION REQUIRED!! Your school account will be deleted in 10 mins. Click http://bit.ly/login-verify-account-school NOW to keep your files!",
            isTarget: true,
            cluesNote: "Artificial 10-minute threat urgency, shortened suspicious bit.ly URL, non-official domain name.",
          },
          {
            id: "msg3",
            label: "Sample C (Email)",
            text: "Reminder from ICT Lab: Science practical exam starts tomorrow at 10:00 AM in Computer Lab 2.",
          },
        ],
        promptQuestion:
          "Examine the three sample messages above and identify which one is most likely to be phishing. Explain the specific clues (URL, urgency, domain) that made you suspicious.",
      },
    },
    JHS2: {
      topic: "Cybersecurity & Email Phishing",
      levelLabel: "JHS Level 2/3",
      challenge: {
        title: "Dipa Challenge: Lab Assistant Dilemma",
        scenario:
          "While in the school computer lab, a classmate receives an email claiming to be from the Headmaster asking for staff Wi-Fi login credentials. Your classmate asks if they should reply immediately.",
        question: "What advice and verification steps will you give your classmate before taking any action?",
        hints: ["Examine sender email address", "Verify via official phone/in-person", "Never share elevated credentials"],
      },
      applyIt: {
        title: "Apply It: Email Header Analysis",
        instruction: "Analyze three sample email messages sent to the school portal inbox:",
        samples: [
          {
            id: "msg1",
            label: "Sample A",
            text: "From: headmaster@ashesi.edu.gh\nSubject: Staff Meeting Agenda attached for review.",
          },
          {
            id: "msg2",
            label: "Sample B",
            text: "From: headmaster-admin-verify@gmail-free.com\nSubject: URGENT: Send Wi-Fi passwords to update school router immediately.",
            isTarget: true,
            cluesNote: "Free Gmail domain impersonating Headmaster, requesting credential sharing, urgent pressure.",
          },
          {
            id: "msg3",
            label: "Sample C",
            text: "From: library@ashesi.edu.gh\nSubject: Overdue book notification for ICT Textbook Vol. 1.",
          },
        ],
        promptQuestion:
          "Examine these three email headers and identify which one is a phishing attack. Explain the domain anomaly and security risk clues.",
      },
    },
    SHS: {
      topic: "Cybersecurity — Spear Phishing & Wire Fraud",
      levelLabel: "SHS / Tertiary Level",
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
            id: "msg1",
            label: "Sample A",
            text: "Signed PDF invoice from vendor domain @acmecorp.com matching Purchase Order #PO-4402.",
          },
          {
            id: "msg2",
            label: "Sample B",
            text: "Plaintext email from @acme-corp-billing.net: 'Our bank changed. Wire funds for Invoice #9021 to Account #99211 immediately to avoid late penalties.'",
            isTarget: true,
            cluesNote: "Hyphenated fake domain (@acme-corp-billing.net), unannounced bank change, aggressive penalty threat.",
          },
          {
            id: "msg3",
            label: "Sample C",
            text: "Automated payment receipt generated via official payment gateway https://payments.acmecorp.com/receipt/9021.",
          },
        ],
        promptQuestion:
          "Identify which sample represents wire-fraud phishing and detail the 3 red flags (domain spoofing, sudden account switch, artificial deadline).",
      },
    },
  },

  passwords: {
    JHS1: {
      topic: "Password Security & Credentials",
      levelLabel: "JHS Level 1",
      challenge: {
        title: "Dipa Challenge: The Borrowed Account",
        scenario:
          "A close friend asks you to lend them your school account login PIN so they can print their class notes during break time while you are away.",
        question: "How do you respond, and what safe alternative can you suggest?",
        hints: ["Keep credentials private", "Log in for them if supervised", "Never share PINs with anyone"],
      },
      applyIt: {
        title: "Apply It: Evaluating Password Strength",
        instruction: "Examine three sample passwords created by learners:",
        samples: [
          { id: "p1", label: "Sample A", text: "qwerty1234" },
          { id: "p2", label: "Sample B", text: "Koforidua#2026!Accra", isTarget: true, cluesNote: "Strong length, mixed case, numbers, special symbols." },
          { id: "p3", label: "Sample C", text: "12345678" },
        ],
        promptQuestion:
          "Which password provides strong security? Explain why the other two samples can be cracked by hackers in seconds.",
      },
    },
  },

  excel: {
    JHS1: {
      topic: "Spreadsheets & Data Processing",
      levelLabel: "JHS Level 1",
      challenge: {
        title: "Dipa Challenge: The 200-Student Exam Ranking",
        scenario:
          "Your ICT teacher gives you an Excel sheet with 200 student exam scores and asks you to instantly identify the highest mark and calculate the average score.",
        question: "Instead of searching row by row by hand, what exact steps and formulas will you use?",
        hints: ["Use =MAX() for highest score", "Use =AVERAGE() for class average", "Select range B2:B201"],
      },
      applyIt: {
        title: "Apply It: Spreadsheet Formula Inspection",
        instruction: "Examine three formulas entered into cell C1 for student marks in column B (B2 to B201):",
        samples: [
          { id: "f1", label: "Formula A", text: "=SUM(B2:B201)" },
          { id: "f2", label: "Formula B", text: "=MAX(B2:B201)", isTarget: true, cluesNote: "Correct function to return the highest score in the range." },
          { id: "f3", label: "Formula C", text: "=COUNT(B2:B201)" },
        ],
        promptQuestion:
          "Which formula correctly finds the highest exam score? Explain what the other two formulas calculate.",
      },
    },
  },

  webdev: {
    JHS1: {
      topic: "Web Development & HTML Basics",
      levelLabel: "JHS Level 1",
      challenge: {
        title: "Dipa Challenge: The Broken Submit Button",
        scenario:
          "You are building your first web page for a school project. When you open the page in your browser, the Submit button is missing its text and breaks the layout below it.",
        question: "What steps will you take to inspect and repair your HTML code?",
        hints: ["Check opening and closing tags", "Inspect browser console/source code", "Ensure quotes are properly closed"],
      },
      applyIt: {
        title: "Apply It: HTML Syntax Debugging",
        instruction: "Examine three HTML code snippets written for a webpage button:",
        samples: [
          { id: "h1", label: "Code A", text: "<button type='submit'>Submit Project</button>", isTarget: true, cluesNote: "Valid HTML5 syntax with matching tags." },
          { id: "h2", label: "Code B", text: "<button type='submit'>Submit Project</div>" },
          { id: "h3", label: "Code C", text: "<button type=submit Submit Project" },
        ],
        promptQuestion:
          "Which code snippet is valid and clean? Identify the syntax errors in the incorrect samples.",
      },
    },
  },
};

/**
 * Derives or generates an age- and level-appropriate Dipa Challenge & Apply It activity
 * strictly grounded in the lesson title/body and student/book level.
 */
export function getIctActivityForLesson(
  book: Book,
  lesson?: Lesson,
  userLevel?: string
): IctActivity {
  const lessonTitle = (lesson?.title || "").toLowerCase();
  const lessonBody = (lesson?.body || "").toLowerCase();
  const bookTitle = (book.title || "").toLowerCase();
  const bookCategory = (book.category || "").toLowerCase();
  const rawLevel = userLevel || book.level || "JHS";
  const levelStr = rawLevel.toLowerCase();

  const isJHS1 = levelStr.includes("jhs") && (levelStr.includes("1") || levelStr === "jhs");
  const isSHSorHigher = levelStr.includes("shs") || levelStr.includes("tert") || levelStr.includes("prof");

  const subLevelKey = isSHSorHigher ? "SHS" : isJHS1 ? "JHS1" : "JHS2";

  // 1. Check for Cybersecurity / Phishing topics
  if (
    lessonTitle.includes("phish") ||
    lessonTitle.includes("cyber") ||
    lessonTitle.includes("threat") ||
    lessonBody.includes("phishing") ||
    lessonBody.includes("malware") ||
    bookTitle.includes("cyber")
  ) {
    return ICT_ACTIVITY_REGISTRY.phishing[subLevelKey] || ICT_ACTIVITY_REGISTRY.phishing.JHS1;
  }

  // 2. Check for Password / Credential security topics
  if (
    lessonTitle.includes("password") ||
    lessonTitle.includes("credential") ||
    lessonTitle.includes("auth") ||
    lessonBody.includes("password")
  ) {
    return ICT_ACTIVITY_REGISTRY.passwords.JHS1;
  }

  // 3. Check for Spreadsheets / Excel topics
  if (
    lessonTitle.includes("excel") ||
    lessonTitle.includes("spreadsheet") ||
    lessonTitle.includes("formula") ||
    lessonBody.includes("excel") ||
    lessonBody.includes("sheet")
  ) {
    return ICT_ACTIVITY_REGISTRY.excel.JHS1;
  }

  // 4. Check for Web Dev / HTML topics
  if (
    lessonTitle.includes("html") ||
    lessonTitle.includes("web") ||
    lessonTitle.includes("code") ||
    lessonBody.includes("html") ||
    lessonBody.includes("css")
  ) {
    return ICT_ACTIVITY_REGISTRY.webdev.JHS1;
  }

  // 5. Dynamic Fallback Generator for any ICT / Uploaded Lesson
  const displayTitle = lesson?.title || book.title || "ICT Core MasterClass";
  const displayLevel = isSHSorHigher
    ? "SHS / Advanced Level"
    : isJHS1
    ? "JHS Level 1"
    : "JHS Level 2/3";

  return {
    topic: `ICT & Computing — ${displayTitle}`,
    levelLabel: displayLevel,
    challenge: {
      title: `Dipa Challenge: Real-World Scenario (${displayTitle})`,
      scenario: `You are applying the concepts from '${displayTitle}' in your school ICT lab. An unexpected operational issue occurs: a team member asks how to proceed safely without corrupting data or breaking system guidelines.`,
      question: `Based strictly on what you learned in '${displayTitle}', what specific action steps will you take to solve this situation?`,
      hints: [
        "Recall the key rules explained in the lesson text",
        "Prioritize data safety and step-by-step verification",
        "Consult your teacher or IT admin when uncertain",
      ],
    },
    applyIt: {
      title: `Apply It: Diagnostic Clues & Case Analysis`,
      instruction: `Examine three potential approaches/samples related to '${displayTitle}':`,
      samples: [
        {
          id: "s1",
          label: "Sample A (Standard Approach)",
          text: `Follow official step-by-step procedures outlined in '${displayTitle}', documenting actions and verifying results at each step.`,
          isTarget: true,
          cluesNote: "Correct, structured methodology following course safety guidelines.",
        },
        {
          id: "s2",
          label: "Sample B (Shortcut Approach)",
          text: "Bypass verification steps to complete the work quickly, ignoring backup protocols.",
        },
        {
          id: "s3",
          label: "Sample C (Unverified Source)",
          text: "Download an unverified third-party script/file from a random blog to bypass school settings.",
        },
      ],
      promptQuestion: `Examine the three samples above. Which approach is correct according to '${displayTitle}'? Explain the specific clues and security/operational risks associated with the wrong choices.`,
    },
  };
}
