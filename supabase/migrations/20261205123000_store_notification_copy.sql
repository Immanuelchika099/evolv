alter table public.notification_delivery_log
  add column if not exists title text,
  add column if not exists body text;

comment on column public.notification_delivery_log.title is 'Notification title shown in the in-app notification history.';
comment on column public.notification_delivery_log.body is 'Notification body shown in the in-app notification history.';
