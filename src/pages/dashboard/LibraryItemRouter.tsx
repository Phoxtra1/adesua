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

  // 1. Explicit Content Kind checks:
  // Items published via Book Form (kind: "third_party" or "external") use BookReader.
  if (book.kind === "third_party" || book.kind === "external") {
    return <BookReader />;
  }

  // Items published via Materials Form (kind: "adesua") use LearnerReader.
  if (book.kind === "adesua") {
    return <LearnerReader />;
  }

  const cat = (book.category || "").toLowerCase();
  const title = (book.title || "").toLowerCase();

  // 2. Fallback category/title inspections
  const isPureLearningMaterial =
    cat.includes("ict") ||
    cat.includes("law") ||
    cat.includes("ethics") ||
    cat.includes("leadership") ||
    cat.includes("governance") ||
    cat.includes("l & g") ||
    cat.includes("masterclass") ||
    title.includes("ict") ||
    (Boolean(book.raw?.trim()) &&
      !cat.includes("novel") &&
      !cat.includes("poem") &&
      !cat.includes("drama") &&
      !cat.includes("story"));

  if (isPureLearningMaterial) {
    return <LearnerReader />;
  }

  // Standalone literature books (Novels, Poems, Drama, Stories, General Books) use BookReader
  return <BookReader />;
}
