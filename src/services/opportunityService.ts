import type { Opportunity } from "@/lib/types";

/** Opportunities are sourced live from the database — no seeded/demo records. */
export const INITIAL_OPPORTUNITIES: Opportunity[] = [];

export const opportunityService = {
  getPublishedOpportunities(all: Opportunity[]): Opportunity[] {
    return (all || []).filter((o) => o.published && o.status === "published");
  },

  filterOpportunities(
    opportunities: Opportunity[],
    query?: string,
    category?: string,
    country?: string,
    locationMode?: string,
    status?: string
  ): Opportunity[] {
    return opportunities.filter((opp) => {
      if (query && query.trim()) {
        const q = query.toLowerCase();
        const matchesName = opp.name.toLowerCase().includes(q);
        const matchesProvider = opp.provider.toLowerCase().includes(q);
        const matchesDesc = opp.description.toLowerCase().includes(q);
        const matchesCat = opp.category.toLowerCase().includes(q);
        const matchesCountry = opp.country.toLowerCase().includes(q);
        if (!matchesName && !matchesProvider && !matchesDesc && !matchesCat && !matchesCountry) {
          return false;
        }
      }

      if (category && category !== "all" && category !== "All Categories") {
        if (opp.category.toLowerCase() !== category.toLowerCase()) return false;
      }

      if (country && country !== "all" && country !== "All Countries") {
        const cLower = country.toLowerCase();
        if (cLower === "ghana" && !opp.country.toLowerCase().includes("ghana")) return false;
        if (cLower !== "ghana" && !opp.country.toLowerCase().includes(cLower)) return false;
      }

      if (locationMode && locationMode !== "all" && locationMode !== "All Modes") {
        if (opp.locationMode?.toLowerCase() !== locationMode.toLowerCase()) return false;
      }

      if (status && status !== "all" && status !== "All Statuses") {
        if (opp.status.toLowerCase() !== status.toLowerCase()) return false;
      }

      return true;
    });
  },
};
