import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Copy, Check, ShieldCheck, Landmark, Globe, Layers, Key } from "lucide-react";
import { toast } from "sonner";

interface LtiManagerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function LtiManager({ open, onOpenChange }: LtiManagerProps) {
  const [platform, setPlatform] = useState<"canvas" | "moodle" | "blackboard" | "schoology">("canvas");
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const ltiConfig = {
    target_link_uri: `${window.location.origin}/api/lti/launch`,
    openid_connect_initiation_url: `${window.location.origin}/api/lti/login`,
    public_keyset_url: `${window.location.origin}/api/lti/jwks`,
    deep_linking_url: `${window.location.origin}/api/lti/deep-link`,
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(label);
    toast.success(`${label} copied to clipboard!`);
    setTimeout(() => setCopiedField(null), 2000);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="display text-xl font-bold flex items-center gap-2">
            <Landmark className="h-5 w-5 text-[#5B3E96]" /> LMS Standard Compliance — LTI 1.3 Tool Provider
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Connect Adesua directly to university learning systems (Canvas, Moodle, Blackboard) for single sign-on and grade sync.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 mt-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-slate-700">Select LMS Platform</Label>
            <div className="grid grid-cols-4 gap-2">
              {(["canvas", "moodle", "blackboard", "schoology"] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPlatform(p)}
                  className={`py-2 px-3 text-xs font-bold rounded-xl border transition-all text-center capitalize ${
                    platform === p
                      ? "border-[#5B3E96] bg-purple-50 text-[#5B3E96] ring-1 ring-[#5B3E96]"
                      : "border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200/80 text-xs">
            <h4 className="font-bold text-slate-900 flex items-center gap-1.5">
              <Key className="h-4 w-4 text-[#5B3E96]" /> LTI 1.3 Integration Credentials for {platform.toUpperCase()}
            </h4>

            <div className="space-y-2">
              <div>
                <Label className="text-[11px] font-bold text-slate-600">Target Launch URI</Label>
                <div className="flex gap-2 mt-1">
                  <Input readOnly value={ltiConfig.target_link_uri} className="h-8 text-[11px] font-mono bg-white" />
                  <Button size="sm" variant="outline" className="h-8 text-[10px]" onClick={() => copyToClipboard(ltiConfig.target_link_uri, "Launch URI")}>
                    {copiedField === "Launch URI" ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                  </Button>
                </div>
              </div>

              <div>
                <Label className="text-[11px] font-bold text-slate-600">OpenID Connect Initiation URL</Label>
                <div className="flex gap-2 mt-1">
                  <Input readOnly value={ltiConfig.openid_connect_initiation_url} className="h-8 text-[11px] font-mono bg-white" />
                  <Button size="sm" variant="outline" className="h-8 text-[10px]" onClick={() => copyToClipboard(ltiConfig.openid_connect_initiation_url, "Initiation URL")}>
                    {copiedField === "Initiation URL" ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                  </Button>
                </div>
              </div>

              <div>
                <Label className="text-[11px] font-bold text-slate-600">Public Keyset (JWKS) URL</Label>
                <div className="flex gap-2 mt-1">
                  <Input readOnly value={ltiConfig.public_keyset_url} className="h-8 text-[11px] font-mono bg-white" />
                  <Button size="sm" variant="outline" className="h-8 text-[10px]" onClick={() => copyToClipboard(ltiConfig.public_keyset_url, "JWKS URL")}>
                    {copiedField === "JWKS URL" ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                  </Button>
                </div>
              </div>
            </div>
          </div>

          <div className="p-3 bg-purple-50 border border-purple-100 rounded-xl flex items-center justify-between text-xs">
            <span className="text-purple-950 text-[11px] font-medium">
              ✨ Canvas / Moodle Gradebook sync enabled: Dipa activity scores transmit directly to LMS gradebooks.
            </span>
            <Badge className="bg-[#5B3E96] text-white">LTI 1.3 Ready</Badge>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
