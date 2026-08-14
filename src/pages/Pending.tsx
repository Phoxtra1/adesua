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
  const [docs, setDocs] = useState<File[]>([]);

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
    setDocs((d) => [...d, ...Array.from(files)]);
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
            <div className="mt-6 space-y-4 rounded-xl border border-action/40 bg-[#FAF6F0] p-5 shadow-xs">
              <div className="flex items-center gap-2 text-sm font-bold text-[#5B3E96] uppercase tracking-wider">
                <ShieldCheck className="h-4 w-4 text-[#5B3E96] animate-pulse" />
                <span>Verification Request Details</span>
              </div>

              <div className="bg-white border rounded-lg p-3 space-y-2">
                <p className="text-xs font-bold text-slate-800">Administrator Message Directives:</p>
                <p className="text-xs text-slate-600 leading-relaxed italic">"{request.body}"</p>
              </div>

              {/* Checklist items dynamic representation */}
              {user.requiredDocuments && user.requiredDocuments.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[10px] font-bold text-slate-700 uppercase tracking-wider">Requested Documents Checklist:</p>
                  <div className="grid gap-1.5 sm:grid-cols-2">
                    {user.requiredDocuments.map((doc) => (
                      <div key={doc} className="flex items-center gap-2 bg-white border px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700">
                        <div className="w-1.5 h-1.5 rounded-full bg-[#E87A24]" />
                        <span>{doc}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Tracker status preview */}
              <div className="border-t pt-3 space-y-2">
                <p className="text-[10px] font-bold text-slate-700 uppercase tracking-wider">Verification Flow State Tracker:</p>

                <div className="grid grid-cols-4 gap-1 text-[9px] font-bold text-center uppercase tracking-wider">
                  <div className={`p-2 rounded-lg border ${user.status === "info_requested" ? "bg-[#5B3E96] text-white border-[#5B3E96]" : "bg-white text-slate-400"}`}>
                    Info Requested
                  </div>
                  <div className={`p-2 rounded-lg border ${!request.needsResponse && user.status === "pending" && user.documents.length > 0 ? "bg-[#E87A24] text-white border-[#E87A24]" : "bg-white text-slate-400"}`}>
                    Submitted
                  </div>
                  <div className={`p-2 rounded-lg border ${user.status === "pending" ? "bg-amber-500 text-white border-amber-500" : "bg-white text-slate-400"}`}>
                    Under Review
                  </div>
                  <div className={`p-2 rounded-lg border ${(user.status as string) === "approved" ? "bg-emerald-600 text-white border-emerald-600" : user.status === "rejected" ? "bg-rose-600 text-white border-rose-600" : "bg-white text-slate-400"}`}>
                    Approved/Rejected
                  </div>
                </div>

                <div className="text-[10px] text-muted-foreground italic text-center">
                  {user.status === "info_requested" && "Status: Please upload files to respond to our request."}
                  {user.status === "pending" && "Status: Under review. Your documents are being checked by an administrator."}
                  {user.status === "rejected" && "Status: Rejected. Please check the administrator rejection notes below."}
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-800 block">Provide Response Message *</label>
                <Textarea
                  placeholder="Tell the administration team about the uploaded credentials..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="bg-white min-h-[80px]"
                />
              </div>

              {/* Drag and Drop with progress / file actions */}
              <div className="space-y-1.5">
                <p className="text-xs font-bold text-slate-800">Attach Document Scans (PDF, JPG, PNG)</p>
                <div
                  className="border border-dashed rounded-xl p-4 bg-white hover:bg-slate-50 text-center relative cursor-pointer transition-colors"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (e.dataTransfer.files) onFiles(e.dataTransfer.files);
                  }}
                >
                  <input
                    type="file"
                    multiple
                    className="absolute inset-0 opacity-0 cursor-pointer"
                    onChange={(e) => onFiles(e.target.files)}
                  />
                  <FileUp className="h-5 w-5 text-slate-400 mx-auto mb-1.5" />
                  <p className="text-xs font-bold text-slate-700">Drag & drop files or click to browse</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">Supports PDF, JPEG, PNG up to 10MB</p>
                </div>

                {docs.length > 0 && (
                  <div className="space-y-1.5 bg-white border p-3 rounded-lg">
                    <p className="text-[10px] font-bold text-slate-700 uppercase tracking-wider">Selected Scan Attachments ({docs.length}):</p>
                    {docs.map((d, i) => (
                      <div key={i} className="flex items-center justify-between p-1.5 bg-slate-50 border rounded-md text-xs">
                        <span className="truncate font-medium text-slate-600 max-w-[200px]">{d.name}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-[9px] font-bold text-emerald-600 uppercase bg-emerald-50 px-1.5 py-0.5 rounded">100% Uploaded</span>
                          <button
                            type="button"
                            onClick={() => setDocs((curr) => curr.filter((_, idx) => idx !== i))}
                            className="text-rose-600 hover:text-rose-950 font-bold px-1"
                          >
                            ×
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <Button
                className="action-bg w-full font-bold"
                onClick={async () => {
                  if (!message.trim() && docs.length === 0) {
                    toast.error("Please enter a response message or attach document files first.");
                    return;
                  }
                  await respond(request.id, message, docs);
                  setMessage("");
                  setDocs([]);
                  toast.success("Additional verification responses successfully submitted to our review team.");
                }}
              >
                Submit Response
              </Button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
