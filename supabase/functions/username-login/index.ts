import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const respond = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

Deno.serve(async (request) => {
  if (request.method !== "POST") return respond({ error: "Method not allowed" }, 405);

  let username: string;
  let password: string;
  try {
    const body = await request.json();
    username = typeof body.username === "string" ? body.username.trim().toLowerCase() : "";
    password = typeof body.password === "string" ? body.password : "";
  } catch {
    return respond({ error: "Username or password is incorrect" }, 400);
  }

  if (!/^[a-z0-9_]{3,30}$/.test(username) || !password || password.length > 256) {
    return respond({ error: "Username or password is incorrect" }, 400);
  }

  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anonKey || !serviceRoleKey) {
    console.error("Username login is missing Supabase configuration");
    return respond({ error: "Sign in is temporarily unavailable" }, 500);
  }

  const admin = createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const auth = createClient(url, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: profile, error: profileError } = await admin
    .from("profiles")
    .select("id")
    .eq("username", username)
    .maybeSingle();
  if (profileError || !profile) return respond({ error: "Username or password is incorrect" }, 401);

  const { data: userResult, error: userError } = await admin.auth.admin.getUserById(profile.id);
  const email = userResult.user?.email;
  if (userError || !email) return respond({ error: "Username or password is incorrect" }, 401);

  const { data, error } = await auth.auth.signInWithPassword({ email, password });
  if (error || !data.session) return respond({ error: "Username or password is incorrect" }, 401);

  return respond({
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
  });
});
