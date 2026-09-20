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

  // 1. EXTERNAL SOURCE: Redirect directly to supplied external URL
  if (book.kind === "external") {
    const externalTarget = book.externalUrl || book.fileName;
    if (externalTarget && externalTarget.startsWith("http")) {
      window.location.href = externalTarget;
      return null;
    }
  }

  // 2. BOOK (kind: "third_party"): Always opens in BookReader
  if (book.kind === "third_party") {
    return <BookReader />;
  }

  // 3. Anything with a real uploaded file (novels, poems, drama) opens in the
  // document reader so learners read the file itself, not a text summary.
  const hasFile = /^(https?:|blob:|data:)/i.test(book.fileName || book.externalUrl || "");
  if (hasFile) {
    return <BookReader />;
  }

  // 4. ADESUA ORIGINAL (kind: "adesua") without a file: guided lesson reader
  if (book.kind === "adesua") {
    return <LearnerReader />;
  }

  // Fallback category check for legacy items
  const cat = (book.category || "").toLowerCase();
  if (
    cat.includes("novel") ||
    cat.includes("poem") ||
    cat.includes("drama") ||
    cat.includes("story") ||
    cat.includes("general")
  ) {
    return <BookReader />;
  }

  return <LearnerReader />;
}
