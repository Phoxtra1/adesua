import { useParams } from "react-router-dom";
import { useApp } from "@/lib/store";
import BookReader from "./BookReader";
import LearnerReader from "./LearnerReader";
import { PlanAccessGate } from "@/components/user/PlanAccessGate";
import { resolveCategory } from "@/lib/libraryCategories";

/**
 * Two readers, two kinds of content:
 * - Adesua Original lessons (ICT, Law & Ethics, L & G) -> LearnerReader
 * - Books (novels, poems, drama, stories, general, external) -> BookReader
 */
export default function LibraryItemRouter() {
  const { id } = useParams<{ id: string }>();
  const books = useApp((s) => s.books);
  const book = books.find((b) => b.id === id);

  if (!book) {
    return <BookReader />;
  }

  // External source: go straight to the supplied link.
  if (book.kind === "external") {
    const externalTarget = book.externalUrl || book.fileName;
    if (externalTarget && externalTarget.startsWith("http")) {
      window.location.href = externalTarget;
      return null;
    }
  }

  // Adesua Original ICT lessons and ICT publications both sit behind Basic.
  const reader = book.kind === "adesua" ? <LearnerReader /> : <BookReader />;
  if (resolveCategory(book) === "ict") {
    return (
      <PlanAccessGate activeKey="library" feature="ICT MasterClass" requiredTier="basic">
        {reader}
      </PlanAccessGate>
    );
  }

  return reader;
}
