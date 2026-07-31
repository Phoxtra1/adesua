import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { AppLayout } from "@/components/AppSidebar";
import { getCareer, listInstitutions, listScholarships } from "@/lib/catalogs.functions";
import { DipaChat } from "@/components/DipaChat";
import { ThinkDeeperSection } from "@/components/ThinkDeeperSection";
import { PremiumFeatureGuard } from "@/components/PremiumFeatureGuard";
import {
  ArrowLeft,
  GraduationCap,
  Wrench,
  HardHat,
  Award,
  BookOpen,
  ThumbsUp,
  AlertTriangle,
  ShieldAlert,
  Coins,
  Sparkles,
  MessageCircle,
  MapPin,
  School,
} from "lucide-react";

export const Route = createFileRoute("/_authenticated/careers/$slug")({
  head: ({ params }) => ({ meta: [{ title: `${params.slug}. Career Pathway` }] }),
  component: CareerDetail,
});

function CareerDetail() {
  const { slug } = Route.useParams();
  const [chatOpen, setChatOpen] = useState(false);

  // Query career details
  const { data: career, isLoading: isCareerLoading } = useQuery({
    queryKey: ["career", slug],
    queryFn: () => getCareer({ data: { slug } }),
  });

  // Query schools for cross-linking
  const { data: schools, isLoading: isSchoolsLoading } = useQuery({
    queryKey: ["institutions"],
    queryFn: () => listInstitutions({ data: {} }),
  });

  // Query scholarships for cross-linking
  const { data: scholarships, isLoading: isScholarshipsLoading } = useQuery({
    queryKey: ["scholarships"],
    queryFn: () => listScholarships({ data: {} }),
  });

  if (isCareerLoading)
    return (
      <AppLayout title="Career Pathway">
        <p className="text-sm text-muted-foreground">Loading…</p>
      </AppLayout>
    );
  if (!career) throw notFound();

  const c: any = career;

  // Simple heuristic matching for related schools
  const relatedSchools = (schools ?? []).filter((s: any) => {
    const keywords = [String(c.name ?? "").toLowerCase(), String(c.slug ?? "").toLowerCase()];
    if (c.slug === "medicine" || c.slug === "nursing" || c.slug === "pharmacy") {
      keywords.push("health", "medicine", "nursing", "pharmacy", "medical", "clinic");
    }
    if (c.slug === "computer-science" || c.slug === "cybersecurity") {
      keywords.push(
        "computer",
        "software",
        "information technology",
        "cyber",
        "it",
        "robotics",
        "intelligence",
      );
    }
    if (c.slug === "engineering") {
      keywords.push("engineering", "technological", "mines");
    }
    if (
      c.slug === "electrician" ||
      c.slug === "welding-fabrication" ||
      c.slug === "auto-mechanic" ||
      c.slug === "construction-carpentry" ||
      c.slug === "plumbing-sanitation"
    ) {
      keywords.push(
        "tvet",
        "vocational",
        "technical university",
        "mechanical",
        "electrical",
        "wiring",
        "welding",
        "building",
        "carpentry",
        "plumbing",
      );
    }
    if (c.slug === "fashion-design" || c.slug === "creative-arts" || c.slug === "digital-media") {
      keywords.push(
        "fashion",
        "art",
        "graphic",
        "design",
        "communication",
        "media",
        "illustration",
      );
    }
    if (c.slug === "agriculture") {
      keywords.push("agriculture", "agribusiness", "farming", "animal", "crop");
    }
    if (c.slug === "law") {
      keywords.push("law", "llb", "bar", "legal");
    }
    if (c.slug === "education") {
      keywords.push("education", "teaching", "teacher", "bed");
    }
    if (c.slug === "business" || c.slug === "entrepreneurship") {
      keywords.push(
        "business",
        "management",
        "administration",
        "entrepreneurship",
        "finance",
        "accounting",
      );
    }

    const matchesProgramme =
      Array.isArray(s.programmes) &&
      s.programmes.some((p: string) => keywords.some((k) => p.toLowerCase().includes(k)));
    const matchesName = keywords.some(
      (k) =>
        String(s.name ?? "").toLowerCase().includes(k) ||
        (s.description && s.description.toLowerCase().includes(k)),
    );
    return matchesProgramme || matchesName;
  });

  // Simple heuristic matching for related scholarships
  const relatedScholarships = (scholarships ?? []).filter((s: any) => {
    const keywords = [String(c.name ?? "").toLowerCase(), String(c.slug ?? "").toLowerCase()];
    if (c.cluster === "STEM") {
      keywords.push("stem", "engineering", "science", "technology", "computer");
    }
    if (c.cluster === "Health") {
      keywords.push("health", "medicine", "nursing", "medical");
    }
    if (c.cluster === "Business") {
      keywords.push("business", "finance", "entrepreneurship", "management");
    }
    if (c.cluster === "Trades") {
      keywords.push("tvet", "vocational", "trade", "technical", "engineering");
    }
    return keywords.some(
      (k) =>
        String(s.name ?? "").toLowerCase().includes(k) ||
        (s.description && s.description.toLowerCase().includes(k)) ||
        (s.eligibility && s.eligibility.toLowerCase().includes(k)),
    );
  });

  return (
    <AppLayout title={c.name}>
      <PremiumFeatureGuard
        requiredPlan="growth"
        featureName={`${c.name} Career Pathway`}
        featureDescription={`Unlock full career pathway breakdown, university & TVET alignments, salary projections, and Dipa AI guidance for ${c.name}.`}
      >
        <div className="flex gap-6 items-start relative min-h-[calc(100vh-120px)]">
          <div className="flex-1 min-w-0 pb-12">
            <Link
              to="/careers"
              className="text-sm text-muted-foreground inline-flex items-center gap-1 mb-4 hover:text-foreground"
            >
              <ArrowLeft size={14} /> All careers
            </Link>

            <div
              className="rounded-3xl p-6 sm:p-8 mb-6"
              style={{
                background:
                  "linear-gradient(135deg, var(--color-primary), color-mix(in oklab, var(--color-primary) 60%, var(--color-cta)))",
                color: "var(--color-primary-foreground)",
              }}
            >
              <p className="text-xs uppercase tracking-wider opacity-85">{c.cluster} Cluster</p>
              <h1 className="font-display text-3xl mt-1 font-semibold">{c.name}</h1>
              {c.summary && (
                <p className="mt-3 text-sm opacity-90 max-w-3xl leading-relaxed">{c.summary}</p>
              )}

              <div className="flex flex-wrap items-center gap-4 mt-5">
                {c.income_estimate && (
                  <div className="inline-flex items-center gap-2 rounded-full bg-white/10 backdrop-blur-sm px-3.5 py-1.5 text-xs font-semibold">
                    <Coins size={14} /> Estimated Income: {c.income_estimate}
                  </div>
                )}
                <button
                  onClick={() => setChatOpen(true)}
                  className="inline-flex items-center gap-2 rounded-full bg-white text-primary hover:bg-white/95 transition-colors px-4 py-1.5 text-xs font-semibold cursor-pointer"
                >
                  <Sparkles size={13} className="text-cta" style={{ color: "var(--color-cta)" }} />{" "}
                  Ask Dipa about this career
                </button>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              {c.meaning && (
                <Section icon={BookOpen} title="What it means & Responsibilities">
                  <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                    {c.meaning}
                  </p>
                </Section>
              )}
              {c.benefits && (
                <Section icon={ThumbsUp} title="Benefits & Future Opportunities" tone="growth">
                  <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                    {c.benefits}
                  </p>
                </Section>
              )}
              {c.challenges && (
                <Section icon={AlertTriangle} title="Challenges to expect">
                  <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                    {c.challenges}
                  </p>
                </Section>
              )}
              {c.risks && (
                <Section icon={ShieldAlert} title="Risks to know" tone="destructive">
                  <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                    {c.risks}
                  </p>
                </Section>
              )}

              <Section icon={BookOpen} title="Recommended High School Prep">
                <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
                  Suggested SHS Programme
                </p>
                {c.shs_programme ? (
                  <p className="font-semibold text-primary text-sm mt-0.5">{c.shs_programme}</p>
                ) : (
                  <Empty />
                )}

                {Array.isArray(c.electives) && c.electives.length > 0 && (
                  <>
                    <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mt-4">
                      Key Elective Subjects
                    </p>
                    <ul className="mt-1.5 flex flex-wrap gap-1.5">
                      {c.electives.map((e: string) => (
                        <li
                          key={e}
                          className="rounded-full px-3 py-1 text-xs font-semibold border border-border"
                          style={{
                            backgroundColor: "var(--color-card)",
                            color: "var(--color-primary)",
                          }}
                        >
                          {e}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </Section>

              <Section icon={GraduationCap} title="University Paths">
                <RouteList items={c.university_paths} />
              </Section>
              <Section icon={Wrench} title="TVET Pathways">
                <RouteList items={c.tvet_paths} />
              </Section>
              <Section icon={HardHat} title="Apprenticeship Routes">
                <RouteList items={c.apprenticeship_paths} />
              </Section>
              <Section icon={Award} title="Professional Certifications">
                <RouteList items={c.certifications} />
              </Section>
            </div>

          {/* Think Deeper Section */}
          <ThinkDeeperSection
            careerName={c.name}
            careerSummary={c.summary ?? ""}
            customThinkDeeper={c.custom_think_deeper}
            slug={slug}
          />

          {/* Related Schools Cross-Link Section */}
          <div className="mt-8 border-t border-border pt-6">
            <h2 className="font-display text-lg text-primary font-semibold mb-4 inline-flex items-center gap-2">
              <School size={18} /> Partner Institutions Offering This Path
            </h2>
            {isSchoolsLoading && <p className="text-xs text-muted-foreground">Finding schools…</p>}
            {!isSchoolsLoading && relatedSchools.length === 0 && (
              <p className="text-sm text-muted-foreground bg-muted/30 rounded-2xl p-4 border border-dashed border-border">
                No specific schools linked to this pathway yet. You can search all partners in the
                schools directory.
              </p>
            )}
            {!isSchoolsLoading && relatedSchools.length > 0 && (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {relatedSchools.slice(0, 3).map((school: any) => (
                  <div
                    key={school.id || school.slug}
                    className="rounded-2xl border border-border bg-card p-4 flex flex-col justify-between hover:shadow-sm transition-shadow"
                  >
                    <div>
                      <span
                        className="text-[9px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-full border border-border"
                        style={{
                          backgroundColor: "var(--color-highlight)",
                          color: "var(--color-highlight-foreground)",
                        }}
                      >
                        {school.kind.toUpperCase()}
                      </span>
                      <h3 className="font-display text-sm text-primary font-semibold mt-2 leading-tight">
                        {school.name}
                      </h3>
                      <p className="text-xs text-muted-foreground mt-1 inline-flex items-center gap-0.5">
                        <MapPin size={10} /> {school.location}
                      </p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-border/60 flex items-center justify-between text-xs">
                        {school.fees && (
                          <span className="text-muted-foreground font-medium">
                            {String(school.fees).slice(0, 20)}...
                          </span>
                        )}
                        <Link
                          to="/schools"
                          className="font-semibold text-cta"
                          style={{ color: "var(--color-cta)" }}
                        >
                          View Profile
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Related Scholarships Cross-Link Section */}
            <div className="mt-8 border-t border-border pt-6 mb-12">
              <h2 className="font-display text-lg text-primary font-semibold mb-4 inline-flex items-center gap-2">
                <Award size={18} /> Related Scholarships & Funding
              </h2>
              {isScholarshipsLoading && (
                <p className="text-xs text-muted-foreground">Finding funding…</p>
              )}
              {!isScholarshipsLoading && relatedScholarships.length === 0 && (
                <p className="text-sm text-muted-foreground bg-muted/30 rounded-2xl p-4 border border-dashed border-border">
                  No active scholarships match this pathway right now. Check back soon.
                </p>
              )}
              {!isScholarshipsLoading && relatedScholarships.length > 0 && (
                <div className="grid gap-4 md:grid-cols-2">
                  {relatedScholarships.slice(0, 2).map((s: any) => (
                    <div
                      key={s.id || s.slug}
                      className="rounded-2xl border border-border bg-card p-4 flex flex-col justify-between hover:shadow-sm transition-shadow"
                    >
                      <div>
                        <div className="flex justify-between items-start">
                          <span className="text-[9px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-full border border-border bg-muted/30">
                            {s.sponsor} Sponsored
                          </span>
                          {s.application_window && (
                            <span
                              className="text-[10px] text-growth font-semibold"
                              style={{ color: "var(--color-growth)" }}
                            >
                              {s.application_window}
                            </span>
                          )}
                        </div>
                        <h3 className="font-display text-sm text-primary font-semibold mt-2">
                          {s.name}
                        </h3>
                        <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                          {s.description}
                        </p>
                      </div>
                      <div className="mt-4 pt-3 border-t border-border/60 flex items-center justify-between text-xs">
                        <span className="text-muted-foreground font-medium line-clamp-1 max-w-[200px]">
                          Eligible: {(s.eligibility ?? "").slice(0, 30)}...
                        </span>
                        <Link
                          to="/scholarships"
                          className="font-semibold text-cta"
                          style={{ color: "var(--color-cta)" }}
                        >
                          Learn More
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Side: Sticky AI Mentor (Sefaria style) */}
          {chatOpen && (
            <div className="hidden xl:block w-[400px] shrink-0 sticky top-4 h-[calc(100vh-140px)] border border-border rounded-2xl overflow-hidden shadow-sm bg-card">
              <DipaChat
                contextType="career"
                context={{ careerName: c.name, careerSummary: c.summary ?? undefined }}
                threadKey={`career-${c.slug}`}
                title={`Ask about ${c.name}`}
                suggestions={[
                  `What does a typical day as a ${c.name} look like?`,
                  `What subjects should I focus on now?`,
                  `How do I start a ${c.name} career in Ghana?`,
                ]}
                onClose={() => setChatOpen(false)}
                embedded={true}
              />
            </div>
          )}
        </div>

        {/* Floating Panel / Drawer for Mobile & Tablet */}
        {chatOpen && (
          <div className="xl:hidden fixed inset-y-0 right-0 w-full max-w-md bg-background border-l border-border z-50 flex flex-col shadow-2xl animate-in slide-in-from-right duration-250">
            <DipaChat
              contextType="career"
              context={{ careerName: c.name, careerSummary: c.summary ?? undefined }}
              threadKey={`career-${c.slug}`}
              title={`Ask about ${c.name}`}
              suggestions={[
                `What does a typical day as a ${c.name} look like?`,
                `What subjects should I focus on now?`,
                `How do I start a ${c.name} career in Ghana?`,
              ]}
              onClose={() => setChatOpen(false)}
              embedded={true}
            />
          </div>
        )}

        {!chatOpen && (
          <button
            onClick={() => setChatOpen(true)}
            className="fixed bottom-5 right-5 z-40 rounded-full px-5 py-3 text-sm font-semibold shadow-lg inline-flex items-center gap-2 hover:opacity-90 transition-opacity cursor-pointer"
            style={{
              backgroundColor: "var(--color-primary)",
              color: "var(--color-primary-foreground)",
            }}
          >
            <MessageCircle size={16} /> Ask Dipa
          </button>
        )}
      </PremiumFeatureGuard>
    </AppLayout>
  );
}

function Section({
  icon: Icon,
  title,
  children,
  tone,
}: {
  icon: typeof BookOpen;
  title: string;
  children: ReactNode;
  tone?: "growth" | "destructive";
}) {
  const color =
    tone === "growth"
      ? "var(--color-growth)"
      : tone === "destructive"
        ? "var(--color-destructive)"
        : "var(--color-primary)";
  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <h2
        className="font-display text-base font-semibold inline-flex items-center gap-2 mb-3"
        style={{ color }}
      >
        <Icon size={16} /> {title}
      </h2>
      {children}
    </section>
  );
}

function RouteList({ items }: { items?: string[] }) {
  if (!items || items.length === 0) return <Empty />;
  return (
    <ul className="space-y-1.5 text-sm text-muted-foreground">
      {items.map((u) => (
        <li key={u}>• {u}</li>
      ))}
    </ul>
  );
}

function Empty() {
  return (
    <p className="text-xs text-muted-foreground italic">Not a primary route for this pathway.</p>
  );
}
