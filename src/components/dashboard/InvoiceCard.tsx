import { Eye, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";

export type Invoice = {
  id: string;
  invoiceNumber: string;
  projectTitle: string;
  amount: number;
  currency: string;
  issueDate: string;
  dueDate: string;
  status: "paid" | "unpaid";
};

interface InvoiceCardProps {
  invoice: Invoice;
  onView: (id: string) => void;
  onPay: (id: string) => void;
}

export function InvoiceCard({ invoice, onView, onPay }: InvoiceCardProps) {
  return (
    <div className="bg-card rounded-xl border border-border/50 p-4">
      <div className="flex items-center justify-between mb-2">
        <p className="text-sm font-medium text-foreground">{invoice.invoiceNumber}</p>
        <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${invoice.status === "paid" ? "bg-success/10 text-success" : "bg-warning/10 text-warning-foreground"}`}>
          {invoice.status === "paid" ? "Paid" : "Unpaid"}
        </span>
      </div>
      <p className="text-xs text-muted-foreground mb-3">{invoice.projectTitle}</p>
      <p className="text-lg font-bold text-foreground">{invoice.currency} {invoice.amount.toLocaleString()}</p>
      <div className="flex gap-2 mt-3">
        <Button variant="ghost" size="sm" onClick={() => onView(invoice.id)}><Eye className="h-4 w-4 mr-1" />View</Button>
        {invoice.status === "unpaid" && (
          <Button variant="secondary" size="sm" onClick={() => onPay(invoice.id)}><CreditCard className="h-4 w-4 mr-1" />Pay</Button>
        )}
      </div>
    </div>
  );
}
