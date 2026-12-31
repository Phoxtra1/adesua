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

/**
 * Creates realistic, role-specific image prompts. These are illustrative
 * AI-generated career scenes, not photographs of identifiable real people.
 */
export function buildCareerVisualPrompts(query: string, title: string): CareerVisualPrompt[] {
  const terms = `${query} ${title}`.toLowerCase();
  const career = cleanCareerLabel(title || query);
  const visualStyle =
    "Photorealistic documentary-style educational photograph, adult African professionals, authentic professional tools and work environment, natural realistic lighting, candid human activity, high visual clarity, accurate equipment and workplace details, respectful representation, no text, no captions, no logos, no watermarks.";

  if (/\b(journalist|journalism|reporter|reporting|news anchor|newsreader|broadcast|radio host|tv presenter|television presenter|presenter|media)\b/.test(terms)) {
    return [
      {
        caption: "Hosting a radio programme behind the studio console",
        prompt: `A professional radio journalist hosting a live programme in a real radio broadcast studio, seated behind an audio mixing console with sliders and level meters, speaking into a broadcast microphone on a boom arm while monitoring headphones and studio equipment. ${visualStyle}`,
      },
      {
        caption: "Reporting from the field with a microphone",
        prompt: `A field journalist reporting on location, holding a handheld microphone and interviewing a community member, with a small professional camera crew and a recognisable outdoor news-reporting setting in the background. ${visualStyle}`,
      },
      {
        caption: "Presenting a television news bulletin",
        prompt: `A television news presenter delivering a news bulletin from a modern broadcast newsroom, seated at a studio desk with professional cameras, studio lighting and broadcast screens visible but containing no readable text. ${visualStyle}`,
      },
    ];
  }

  if (/\b(historian|history|historical researcher|archivist|archive research)\b/.test(terms)) {
    return [
      {
        caption: "Examining historical documents and maps in an archive",
        prompt: `A professional historian examining carefully preserved historical letters, old maps, photographs and handwritten records on a large reading table in a university or national archive, taking notes and comparing sources. ${visualStyle}`,
      },
      {
        caption: "Researching and comparing evidence",
        prompt: `A historian researching in a quiet archival reading room, cross-checking a historical map with documents and photographs, using a laptop and research notebook to record evidence. ${visualStyle}`,
      },
      {
        caption: "Explaining historical evidence in a museum",
        prompt: `A historian or museum researcher explaining a historical object and its documented background to a small group of learners in a museum study room, with archival displays and reference materials nearby. ${visualStyle}`,
      },
    ];
  }

  if (/archaeolog|archeolog|excavation|\bartifact\b|\bartefact\b/.test(terms)) {
    return [
      {
        caption: "Carefully uncovering an artefact at an excavation site",
        prompt: `An archaeologist working carefully in a clearly marked archaeological excavation square, gently brushing soil from a pottery fragment with a soft brush, with measured grid lines, a trowel, scale and field notebook visible. ${visualStyle}`,
      },
      {
        caption: "Recording and measuring a discovered object",
        prompt: `An archaeologist documenting a recovered artefact at a supervised field site, photographing it beside a measurement scale, recording its location and condition before moving it. ${visualStyle}`,
      },
      {
        caption: "Studying and cataloguing artefacts in a laboratory",
        prompt: `An archaeologist in a heritage laboratory carefully examining, cleaning and cataloguing pottery fragments and other recovered archaeological objects on a research workbench, with labels and measuring tools but no readable text. ${visualStyle}`,
      },
    ];
  }

  return [
    {
      caption: `Performing a core task in ${career}`,
      prompt: `An adult African ${career} performing a clearly recognisable core day-to-day task of the profession, showing the correct specialist tools, equipment and working environment rather than posing for a portrait. ${visualStyle}`,
    },
    {
      caption: `Using the tools and technology of ${career}`,
      prompt: `A close documentary view of an adult African ${career} actively using the authentic tools, technology, instruments or materials commonly required in this profession, with the wider work setting visible. ${visualStyle}`,
    },
    {
      caption: `Working with colleagues in ${career}`,
      prompt: `Two or three adult African professionals working together on a realistic task in the workplace or field setting associated with ${career}, showing how the work is carried out in practice. ${visualStyle}`,
    },
  ];
}
