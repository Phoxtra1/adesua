import { FileText, Download } from "lucide-react";
import { Button } from "@/components/ui/button";

export type Deliverable = {
  id: string;
  name: string;
  type: "dataset" | "report" | "document";
  projectId: string;
  size: string;
  uploadDate: string;
  status: "available" | "pending";
  downloadUrl?: string;
};

interface DeliverableCardProps {
  deliverable: Deliverable;
  onDownload: (id: string) => void;
}

export function DeliverableCard({ deliverable, onDownload }: DeliverableCardProps) {
  return (
    <div className="flex items-center justify-between p-3 rounded-xl bg-muted/30">
      <div className="flex items-center gap-3">
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${deliverable.type === "dataset" ? "bg-gold/10" : deliverable.type === "report" ? "bg-info/10" : "bg-success/10"}`}>
          <FileText className={`h-5 w-5 ${deliverable.type === "dataset" ? "text-gold" : deliverable.type === "report" ? "text-info" : "text-success"}`} />
        </div>
        <div>
          <p className="text-sm font-medium text-foreground">{deliverable.name}</p>
          <p className="text-xs text-muted-foreground">{deliverable.size} • {deliverable.uploadDate}</p>
        </div>
      </div>
      {deliverable.status === "available" ? (
        <Button variant="ghost" size="sm" onClick={() => onDownload(deliverable.id)}>
          <Download className="h-4 w-4" />
        </Button>
      ) : (
        <span className="text-xs text-muted-foreground">Pending</span>
      )}
    </div>
  );
}
