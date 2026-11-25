package com.consumely.backend.config;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;

@Configuration
@RequiredArgsConstructor
@Slf4j
public class DatabaseMigrationConfig {

    private final JdbcTemplate jdbcTemplate;

    @Bean
    public CommandLineRunner runDatabaseMigrations() {
        return args -> {
            try {
                jdbcTemplate.execute("ALTER TABLE products ALTER COLUMN expiration_date DROP NOT NULL;");
                log.info("Database migration: dropped NOT NULL constraint on products.expiration_date");
            } catch (Exception e) {
                log.debug("Notice on expiration_date migration: {}", e.getMessage());
            }

            try {
                jdbcTemplate.execute("ALTER TABLE products DROP COLUMN IF EXISTS pao_months;");
                log.info("Database migration: dropped pao_months column if present");
            } catch (Exception e) {
                log.debug("Notice on pao_months migration: {}", e.getMessage());
            }

            try {
                jdbcTemplate.execute("ALTER TABLE products DROP COLUMN IF EXISTS store;");
                log.info("Database migration: dropped store column if present");
            } catch (Exception e) {
                log.debug("Notice on store migration: {}", e.getMessage());
            }

            try {
                jdbcTemplate.execute("ALTER TABLE products ADD COLUMN IF NOT EXISTS pack_size NUMERIC(12, 2);");
                log.info("Database migration: ensured column products.pack_size exists");
            } catch (Exception e) {
                log.debug("Notice on pack_size migration: {}", e.getMessage());
            }

            try {
                jdbcTemplate.execute("ALTER TABLE products ADD COLUMN IF NOT EXISTS packs_bought INTEGER DEFAULT 1;");
                log.info("Database migration: ensured column products.packs_bought exists");
            } catch (Exception e) {
                log.debug("Notice on packs_bought migration: {}", e.getMessage());
            }

            try {
                jdbcTemplate.execute("ALTER TABLE products ADD COLUMN IF NOT EXISTS opened_date DATE;");
                log.info("Database migration: ensured column products.opened_date exists");
            } catch (Exception e) {
                log.debug("Notice on opened_date migration: {}", e.getMessage());
            }

            try {
                jdbcTemplate.execute("ALTER TABLE products ADD COLUMN IF NOT EXISTS daily_usage NUMERIC(12, 2) DEFAULT 0;");
                log.info("Database migration: ensured column products.daily_usage exists");
            } catch (Exception e) {
                log.debug("Notice on daily_usage migration: {}", e.getMessage());
            }

            try {
                jdbcTemplate.execute("ALTER TABLE products ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES users(id) ON DELETE SET NULL;");
                log.info("Database migration: ensured column products.user_id exists");
            } catch (Exception e) {
                log.debug("Notice on user_id migration: {}", e.getMessage());
            }

            try {
                jdbcTemplate.execute("UPDATE products SET pack_size = quantity WHERE pack_size IS NULL AND quantity > 0;");
                jdbcTemplate.execute("UPDATE products SET pack_size = 1 WHERE pack_size IS NULL;");
                jdbcTemplate.execute("UPDATE products SET packs_bought = 1 WHERE packs_bought IS NULL;");
                jdbcTemplate.execute("UPDATE products SET daily_usage = 0 WHERE daily_usage IS NULL;");
                log.info("Database migration: backfilled null pack_size, packs_bought, and daily_usage");
            } catch (Exception e) {
                log.debug("Notice on backfill migration: {}", e.getMessage());
            }

            try {
                jdbcTemplate.execute("ALTER TABLE users ALTER COLUMN google_sub DROP NOT NULL;");
                log.info("Database migration: dropped NOT NULL constraint on users.google_sub");
            } catch (Exception e) {
                log.debug("Notice on users.google_sub migration: {}", e.getMessage());
            }

            try {
                jdbcTemplate.execute("ALTER TABLE users ADD COLUMN IF NOT EXISTS supabase_id VARCHAR(255) UNIQUE;");
                log.info("Database migration: ensured column users.supabase_id exists");
            } catch (Exception e) {
                log.debug("Notice on users.supabase_id migration: {}", e.getMessage());
            }

            try {
                jdbcTemplate.execute("UPDATE products SET category = 'Bodycare' WHERE LOWER(category) = 'toiletries';");
                log.info("Database migration: migrated category Toiletries to Bodycare if present");
            } catch (Exception e) {
                log.debug("Notice on category migration: {}", e.getMessage());
            }

            try {
                jdbcTemplate.execute("UPDATE auth.users SET email_confirmed_at = NOW() WHERE email_confirmed_at IS NULL AND email IS NOT NULL;");
                log.info("Database migration: auto-confirmed unconfirmed Supabase auth users");
            } catch (Exception e) {
                log.debug("Notice on auth.users auto-confirm migration: {}", e.getMessage());
            }
        };
    }
}
