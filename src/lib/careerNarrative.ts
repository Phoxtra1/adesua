/**
 * Career Narrative Builder.
 *
 * Expands a Dipa-discovered career into the same long-form, explanatory
 * structure used by the flagship "Software Developer" pathway, so every newly
 * discovered career opens with the same depth of guidance in the learner modal.
 *
 * Every narrative MUST include the post-JHS pathway: the courses, programmes
 * and training a learner can enter immediately after Junior High School.
 */

export interface CareerNarrativeInput {
  name: string;
  category?: string;
  focusPrograms?: string;
  description?: string;
  income?: string;
  training?: string;
  apprenticeships?: string;
  partTime?: string;
  opportunities?: string;
  benefits?: string;
  risks?: string;
  challenges?: string;
  jurisdictions?: string;
}

export interface CareerNarrative {
  description: string;
  training: string;
  apprenticeships: string;
  partTime: string;
  opportunities: string;
  benefits: string;
  risks: string;
  challenges: string;
  jurisdictions: string;
}

const clean = (v?: string) => (v ?? "").trim();

const programList = (focusPrograms?: string) =>
  clean(focusPrograms)
    .split(/[,;/]/)
    .map((p) => p.trim())
    .filter(Boolean);

/** Courses, programmes and training a learner can start directly after JHS. */
export function buildAfterJhsPathway(input: CareerNarrativeInput): string {
  const name = clean(input.name) || "this career";
  const programs = programList(input.focusPrograms);
  const shsElectives = programs.length
    ? programs.slice(0, 4).join(", ")
    : "the elective subjects most closely related to this field";

  return [
    `Starting right after Junior High School (JHS)`,
    ``,
    `A learner leaving JHS does not have to wait until university to begin preparing for ${name}. There are three practical routes, and each of them can lead to full professional practice.`,
    ``,
    `1. Senior High School (SHS) route`,
    `Choose an SHS programme whose electives feed directly into ${name}: ${shsElectives}. Core Mathematics, English and Integrated Science remain compulsory and are usually the subjects that decide admission into tertiary programmes later. Learners who intend to specialize early should confirm the elective combination with the school before enrolment, because the electives selected in SHS 1 determine which tertiary programmes are open at the end of SHS 3.`,
    ``,
    `2. Technical and vocational (TVET) route`,
    `Immediately after JHS a learner may enter a technical institute, a CTVET-accredited training centre or a vocational school and pursue a National Proficiency (NP), National Certificate (NC I / NC II) or Technical Certificate programme in the trade linked to ${name}. These programmes typically run for one to three years, combine classroom instruction with workshop practice, and allow a graduate to start earning while progressing to HND, B.Tech or a degree afterwards.`,
    ``,
    `3. Apprenticeship and short-course route`,
    `A learner may also join a registered apprenticeship, a competency-based training scheme or a short certificate programme (including practical online courses) and build skill directly under an experienced practitioner. This route rewards discipline and portfolio evidence: keep a record of the work completed, the tools used and the problems solved, because that record is what employers, master craftspersons and admission officers assess.`,
    ``,
    `Whichever route is chosen, the JHS graduate should build the same foundations early: literacy and clear communication, numeracy, digital literacy, safety and professional conduct, and the habit of practising the actual work rather than only reading about it. Progression is never closed — TVET and apprenticeship graduates can and do continue into diplomas, HND, degrees and specialist certification.`,
  ].join("\n");
}

/**
 * Builds the full-length narrative for a career, preserving any content that
 * was already supplied and extending it to the flagship template depth.
 */
export function buildCareerNarrative(input: CareerNarrativeInput): CareerNarrative {
  const name = clean(input.name) || "This career";
  const category = clean(input.category) || "the wider professional economy";
  const focus = clean(input.focusPrograms);
  const base = clean(input.description);

  const description = [
    base,
    ``,
    `${name} sits within ${category}. The day-to-day work involves far more than a single task: a practitioner is expected to understand the problem in front of them, gather the requirements of the people affected, plan an approach, apply the technical methods and tools of the field, verify the quality of the result, document the work, and keep improving it as conditions, standards and client expectations change.`,
    ``,
    `Employers and clients assess three things together — verified knowledge, demonstrated practical competence, and professional conduct. Certificates alone rarely decide the outcome; the ability to show completed work, explain the decisions behind it and work reliably with other people is what sustains a career in this field.`,
    ``,
    buildAfterJhsPathway(input),
    ``,
    `Learners considering ${name} should speak with practitioners already working in the field, visit a workplace where the work is done, and test their interest with a small real project before committing to a long programme of study.`,
  ]
    .filter((l) => l !== undefined)
    .join("\n")
    .trim();

  const training = [
    clean(input.training) || `Entry into ${name} is possible through academic, technical and work-based routes.`,
    ``,
    `Recognised preparation routes:`,
    ``,
    focus ? focus : "Related diploma and degree programmes",
    `Technical institute and CTVET-accredited programmes (NP, NC I / NC II, Technical Certificate)`,
    `Diploma and HND programmes`,
    `Bachelor's degree programmes in the related discipline`,
    `Registered apprenticeships and employer-based training`,
    `Industry certifications and structured short courses`,
    ``,
    buildAfterJhsPathway(input),
    ``,
    `Before paying for any institution or programme, compare accreditation, curriculum, practical training time, cost, facilities, industry links, and the employment record of past graduates.`,
  ].join("\n");

  const apprenticeships =
    clean(input.apprenticeships) ||
    `Apprenticeship and attachment placements are available through employers, registered master practitioners and CTVET-linked competency-based training schemes. Learners can begin an apprenticeship directly after JHS and continue formal study alongside or after it.`;

  const partTime =
    clean(input.partTime) ||
    `Work in this field can be organised as full-time employment, part-time work, hybrid arrangements, contract work, freelancing, consultancy or self-employment, depending on the specialization and the employer.`;

  const opportunities = [
    clean(input.opportunities) ||
      `Demand for ${name} continues to grow as organisations formalise, digitise and expand their operations.`,
    ``,
    `Typical destinations include private companies, public institutions, non-governmental organisations, cooperatives and self-employment. Experienced practitioners frequently move into supervision, training, specialist consultancy or the ownership of their own enterprise.`,
  ].join("\n");

  const benefits = [
    clean(input.benefits) || `Practical, transferable skills with steady demand.`,
    ``,
    `The field rewards competence that can be demonstrated, offers progression from entry level to specialist and supervisory roles, and can be practised locally or for clients beyond the country.`,
  ].join("\n");

  const risks = [
    clean(input.risks) || `Standard occupational risks apply.`,
    ``,
    `Learners should also weigh the cost of training, the time to first income, exposure to unregulated employers, and the need to keep skills current as standards and technology change.`,
  ].join("\n");

  const challenges = [
    clean(input.challenges) || `Sustained practice is required before competence becomes marketable.`,
    ``,
    `Common early challenges include limited access to equipment or placements, uneven training quality, and the discipline needed to keep building a portfolio while studying or working.`,
  ].join("\n");

  const jurisdictions =
    clean(input.jurisdictions) || `Relevant across Ghana and the wider West African labour market.`;

  return { description, training, apprenticeships, partTime, opportunities, benefits, risks, challenges, jurisdictions };
}
