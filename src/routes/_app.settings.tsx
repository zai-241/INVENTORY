import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { Download, Upload } from "lucide-react";
import { toast } from "sonner";
import { Choice, Confirm, Field, number, text, type Question } from "@/components/Fields";
import { Button } from "@/components/ui/button";
import { emptyInventory } from "@/lib/inventory";
import { change, download, readBackup, useInventory } from "@/lib/store";

export const Route = createFileRoute("/_app/settings")({
  head: () => ({ meta: [{ title: "Settings — NexusStock" }] }),
  component: Settings,
});

const currencies = ["PHP", "USD", "EUR", "GBP", "SGD", "AED", "SAR", "MYR", "JPY"];

function Settings() {
  const inventory = useInventory();
  const { settings } = inventory;
  const file = useRef<HTMLInputElement>(null);
  const [question, setQuestion] = useState<Question | null>(null);

  const restore = async (picked: File) => {
    try {
      const backup = readBackup(await picked.text());
      setQuestion({
        title: "Replace everything with this backup?",
        description: `The backup has ${backup.products.length} products and ${backup.transactions.length} transactions. What you have now will be gone.`,
        action: "Restore backup",
        run: () => change(() => backup, "Backup restored"),
      });
    } catch (error) {
      toast.error((error as Error).message);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <form
        key={JSON.stringify(settings)}
        className="bg-card rounded-2xl border border-border shadow-soft p-5 md:p-6 space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          change(
            (s) => ({
              ...s,
              settings: {
                company: text(form, "company"),
                email: text(form, "email"),
                phone: text(form, "phone"),
                currency: text(form, "currency"),
                threshold: number(form, "threshold"),
              },
            }),
            "Settings saved",
          );
        }}
      >
        <Heading title="Your shop" description="The name and contact details are printed on receipts." />
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Shop name" name="company" required defaultValue={settings.company} />
          <Choice label="Currency" name="currency" defaultValue={settings.currency}>
            {[...new Set([settings.currency, ...currencies])].map((c) => <option key={c}>{c}</option>)}
          </Choice>
          <Field label="Email" name="email" type="email" defaultValue={settings.email} />
          <Field label="Phone" name="phone" type="tel" defaultValue={settings.phone} />
          <Field label="Reorder level for new products" name="threshold" type="number" min={0} step="1" required defaultValue={settings.threshold} />
        </div>
        <p className="text-xs text-muted-foreground">Changing the currency changes the symbol only. It doesn't convert your prices.</p>
        <div className="flex justify-end gap-3">
          <Button type="reset" variant="outline">Undo changes</Button>
          <Button type="submit" className="shadow-glow">Save changes</Button>
        </div>
      </form>

      <div className="bg-card rounded-2xl border border-border shadow-soft p-5 md:p-6 space-y-5">
        <Heading
          title="Your data"
          description="Everything is saved in this browser, on this device only. Clearing the browser's data erases it, so download a backup often."
        />
        <div className="flex flex-wrap gap-3">
          <Button
            variant="outline"
            onClick={() => download(`nexusstock-${new Date().toLocaleDateString("sv")}.json`, JSON.stringify(inventory), "application/json")}
          >
            <Download className="size-4" /> Download backup
          </Button>
          <Button variant="outline" onClick={() => file.current?.click()}>
            <Upload className="size-4" /> Restore backup
          </Button>
          <input
            ref={file}
            type="file"
            accept="application/json"
            hidden
            onChange={(e) => {
              if (e.target.files?.[0]) restore(e.target.files[0]);
              e.target.value = ""; // So the same file can be picked again
            }}
          />
          <Button
            variant="ghost"
            className="text-destructive"
            onClick={() =>
              setQuestion({
                title: "Erase everything?",
                description: "All products, suppliers, transactions and settings are removed. Only a backup can bring them back.",
                action: "Erase everything",
                run: () => change(emptyInventory, "Everything was erased"),
              })
            }
          >
            Erase everything
          </Button>
        </div>
      </div>
      <Confirm question={question} onClose={() => setQuestion(null)} />
    </div>
  );
}

function Heading({ title, description }: { title: string; description: string }) {
  return (
    <div>
      <h2 className="font-bold">{title}</h2>
      <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
    </div>
  );
}
