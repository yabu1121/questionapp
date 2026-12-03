alter table users
    modify email varchar(255) null,
    modify hashed_password varchar(255) null,
    add column birth_year smallint null after birthday,
    add column birth_month tinyint null after birth_year,
    add column prefecture tinyint null after birth_month,
    add column gender varchar(10) null after prefecture,
    add column profile_completed_at datetime(6) null after gender;
