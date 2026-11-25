package com.consumely.backend.repository;

import com.consumely.backend.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface UserRepository extends JpaRepository<User, UUID> {

    Optional<User> findBySupabaseId(String supabaseId);

    Optional<User> findByGoogleSub(String googleSub);

    Optional<User> findByEmail(String email);

    boolean existsBySupabaseId(String supabaseId);

    boolean existsByGoogleSub(String googleSub);
}
