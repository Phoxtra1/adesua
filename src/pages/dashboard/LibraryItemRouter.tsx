import { useParams } from "react-router-dom";
import { useApp } from "@/lib/store";
import BookReader from "./BookReader";
import LearnerReader from "./LearnerReader";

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

  // Adesua Original lessons always open in the guided lesson reader.
  if (book.kind === "adesua") {
    return <LearnerReader />;
  }

  // External source: go straight to the supplied link.
  if (book.kind === "external") {
    const externalTarget = book.externalUrl || book.fileName;
    if (externalTarget && externalTarget.startsWith("http")) {
      window.location.href = externalTarget;
      return null;
    }
  }

  // Everything else is a book publication.
  return <BookReader />;
}
