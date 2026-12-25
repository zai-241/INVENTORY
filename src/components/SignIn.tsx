import { useState, type ReactNode } from "react";
import { Package } from "lucide-react";
import { Field, text } from "@/components/Fields";
import { Button } from "@/components/ui/button";
import { refresh, signIn, signOut, type Account } from "@/lib/store";

/** What a person sees instead of the shop, until they are signed in and on the staff list. */
export function SignIn({ account }: { account: Account }) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  if (account.status === "loading") return <Card title="Opening your shop…" />;
  if (account.status === "failed")
    return (
      <Card title="Your shop didn't open">
        <p role="alert" className="text-sm text-muted-foreground">{account.problem}</p>
        <Button className="w-full" onClick={refresh}>Try again</Button>
        <Button className="w-full" variant="outline" onClick={signOut}>Sign out</Button>
      </Card>
    );
  if (account.status === "not-staff")
    return (
      <Card title="You're not on the staff list">
        <p className="text-sm text-muted-foreground">
          You're signed in as {account.email}. Ask the shop's owner to add you under Settings → Staff.
        </p>
        <Button className="w-full" onClick={refresh}>Check again</Button>
        <Button className="w-full" variant="outline" onClick={signOut}>Sign out</Button>
      </Card>
    );
  return (
    <Card title="Sign in to your shop">
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          setBusy(true);
          setProblem(await signIn(text(form, "email"), String(form.get("password"))));
          setBusy(false);
        }}
      >
        <Field label="Email" name="email" type="email" autoComplete="username" required />
        <Field label="Password" name="password" type="password" autoComplete="current-password" required />
        {problem && <p role="alert" className="text-sm text-destructive">{problem}</p>}
        <Button type="submit" className="w-full shadow-glow" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</Button>
      </form>
      <p className="text-xs text-muted-foreground">No account, or forgot your password? Ask the shop's owner.</p>
    </Card>
  );
}

function Card({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <main className="min-h-screen grid place-items-center bg-background p-4 text-foreground">
      <div className="w-full max-w-sm space-y-4 rounded-2xl border border-border bg-card p-6 shadow-card">
        <div className="flex items-center gap-3">
          <div className="size-9 rounded-xl bg-gradient-to-br from-primary to-primary-glow grid place-items-center shadow-glow">
            <Package className="size-5 text-primary-foreground" />
          </div>
          <p className="text-lg font-bold tracking-tight">NexusStock</p>
        </div>
        <h1 className="font-semibold">{title}</h1>
        {children}
      </div>
    </main>
  );
}
