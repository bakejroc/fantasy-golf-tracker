# Google sign-in for private staging

Follow the schema order in the README first. Use a dedicated project. The signup trigger rejects all providers except Google, and only an enabled invitation for the exact email can create a user. This setup supports Gmail and Google Workspace addresses. A third-party email used to register a personal Google account without a Workspace hosted domain cannot access data.

## Connect the consoles

1. Keep the Google Auth Platform app in External testing. Use only basic sign-in scopes (openid, email and profile). Create a Web application client with the exact authorised redirect URI shown by Supabase, `https://<project-ref>.supabase.co/auth/v1/callback`.
2. In Supabase Authentication, set the site URL to `http://localhost:3000`. Use the same origin for local testing and avoid wildcard redirects. Keep new sign-ups on for the first Google sign-in. Keep anonymous sign-ins and manual linking off. Disable Email and leave other providers off.
3. Enter the Google client ID and secret directly in the Supabase Google provider settings. Leave nonce checks enabled and email required. Keep credentials out of git, browser variables, chat and logs. See the [Supabase Google setup guide](https://supabase.com/docs/guides/auth/social-sign-in/auth-google).
4. Add approved Google test users in the console. The database invitation is required even if Google allows other accounts to reach the callback.

## Manage access

Run statements as the database owner in the private SQL editor. Replace the example with the approved lowercase address and role. Keep real addresses out of this repository. No email is sent.

```sql
insert into fgt_private.invitations (email, tracker_role)
values ('member@example.test', 'viewer');
```

The first sign-in binds the invitation to the Supabase user ID. To revoke access, keep that binding and disable the invitation.

```sql
update fgt_private.invitations set enabled = false where email = 'member@example.test';
```

To change roles, update the invitation and the trusted Auth metadata together. Ask the member to sign out and back in. Never grant roles in user-editable metadata.

```sql
begin;
update fgt_private.invitations set tracker_role = 'editor' where email = 'member@example.test';
update auth.users u
set raw_app_meta_data = u.raw_app_meta_data || jsonb_build_object('fantasy_golf_role', i.tracker_role)
from fgt_private.invitations i
where u.id = i.user_id and i.email = 'member@example.test';
commit;
```

All eight tracker tables recheck membership on every request. Revocation blocks subsequent database access even with a cached session. It cannot retract data already displayed. Use the same browser for the entire [PKCE flow](https://supabase.com/docs/guides/auth/sessions/pkce-flow). Test sign-in, reload, sign-out and a denied account before considering any release.
