import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { useApp } from "@/lib/store";
import { Logo } from "@/components/site/Logo";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Clock, FileUp, LogOut, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

export default function Pending() {
  const navigate = useNavigate();
  const user = useApp((s) => s.users.find((u) => u.id === s.currentUserId));
  const notifications = useApp((s) => s.notifications);
  const respond = useApp((s) => s.respondToRequest);
  const signOut = useApp((s) => s.signOut);
  const [message, setMessage] = useState("");
  const [docs, setDocs] = useState<{ name: string; dataUrl: string }[]>([]);

  if (!user) {
    navigate("/");
    return null;
  }
  if (user.status === "approved") {
    navigate(user.accountType === "admin" ? "/admin" : "/dashboard");
    return null;
  }

  const request = notifications.find(
    (n) => n.audience === user.id && n.needsResponse,
  );

  const onFiles = (files: FileList | null) => {
    if (!files) return;
    Array.from(files).forEach((f) => {
      const reader = new FileReader();
      reader.onload = () =>
        setDocs((d) => [...d, { name: f.name, dataUrl: String(reader.result) }]);
      reader.readAsDataURL(f);
    });
  };

  return (
    <div className="soft-bg flex min-h-screen flex-col">
      <header className="flex items-center justify-between px-6 py-5">
        <Logo />
        <Button
          variant="ghost"
          onClick={() => {
            signOut();
            navigate("/");
          }}
        >
          <LogOut className="mr-2 h-4 w-4" /> Sign out
        </Button>
      </header>

      <main className="mx-auto w-full max-w-xl flex-1 px-6 pb-16">
        <div className="surface rise-in p-8">
          <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-gold/20">
            <Clock className="h-6 w-6 text-action" />
          </div>
          <h1 className="display text-2xl font-semibold">
            {user.status === "rejected"
              ? "Application not approved"
              : "Your account is awaiting approval"}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {user.status === "rejected"
              ? "An administrator reviewed your application and could not approve it. You may respond with further details below."
              : "An administrator is reviewing your details. You will be notified here as soon as your workspace opens."}
          </p>

          <dl className="mt-6 grid grid-cols-2 gap-4 rounded-xl border bg-muted/40 p-4 text-sm">
            <div>
              <dt className="text-xs text-muted-foreground">Adesua ID</dt>
              <dd className="font-mono font-semibold">{user.adesuaId}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Recovery code</dt>
              <dd className="font-mono font-semibold">{user.recoveryCode}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Institution</dt>
              <dd className="font-medium">{user.institution}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Level</dt>
              <dd className="font-medium">{user.level}</dd>
            </div>
          </dl>

          {request && (
            <div className="mt-6 space-y-3 rounded-xl border border-action/40 bg-action/5 p-4">
              <p className="flex items-center gap-2 text-sm font-semibold">
                <ShieldCheck className="h-4 w-4 text-action" /> Verification
                requested
              </p>
              <p className="text-sm text-muted-foreground">{request.body}</p>
              <Textarea
                placeholder="Write your response…"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
              <label className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
                <FileUp className="h-4 w-4" />
                Attach documents
                <input
                  type="file"
                  multiple
                  className="hidden"
                  onChange={(e) => onFiles(e.target.files)}
                />
              </label>
              {docs.map((d) => (
                <p key={d.name} className="text-xs text-muted-foreground">
                  · {d.name}
                </p>
              ))}
              <Button
                className="action-bg"
                onClick={() => {
                  respond(request.id, message, docs);
                  setMessage("");
                  setDocs([]);
                  toast.success("Response sent to the review team");
                }}
              >
                Send response
              </Button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
