import { createFileRoute } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/settings")({
  head: () => ({ meta: [{ title: "Settings — NexusStock" }] }),
  component: Settings,
});

function Settings() {
  return (
    <div className="space-y-6 max-w-4xl">
      <Section
        title="Company Profile"
        description="How your organization appears across the platform."
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Company name" defaultValue="Nexus Trading Co." />
          <Field label="Tax ID" defaultValue="EU-9982-441" />
          <Field label="Primary email" defaultValue="ops@nexus-trading.io" />
          <Field label="Phone" defaultValue="+1 (415) 555-0190" />
        </div>
      </Section>

      <Section title="Inventory Preferences" description="Defaults that affect stock alerts and reporting.">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Low stock threshold" defaultValue="5" />
          <Field label="Default currency" defaultValue="USD" />
        </div>
        <Toggle
          title="Email me on low stock"
          description="Receive a digest every morning when items dip below threshold."
          defaultChecked
        />
        <Toggle
          title="Expiration warnings"
          description="Flag batches with less than 30 days remaining."
          defaultChecked
        />
        <Toggle title="Auto-generate POs" description="Draft purchase orders when stock runs low." />
      </Section>

      <Section title="Team & Roles" description="Who can access this workspace.">
        <div className="space-y-3">
          {[
            { name: "Marcus Sterling", role: "Admin", email: "marcus@nexus-trading.io" },
            { name: "Priya Reddy", role: "Staff", email: "priya@nexus-trading.io" },
            { name: "Jonas Lindqvist", role: "Viewer", email: "jonas@nexus-trading.io" },
          ].map((u) => (
            <div
              key={u.email}
              className="flex items-center justify-between p-3 rounded-xl border border-border bg-secondary/30"
            >
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-full bg-gradient-to-br from-primary to-primary-glow text-primary-foreground font-semibold text-sm grid place-items-center">
                  {u.name
                    .split(" ")
                    .map((w) => w[0])
                    .join("")}
                </div>
                <div>
                  <p className="text-sm font-semibold">{u.name}</p>
                  <p className="text-xs text-muted-foreground">{u.email}</p>
                </div>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded bg-primary/10 text-primary">
                {u.role}
              </span>
            </div>
          ))}
        </div>
        <Button variant="outline" size="sm">Invite member</Button>
      </Section>

      <div className="flex justify-end gap-3">
        <Button variant="outline">Cancel</Button>
        <Button className="shadow-glow" onClick={() => toast.success("Settings saved")}>
          Save changes
        </Button>
      </div>
    </div>
  );
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-card rounded-2xl border border-border shadow-soft p-5 md:p-6 space-y-5">
      <div>
        <h2 className="font-bold">{title}</h2>
        <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
      </div>
      {children}
    </div>
  );
}

function Field({ label, defaultValue }: { label: string; defaultValue?: string }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs">{label}</Label>
      <Input defaultValue={defaultValue} />
    </div>
  );
}

function Toggle({
  title,
  description,
  defaultChecked,
}: {
  title: string;
  description: string;
  defaultChecked?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-1">
      <div>
        <p className="text-sm font-medium">{title}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <Switch defaultChecked={defaultChecked} />
    </div>
  );
}
