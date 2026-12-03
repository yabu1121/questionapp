delete from users where email is null or hashed_password is null;

alter table users
    drop column profile_completed_at,
    drop column gender,
    drop column prefecture,
    drop column birth_month,
    drop column birth_year,
    modify email varchar(255) not null,
    modify hashed_password varchar(255) not null;
