import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url: string | undefined = import.meta.env.NEXT_PUBLIC_SUPABASE_URL;
const key: string | undefined = import.meta.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** With both settings filled in, the shop lives in Supabase and staff sign in. Without them, it lives in this browser. */
export const isShared = Boolean(url && key);

let client: SupabaseClient | undefined;
/** Made on first use, so building the page on a server never opens a connection. */
export const supabase = () => (client ??= createClient(url!, key!));
