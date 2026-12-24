-- Supprime « À l’occasion, je vous mettrai un petit coup de polish. », déjà incluse dans la réplique 51.
-- Sans risque à relancer : seule la version courte est visée.
-- Usage : mysql -u <user> -p <database> < data/remove-duplicate-polish.sql

SET NAMES utf8mb4;

DELETE FROM `quotes` WHERE `content` LIKE '%je vous mettrai un petit coup de polish.' AND CHAR_LENGTH(`content`) < 60;
