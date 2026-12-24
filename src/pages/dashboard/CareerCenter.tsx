import { useState } from "react";
import { Link } from "react-router-dom";
import { UserLayout } from "./UserLayout";
import { useApp } from "@/lib/store";
import { Input } from "@/components/ui/input";

type Field = {
  name: string; keywords: string; roles: string; subjects: string;
  training: string; ethics: string; risks: string; duration: string;
  income: string; schools: { name: string; url: string }[];
};
const fields: Field[] = [
  { name: "Computer Science", keywords: "computing software programming technology developer", roles: "Software developer, systems analyst, data analyst",
    subjects: "Explore mathematics, science and computing options in secondary school. Check the receiving school's subject combinations.",
    training: "Build a portfolio of small software projects; explore coding bootcamps, internships and supervised technical apprenticeships.",
    ethics: "Protect user data, respect intellectual property, test responsibly and disclose limitations.",
    risks: "Rapidly changing tools, sedentary work and responsibility for system reliability.",
    duration: "A degree often takes 3–4 years; vocational and short-course routes vary.",
    income: "Varies widely by role, experience, employer and location. Compare annual gross salaries in your target country before choosing.",
    schools: [{name:"University of Ghana",url:"https://www.ug.edu.gh/"},{name:"KNUST",url:"https://www.knust.edu.gh/"}] },
  { name:"Nursing", keywords:"healthcare health nurse medicine", roles:"Registered nurse, community health nurse",
    subjects:"Explore science and relevant health-related subject options; confirm school and programme entry requirements.",
    training:"Explore accredited clinical placements, supervised practice and continuing professional education.",
    ethics:"Maintain patient confidentiality, obtain consent, practise within your scope and follow professional standards.",
    risks:"Shift work, exposure to illness and emotional demands; follow workplace safety procedures.",
    duration:"Programme and registration requirements vary by country and qualification.",
    income:"Annual gross pay depends on registration, grade, employer and location; check published pay scales.",
    schools:[{name:"University of Ghana",url:"https://www.ug.edu.gh/"}] },
  { name:"Agriculture", keywords:"agricultural science farming agribusiness", roles:"Agricultural officer, agribusiness specialist",
    subjects:"Explore agricultural science, biology and relevant secondary subject combinations.",
    training:"Explore supervised farm placements, agribusiness training and practical apprenticeships.",
    ethics:"Use responsible production practices, protect the environment and maintain food safety.",
    risks:"Weather, market volatility, equipment and fieldwork hazards.",
    duration:"Degree, diploma and practical training routes vary by institution.",
    income:"Salaries and self-employment earnings vary; compare annual pay and distinguish business revenue from profit.",
    schools:[{name:"KNUST",url:"https://www.knust.edu.gh/"}] }
];
const scholarshipUrl = "https://scholarships.gov.gh/";
const sections = ["Overview", "Education", "Opportunities", "Professional practice"] as const;
export default function CareerCenter() {
  const user = useApp(s => s.currentUser());
  const level = user?.level;
  const [query,setQuery] = useState("");
  const [selected,setSelected] = useState<string | null>(null);
  const [tab,setTab] = useState<typeof sections[number]>("Overview");
  const q = query.trim().toLowerCase();
  const results = fields.filter(f => (f.name+" "+f.keywords).toLowerCase().includes(q));
  return <UserLayout activeKey="career-center"><main className="mx-auto max-w-4xl space-y-6 p-4 md:p-8">
    <header><h1 className="text-3xl font-semibold">Career Center</h1><p className="mt-2 text-muted-foreground">Explore career directions, education and professional opportunities.</p></header>
    <Input aria-label="Search career fields" placeholder="Search a career field" value={query} onChange={e=>{setQuery(e.target.value);setSelected(null);}} />
    {!results.length && <p>No matching fields in the current collection. Try a broader term.</p>}
    {results.map(f=><section key={f.name} className="rounded-xl border p-5 space-y-4">
      <button className="text-left text-xl font-semibold" aria-expanded={selected===f.name} onClick={()=>{setSelected(selected===f.name?null:f.name);setTab("Overview");}}>{f.name} {selected===f.name?"−":"+"}</button>
      {selected===f.name && <>
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Career information">{sections.map(t=><button key={t} role="tab" aria-selected={tab===t} className={`rounded-full border px-3 py-2 text-sm ${tab===t?"bg-primary text-primary-foreground":""}`} onClick={()=>setTab(t)}>{t}</button>)}</div>
        <div role="tabpanel" className="space-y-3">
        {tab==="Overview" && <><h2 className="font-semibold">Career directions</h2><p>{f.roles}</p><h2 className="font-semibold">Time and duration</h2><p>{f.duration}</p><h2 className="font-semibold">Estimated annual income</h2><p>{f.income}</p><p className="text-sm text-muted-foreground">No verified salary figure is currently available for this field.</p></>}
        {tab==="Education" && <>
          {level==="JHS" && <><h2 className="font-semibold">Next step: secondary school</h2><p>{f.subjects}</p></>}
          {level==="SHS" && <><h2 className="font-semibold">Next step: tertiary education</h2><p>{f.duration} Check specific admission requirements with the institution.</p></>}
          {(level==="JHS" || level==="SHS") && <><h2 className="font-semibold">Institutions to explore</h2><p className="text-sm text-muted-foreground">These are tertiary institutions to investigate for later study, not secondary school placements. Confirm programme availability and admission requirements.</p>{f.schools.map(s=><a key={s.name} className="block underline" href={s.url} target="_blank" rel="noreferrer">{s.name} — official website</a>)}</>}
          {level==="Tertiary" && <><h2 className="font-semibold">Postgraduate and professional study</h2><p>Explore master's degrees, specialist qualifications and professional certification related to {f.name}. Check eligibility, accreditation and study duration with providers.</p></>}
          {level!=="JHS" && level!=="SHS" && level!=="Tertiary" && <p>Explore postgraduate study, professional qualifications and continuing education.</p>}
        </>}
        {tab==="Opportunities" && <><h2 className="font-semibold">Scholarships and funding</h2><p>Check current awards for {f.name}, including eligibility, deadlines and funding coverage.</p><a className="underline" href={scholarshipUrl} target="_blank" rel="noreferrer">Ghana Scholarships Secretariat — check current calls</a><h2 className="font-semibold">Apprenticeships and training</h2><p>{f.training}</p><p className="text-sm text-muted-foreground">These are exploration routes, not verified open vacancies or awards.</p></>}
        {tab==="Professional practice" && <><h2 className="font-semibold">Ethics and code of conduct</h2><p>{f.ethics}</p><h2 className="font-semibold">Risks and challenges</h2><p>{f.risks}</p></>}
        </div>
      </>}
    </section>)}
    <Link className="underline" to="/assessment">Go to Assessment</Link>
  </main></UserLayout>;
}
