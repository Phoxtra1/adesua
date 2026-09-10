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

  const hasDocFile = Boolean(
    (book.externalUrl && book.externalUrl.trim().length > 0) ||
      (book.fileName && book.fileName.trim().length > 0),
  );

  // If a PDF/EPUB document URL is attached, open in BookReader viewer
  if (hasDocFile) {
    return <BookReader />;
  }

  // Text, lesson, and chapter-based published books open in LearnerReader
  return <LearnerReader />;
}
