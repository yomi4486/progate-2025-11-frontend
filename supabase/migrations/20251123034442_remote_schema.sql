revoke delete on table "public"."messages" from "anon";

revoke insert on table "public"."messages" from "anon";

revoke references on table "public"."messages" from "anon";

revoke select on table "public"."messages" from "anon";

revoke trigger on table "public"."messages" from "anon";

revoke truncate on table "public"."messages" from "anon";

revoke update on table "public"."messages" from "anon";

revoke delete on table "public"."messages" from "authenticated";

revoke insert on table "public"."messages" from "authenticated";

revoke references on table "public"."messages" from "authenticated";

revoke select on table "public"."messages" from "authenticated";

revoke trigger on table "public"."messages" from "authenticated";

revoke truncate on table "public"."messages" from "authenticated";

revoke update on table "public"."messages" from "authenticated";

revoke delete on table "public"."messages" from "service_role";

revoke insert on table "public"."messages" from "service_role";

revoke references on table "public"."messages" from "service_role";

revoke select on table "public"."messages" from "service_role";

revoke trigger on table "public"."messages" from "service_role";

revoke truncate on table "public"."messages" from "service_role";

revoke update on table "public"."messages" from "service_role";

alter table "public"."likes" drop constraint "likes_user_id_fkey";

create table "public"."tags_index" (
    "id" uuid not null default gen_random_uuid(),
    "created_at" timestamp with time zone not null default now(),
    "tag" uuid not null,
    "timeline" uuid
);


CREATE UNIQUE INDEX tags_index_pkey ON public.tags_index USING btree (id);

alter table "public"."tags_index" add constraint "tags_index_pkey" PRIMARY KEY using index "tags_index_pkey";

alter table "public"."likes" add constraint "likes_user_id_fkey1" FOREIGN KEY (user_id) REFERENCES users(id) ON UPDATE CASCADE ON DELETE CASCADE not valid;

alter table "public"."likes" validate constraint "likes_user_id_fkey1";

alter table "public"."tags_index" add constraint "tags_index_tag_fkey" FOREIGN KEY (tag) REFERENCES tags(id) ON UPDATE CASCADE ON DELETE CASCADE not valid;

alter table "public"."tags_index" validate constraint "tags_index_tag_fkey";

alter table "public"."tags_index" add constraint "tags_index_timeline_fkey" FOREIGN KEY (timeline) REFERENCES timelines(id) ON UPDATE CASCADE ON DELETE CASCADE not valid;

alter table "public"."tags_index" validate constraint "tags_index_timeline_fkey";

create policy "allow_sellect"
on "public"."likes"
as permissive
for select
to public
using (true);


create policy "only_send_author"
on "public"."messages"
as permissive
for insert
to public
with check ((auth.uid() = author));


create policy "select_only_dm_user"
on "public"."messages"
as permissive
for select
to public
using (((auth.uid() = to_user) OR (auth.uid() = author)));



