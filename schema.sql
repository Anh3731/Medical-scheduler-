create table if not exists depts(id serial primary key,code text unique not null,name text not null,data jsonb not null default '{}');
create table if not exists users(id serial primary key,username text unique not null,hash text not null,role text not null default 'staff',dept_id int references depts(id) on delete cascade,locked boolean not null default false);
create table if not exists audit(id serial primary key,at timestamptz default now(),username text,dept_code text,action text);
