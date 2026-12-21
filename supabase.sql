-- Execute este script no SQL Editor do seu projeto Supabase.
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  price numeric(10,2) not null check (price >= 0),
  category text not null default 'Outros',
  image_url text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.products enable row level security;

-- Catálogo público: visitantes só podem ver produtos ativos.
create policy "Public can view active products"
on public.products for select
using (active = true);

-- Somente o e-mail administrativo autorizado pode gerenciar produtos.
create policy "Admin can manage products"
on public.products for all
to authenticated
using (lower(auth.jwt() ->> 'email') = 'mimimovariedades@gmail.com')
with check (lower(auth.jwt() ->> 'email') = 'mimimovariedades@gmail.com');

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-photos', 'product-photos', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create policy "Public can view product photos"
on storage.objects for select
using (bucket_id = 'product-photos');

create policy "Admin can upload product photos"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'product-photos'
  and lower(auth.jwt() ->> 'email') = 'mimimovariedades@gmail.com'
);

create policy "Admin can update product photos"
on storage.objects for update
to authenticated
using (
  bucket_id = 'product-photos'
  and lower(auth.jwt() ->> 'email') = 'mimimovariedades@gmail.com'
)
with check (
  bucket_id = 'product-photos'
  and lower(auth.jwt() ->> 'email') = 'mimimovariedades@gmail.com'
);

create policy "Admin can delete product photos"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'product-photos'
  and lower(auth.jwt() ->> 'email') = 'mimimovariedades@gmail.com'
);
