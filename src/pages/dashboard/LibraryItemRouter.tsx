import { useParams } from "react-router-dom";
import { useApp } from "@/lib/store";
import BookReader from "./BookReader";
import LearnerReader from "./LearnerReader";

export default function LibraryItemRouter() {
  const { id } = useParams<{ id: string }>();
  const books = useApp((s) => s.books);
  const book = books.find((b) => b.id === id);

  if (!book) {
    return <BookReader />;
  }

  // Standalone books (Novels, Poems, Drama, Stories, General Books, third_party, external, uploaded files) use BookReader
  if (
    book.kind === "third_party" ||
    book.kind === "external" ||
    Boolean(book.fileName || book.externalUrl) ||
    ["novels", "poems", "drama", "stories", "general", "novel", "poem", "play"].some((k) =>
      (book.category || "").toLowerCase().includes(k)
    )
  ) {
    return <BookReader />;
  }

  // Pure learning materials (ICT MasterClass, Law & Ethics, Leadership & Governance, learning materials) use LearnerReader
  return <LearnerReader />;
}
