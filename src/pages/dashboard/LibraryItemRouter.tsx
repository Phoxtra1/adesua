import { useParams } from "react-router-dom";
import { useApp } from "@/lib/store";
import BookReader from "./BookReader";
import ThirdPartyReader from "./ThirdPartyReader";

export default function LibraryItemRouter() {
  const { id } = useParams<{ id: string }>();
  const books = useApp((s) => s.books);
  const book = books.find((b) => b.id === id);

  if (!book) {
    return <BookReader />; // BookReader has its own not-found state
  }

  // Standalone books with uploaded PDF/EPUB file use BookReader
  if ((book.kind === "third_party" || book.kind === "external") && (book.fileName || book.externalUrl)) {
    return <BookReader />;
  }

  // Learning Materials & structured text content use the interactive material reader
  return <ThirdPartyReader />;
}
