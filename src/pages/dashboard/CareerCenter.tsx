import { useState } from "react";
import { UserLayout } from "./UserLayout";
import { Input } from "@/components/ui/input";
import { Link } from "react-router-dom";

const pathways = [
  { field: "Computer Science", keywords: "computing software programming technology developer", careers: "Software developer, systems analyst, data analyst", study: "Explore computing degrees and relevant technical training. Check mathematics and science prerequisites with each institution.", institutions: [
    { name: "University of Ghana", url: "https://www.ug.edu.gh/", note: "Check the university's current computer science programme and admissions information." },
    { name: "Kwame Nkrumah University of Science and Technology", url: "https://www.knust.edu.gh/", note: "Check computing programmes and current entry requirements." }
  ] },
  { field: "Nursing", keywords: "healthcare health nurse medicine", careers: "Registered nurse, community health nurse", study: "Explore accredited nursing education and professional registration requirements. Confirm eligibility with the relevant regulator.", institutions: [
    { name: "University of Ghana", url: "https://www.ug.edu.gh/", note: "Consult the university for nursing programmes and admissions." }
  ] },
  { field: "Agriculture", keywords: "agricultural science farming agribusiness", careers: "Agricultural officer, agribusiness specialist", study: "Explore agricultural science and related training, then confirm entry requirements for the programme.", institutions: [
    { name: "Kwame Nkrumah University of Science and Technology", url: "https://www.knust.edu.gh/", note: "Consult the university for agricultural programmes and admissions." }
  ] }
];

export default function CareerCenter() {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const q = query.trim().toLowerCase();
  const results = pathways.filter(p => !q || (p.field + " " + p.keywords).toLowerCase().includes(q));
  return <UserLayout activeKey="career-center">
    <main className="mx-auto max-w-4xl space-y-6 p-4 md:p-8">
      <header><h1 className="text-3xl font-semibold">Career Center</h1><p className="mt-2 text-muted-foreground">Explore career fields, educational pathways and institutions relevant to your interests.</p></header>
      <Input aria-label="Search career fields" placeholder="Search a field, e.g. Computer Science" value={query} onChange={e => { setQuery(e.target.value); setSelected(null); }} />
      {results.length === 0 && <p>No matching fields in the current collection. Try a broader term.</p>}
      {results.map(p => <section key={p.field} className="rounded-xl border p-5 space-y-3">
        <button className="text-left text-xl font-semibold" aria-expanded={selected === p.field} onClick={() => setSelected(selected === p.field ? null : p.field)}>{p.field} {selected === p.field ? "−" : "+"}</button>
        {selected === p.field && <>
          <p><strong>Career directions:</strong> {p.careers}</p>
          <p><strong>Educational pathway:</strong> {p.study}</p>
          <h2 className="font-semibold">Institutions to explore</h2>
          <p className="text-sm text-muted-foreground">These are starting points, not confirmed admissions offers. Verify the specific programme, requirements and current intake on the official website.</p>
          {p.institutions.map(i => <div key={i.name} className="border-t pt-3"><p className="font-medium">{i.name}</p><p>{i.note}</p><a className="underline" href={i.url} target="_blank" rel="noreferrer">Official website</a></div>)}
        </>}
      </section>)}
      <Link className="underline" to="/assessment">Go to Assessment</Link>
    </main>
  </UserLayout>;
}
