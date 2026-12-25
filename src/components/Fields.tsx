import { useId, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function Field({ label, ...props }: { label: string } & React.ComponentProps<"input">) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-xs">{label}</Label>
      <Input id={id} {...props} />
    </div>
  );
}

export function Choice({ label, children, ...props }: { label: string } & React.ComponentProps<"select">) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-xs">{label}</Label>
      <select
        id={id}
        className="h-9 w-full rounded-md border border-input bg-card px-3 text-sm outline-none focus-visible:ring-1 focus-visible:ring-ring"
        {...props}
      >
        {children}
      </select>
    </div>
  );
}

/** A pop-up form. It closes only when `onSave` says the change worked, so nothing typed is lost. */
export function FormDialog({ title, description, saveLabel = "Save", onClose, onSave, children }: {
  title: string;
  description: string;
  saveLabel?: string;
  onClose: () => void;
  onSave: (form: FormData) => Promise<boolean>;
  children: ReactNode;
}) {
  const [saving, setSaving] = useState(false);
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (saving) return;
            setSaving(true);
            const saved = await onSave(new FormData(e.currentTarget));
            setSaving(false);
            if (saved) onClose();
          }}
        >
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          {children}
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving…" : saveLabel}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export interface Question {
  title: string;
  description: string;
  action: string;
  run: () => unknown;
}

export function Confirm({ question, onClose }: { question: Question | null; onClose: () => void }) {
  return (
    <AlertDialog open={!!question} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{question?.title}</AlertDialogTitle>
          <AlertDialogDescription>{question?.description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep it</AlertDialogCancel>
          <AlertDialogAction onClick={question?.run}>{question?.action}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export const text = (form: FormData, name: string) => String(form.get(name) ?? "").trim();
/** An empty box is NaN, not 0, so the rules can refuse it. */
export const number = (form: FormData, name: string) => (text(form, name) === "" ? NaN : Number(text(form, name)));

export function Empty({ children }: { children: ReactNode }) {
  return <p className="px-6 py-10 text-center text-sm text-muted-foreground">{children}</p>;
}
