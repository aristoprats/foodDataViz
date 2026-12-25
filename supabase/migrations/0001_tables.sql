create table public.place_types (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  sort_order int not null,
  archived boolean not null default false
);

create table public.places (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  google_maps_url text,
  maps_link_kind text check (maps_link_kind in ('place', 'search')),
  place_type_id uuid not null references public.place_types,
  tags text[] not null default '{}',
  food_score numeric(2,1) check (food_score between 0 and 5 and food_score % 0.5 = 0),
  service_score numeric(2,1) check (service_score between 0 and 5 and service_score % 0.5 = 0),
  value_score numeric(2,1) check (value_score between 0 and 5 and value_score % 0.5 = 0),
  avoid boolean not null default false,
  closed boolean not null default false,
  notes text,
  country text,
  region text,
  city text,
  neighborhood text,
  lat double precision,
  lng double precision,
  source text not null check (source in ('excel-2023', 'manual', 'google-maps', 'beli')),
  import_key text unique,
  added_at timestamptz,
  created_by uuid,
  updated_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table public.settings (
  id int primary key default 1 check (id = 1),
  weight_food numeric not null,
  weight_service numeric not null,
  weight_value numeric not null,
  recommended_threshold numeric not null,
  check (weight_food + weight_service + weight_value = 1)
);

create table public.editors (
  user_id uuid primary key references auth.users on delete cascade,
  role text not null check (role in ('owner', 'editor')),
  added_at timestamptz not null default now()
);

create table public.change_log (
  id bigint generated always as identity primary key,
  table_name text not null,
  row_id text not null,
  action text not null,
  changed_by uuid,
  changed_at timestamptz not null default now(),
  before jsonb,
  after jsonb
);

insert into public.settings (weight_food, weight_service, weight_value, recommended_threshold)
values (0.45, 0.20, 0.35, 4.5);

insert into public.place_types (name, slug, sort_order) values
  ('Restaurant', 'restaurant', 1),
  ('Cocktail bar', 'cocktail-bar', 2),
  ('Café / coffee shop', 'cafe', 3),
  ('Bubble tea / tea shop', 'bubble-tea', 4),
  ('Bar', 'bar', 5),
  ('Bakery', 'bakery', 6),
  ('Brewery / cidery / distillery', 'brewery', 7),
  ('Dessert / ice cream', 'dessert', 8),
  ('Food hall', 'food-hall', 9),
  ('Food truck', 'food-truck', 10);

alter table public.place_types enable row level security;
alter table public.places enable row level security;
alter table public.settings enable row level security;
alter table public.editors enable row level security;
alter table public.change_log enable row level security;

grant all on public.place_types, public.places, public.settings, public.editors, public.change_log
  to service_role;
