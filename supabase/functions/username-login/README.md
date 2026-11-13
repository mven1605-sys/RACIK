# Username login

This function resolves a public RACIK username to its Auth user on the server, then checks the submitted password with Supabase Auth. It returns a session only after the password is valid; it never returns the account email.

Deploy it with:

```sh
pnpm exec supabase functions deploy username-login --project-ref rvkfyjfkicwtvltcdnmn
```

The hosted Supabase project must provide the standard `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` function secrets. Never expose the service role key to the browser.

In Supabase Dashboard, enable Google under **Authentication → Providers**, configure the Google OAuth client, and add the app callback URL (`https://<app-domain>/auth/callback`) to the provider's allowed redirect URLs. Keep manual identity linking disabled. Supabase automatically links verified identities that share an email, while each Google identity belongs to one Auth user.

Disable the Phone provider and phone MFA in the hosted project's Authentication settings. Local configuration also disables SMS and phone MFA in `supabase/config.toml`.
