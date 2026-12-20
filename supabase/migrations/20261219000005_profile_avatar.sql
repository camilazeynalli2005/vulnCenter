-- Profil avatarı için kullanıcı bağlantısı.
alter table users add column if not exists avatar_url text;
