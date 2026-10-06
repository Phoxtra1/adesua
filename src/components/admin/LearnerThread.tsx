import { useEffect, useState } from "react";
import { appwrite, Query } from "@/lib/appwrite";
import { MessageSquare } from "lucide-react";

type Entry = { id: string; who: "admin" | "learner"; text: string; at: string; docs?: number };

/** Live conversation between admin and one learner, read straight from the database. */
export function LearnerThread({ userId }: { userId: string }) {
  const [entries, setEntries] = useState<Entry[]>([]);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      const [toUser, fromUser] = await Promise.all([
        appwrite.listDocuments("notifications", [Query.equal("user_id", userId), Query.orderDesc("$createdAt"), Query.limit(50)]),
        appwrite.listDocuments("notifications", [Query.equal("from_user_id", userId), Query.equal("to_admin", true), Query.orderDesc("$createdAt"), Query.limit(50)]),
      ]);
      const list: Entry[] = [];
      const seenReplies = new Set<string>();
      for (const d of toUser.documents) {
        if (d.kind === "verification" || d.needs_response || d.response_json) {
          list.push({ id: d.$id, who: "admin", text: d.body || d.title, at: d.$createdAt });
        }
        if (d.response_json) {
          try {
            const r = JSON.parse(d.response_json);
            const key = `${r.message}|${String(r.at).slice(0, 16)}`;
            seenReplies.add(key);
            list.push({ id: d.$id + "-r", who: "learner", text: r.message || "(documents only)", at: r.at || d.$updatedAt, docs: r.docs?.length });
          } catch { /* ignore malformed */ }
        }
      }
      for (const d of fromUser.documents) {
        const key = `${d.body}|${String(d.$createdAt).slice(0, 16)}`;
        if (seenReplies.has(key)) continue;
        list.push({ id: d.$id, who: "learner", text: d.body, at: d.$createdAt });
      }
      list.sort((a, b) => String(a.at).localeCompare(String(b.at)));
      if (alive) setEntries(list);
    };
    load();
    const t = setInterval(load, 8000);
    return () => { alive = false; clearInterval(t); };
  }, [userId]);

  if (entries.length === 0) return null;
  return (
    <div className="mt-3 rounded-xl border bg-muted/40 p-3 space-y-2 max-h-56 overflow-y-auto">
      <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
        <MessageSquare className="h-3.5 w-3.5" /> Messages
      </p>
      {entries.map((e) => (
        <div key={e.id} className={`rounded-lg p-2 text-xs ${e.who === "learner" ? "bg-primary/10 text-foreground" : "bg-card text-foreground border"}`}>
          <p className="text-[10px] font-semibold text-muted-foreground">
            {e.who === "learner" ? "Learner reply" : "You"} · {e.at ? new Date(e.at).toLocaleString() : ""}
            {e.docs ? ` · ${e.docs} document(s)` : ""}
          </p>
          <p className="whitespace-pre-wrap">{e.text}</p>
        </div>
      ))}
    </div>
  );
}
