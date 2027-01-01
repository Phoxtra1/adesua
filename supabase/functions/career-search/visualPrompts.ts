export type CareerVisualPrompt = {
  prompt: string;
  caption: string;
};

function cleanCareerLabel(value: string): string {
  return value
    .replace(/[<>\`{}]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 100) || "professional";
}

const VISUAL_STYLE =
  "Photorealistic documentary-style educational photograph, adult African professionals, authentic specialist tools and work environment, natural realistic lighting, candid human activity rather than a posed portrait, accurate workplace details, respectful representation, no readable text, no captions, no logos, no watermarks.";

function hasAny(terms: string, pattern: RegExp): boolean {
  return pattern.test(terms);
}

/**
 * Creates realistic, role-specific image prompts. These are illustrative
 * AI-generated career scenes, not photographs of identifiable real people.
 */
export function buildCareerVisualPrompts(query: string, title: string): CareerVisualPrompt[] {
  const terms = `${query} ${title}`.toLowerCase();
  const career = cleanCareerLabel(title || query);

  if (hasAny(terms, /\b(journalist|journalism|reporter|reporting|investigative journalism|photojournalist|news anchor|newsreader|broadcast journalist|media correspondent)\b/)) {
    return [
      {
        caption: "Investigative journalism: verifying evidence and checking sources",
        prompt: `An investigative journalist in a real newsroom carefully cross-checking interview notes, public records, documents and photographs, verifying facts with a laptop and recorder before publishing a story. Show the research, source-checking and evidence-based work that distinguishes journalism from simply presenting a programme. ${VISUAL_STYLE}`,
      },
      {
        caption: "Field reporting: interviewing people and gathering facts on location",
        prompt: `A field reporter working as a journalist in an African community, conducting an on-location interview with a resident, holding a handheld microphone, taking notes and coordinating with a camera operator while gathering first-hand information for a news report. ${VISUAL_STYLE}`,
      },
      {
        caption: "News presenting: delivering a bulletin from a television studio",
        prompt: `A television news presenter delivering a prepared news bulletin from a broadcast studio, seated at a news desk with cameras, studio lights and a producer visible. This scene should visually contrast studio presentation and hosting with the investigative research and field reporting carried out by journalists. ${VISUAL_STYLE}`,
      },
    ];
  }

  if (hasAny(terms, /\b(physician|doctor|medical doctor|medicine|surgeon|general practitioner|clinician)\b/)) {
    return [
      {
        caption: "A physician assessing a patient and listening to their concerns",
        prompt: `An African medical doctor in a clean consultation room speaking carefully with an adult patient, reviewing symptoms and medical notes, listening with empathy and explaining the next steps in care. ${VISUAL_STYLE}`,
      },
      {
        caption: "A doctor examining a patient using clinical equipment",
        prompt: `An African physician carrying out a respectful routine clinical examination, using a stethoscope and checking basic observations while a patient sits comfortably in a modern clinic. No surgery, blood or distress. ${VISUAL_STYLE}`,
      },
      {
        caption: "A medical team reviewing diagnosis and patient care",
        prompt: `A physician working with nurses and other healthcare professionals during a hospital ward review, discussing a patient's chart and coordinating a safe treatment plan at the bedside. ${VISUAL_STYLE}`,
      },
    ];
  }

  if (hasAny(terms, /\b(banker|banking|bank manager|financial adviser|financial advisor|credit officer|loan officer)\b/)) {
    return [
      {
        caption: "A banker advising a customer about financial services",
        prompt: `An African bank officer meeting a customer at a professional consultation desk, explaining savings and account options while reviewing financial information on a laptop. ${VISUAL_STYLE}`,
      },
      {
        caption: "A credit officer assessing a loan application",
        prompt: `An African banking professional carefully reviewing a small-business loan application, checking financial statements and cash-flow figures on a computer before discussing the assessment with a colleague. ${VISUAL_STYLE}`,
      },
      {
        caption: "A banking team handling daily branch operations",
        prompt: `African bank employees working together in a modern bank branch, assisting customers at service desks and coordinating secure everyday banking operations. ${VISUAL_STYLE}`,
      },
    ];
  }

  if (hasAny(terms, /\b(stock trader|financial trader|forex trader|currency trader|securities trader|commodity trader|investment trader)\b/)) {
    return [
      {
        caption: "A financial trader analysing markets and risk",
        prompt: `An African financial markets trader studying live market charts and price movements on several monitors, comparing research and recording a disciplined trading plan in a professional trading office. Screens contain abstract charts only, with no readable text or company logos. ${VISUAL_STYLE}`,
      },
      {
        caption: "A trader reviewing research before making a decision",
        prompt: `A professional African trader comparing market research, risk figures and a portfolio report on a laptop, carefully discussing a potential trade with a colleague. ${VISUAL_STYLE}`,
      },
      {
        caption: "A trading team monitoring financial markets",
        prompt: `A small team of African financial-market professionals monitoring market movements, discussing risk and documenting decisions in a regulated trading workplace. ${VISUAL_STYLE}`,
      },
    ];
  }

  if (hasAny(terms, /\b(trader|trading|merchant|market seller|wholesaler|retailer|shopkeeper)\b/)) {
    return [
      {
        caption: "A trader managing stock and serving customers",
        prompt: `An African market trader or merchant arranging goods at a well-organised market stall, checking inventory and serving a customer during a real buying and selling transaction. ${VISUAL_STYLE}`,
      },
      {
        caption: "A trader negotiating with a supplier",
        prompt: `An African small-business trader inspecting a delivery of goods, checking quantities and quality, and negotiating a fair wholesale price with a supplier while recording the order. ${VISUAL_STYLE}`,
      },
      {
        caption: "A merchant keeping business and sales records",
        prompt: `An African trader reviewing sales, stock records and mobile payment transactions at a shop counter, planning what goods to restock and how to serve customers. ${VISUAL_STYLE}`,
      },
    ];
  }

  if (hasAny(terms, /\b(entrepreneur|businessperson|businessman|businesswoman|business owner|small business owner|founder)\b/)) {
    return [
      {
        caption: "A business owner managing daily operations",
        prompt: `An African entrepreneur actively managing a small growing business, checking stock and orders, serving a customer and coordinating work with an employee in a real shop or workshop. ${VISUAL_STYLE}`,
      },
      {
        caption: "A business owner planning costs and making decisions",
        prompt: `An African business owner studying cash flow, costs, sales records and a simple business plan on a laptop and notebook before making a practical business decision. ${VISUAL_STYLE}`,
      },
      {
        caption: "An entrepreneur working with a team and customers",
        prompt: `An African entrepreneur meeting a small team to plan a product or service, reviewing a prototype and listening to customer feedback in a realistic workplace. ${VISUAL_STYLE}`,
      },
    ];
  }

  if (hasAny(terms, /\b(accountant|accounting|auditor|bookkeeper)\b/)) {
    return [
      {
        caption: "An accountant preparing and checking financial records",
        prompt: `An African accountant carefully reconciling business invoices, receipts and financial records using a calculator and spreadsheet on a computer. ${VISUAL_STYLE}`,
      },
      {
        caption: "An auditor checking evidence and financial controls",
        prompt: `An African auditor reviewing supporting documents and checking a company's financial controls with a colleague during a professional audit. ${VISUAL_STYLE}`,
      },
      {
        caption: "An accountant explaining financial results to a client",
        prompt: `An African accounting professional explaining a clear financial report and budget to a small-business owner during a client meeting. ${VISUAL_STYLE}`,
      },
    ];
  }

  if (hasAny(terms, /\b(historian|history|historical researcher|archivist|archive research)\b/)) {
    return [
      {
        caption: "Examining historical documents and maps in an archive",
        prompt: `A professional historian examining carefully preserved historical letters, old maps, photographs and handwritten records on a large reading table in a university or national archive, taking notes and comparing sources. ${VISUAL_STYLE}`,
      },
      {
        caption: "Researching and comparing historical evidence",
        prompt: `A historian researching in a quiet archival reading room, cross-checking a historical map with documents and photographs, using a laptop and research notebook to record evidence. ${VISUAL_STYLE}`,
      },
      {
        caption: "Explaining historical evidence in a museum",
        prompt: `A historian or museum researcher explaining a historical object and its documented background to a small group of learners in a museum study room, with archival displays and reference materials nearby. ${VISUAL_STYLE}`,
      },
    ];
  }

  if (/archaeolog|archeolog|excavation|\bartifact\b|\bartefact\b/.test(terms)) {
    return [
      {
        caption: "Carefully uncovering an artefact at an excavation site",
        prompt: `An archaeologist working carefully in a clearly marked archaeological excavation square, gently brushing soil from a pottery fragment with a soft brush, with measured grid lines, a trowel, scale and field notebook visible. ${VISUAL_STYLE}`,
      },
      {
        caption: "Recording and measuring a discovered object",
        prompt: `An archaeologist documenting a recovered artefact at a supervised field site, photographing it beside a measurement scale, recording its location and condition before moving it. ${VISUAL_STYLE}`,
      },
      {
        caption: "Studying and cataloguing artefacts in a laboratory",
        prompt: `An archaeologist in a heritage laboratory carefully examining, cleaning and cataloguing pottery fragments and other recovered archaeological objects on a research workbench, with labels and measuring tools but no readable text. ${VISUAL_STYLE}`,
      },
    ];
  }

  return [
    {
      caption: `Performing a core task in ${career}`,
      prompt: `An adult African ${career} performing a clearly recognisable core day-to-day task of the profession, showing the correct specialist tools, equipment and working environment rather than posing for a portrait. ${VISUAL_STYLE}`,
    },
    {
      caption: `Using the tools and technology of ${career}`,
      prompt: `A close documentary view of an adult African ${career} actively using the authentic tools, technology, instruments or materials commonly required in this profession, with the wider work setting visible. ${VISUAL_STYLE}`,
    },
    {
      caption: `Working with colleagues in ${career}`,
      prompt: `Two or three adult African professionals working together on a realistic task in the workplace or field setting associated with ${career}, showing how the work is carried out in practice. ${VISUAL_STYLE}`,
    },
  ];
}


/**
 * Search terms for real-world reference photographs when generated images
 * are unavailable. Terms describe observable tasks, not generic job titles.
 */
export function buildCareerImageSearchQuery(term: string, title: string): string {
  const career = \`\${term} \${title}\`.toLowerCase();
  if (/\\b(journalist|journalism|reporter|reporting|photojournalist)\\b/.test(career)) {
    return "journalist field reporting interview investigative journalism newsroom photojournalist";
  }
  if (/\\b(physician|doctor|medicine|surgeon|clinician)\\b/.test(career)) {
    return "doctor physician patient consultation clinical examination hospital clinic";
  }
  if (/\\b(banker|banking|credit officer|loan officer|financial adviser|financial advisor)\\b/.test(career)) {
    return "banker customer financial advice bank branch credit officer loan assessment";
  }
  if (/\\b(stock trader|financial trader|forex trader|currency trader|securities trader)\\b/.test(career)) {
    return "financial trader stock market trading floor market analysis screens";
  }
  if (/\\b(trader|trading|merchant|market seller|wholesaler|retailer|shopkeeper)\\b/.test(career)) {
    return "market trader merchant shopkeeper selling goods customer supplier market stall";
  }
  if (/\\b(entrepreneur|businessperson|businessman|businesswoman|business owner|founder)\\b/.test(career)) {
    return "African entrepreneur small business owner team customer shop workshop";
  }
  if (/\\b(accountant|accounting|auditor|bookkeeper)\\b/.test(career)) {
    return "accountant auditing financial records spreadsheet invoices office";
  }
  return \`\${(title || term).trim().slice(0, 80)} professional workplace tools working task\`;
}
