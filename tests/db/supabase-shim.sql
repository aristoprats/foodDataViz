create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;

create schema auth;

create table auth.users (
  id uuid primary key,
  email text
);

create function auth.uid() returns uuid
  language sql stable
  return nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;

grant usage on schema auth to anon, authenticated, service_role;
