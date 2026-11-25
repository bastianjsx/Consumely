package com.consumely.backend.repository;

import com.consumely.backend.entity.User;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;

@SpringBootTest
@Transactional
class UserRepositoryTest {

    @Autowired
    private EntityManager entityManager;

    @Autowired
    private UserRepository userRepository;

    private User sampleUser;

    @BeforeEach
    void setUp() {
        userRepository.deleteAll();

        sampleUser = User.builder()
                .googleSub("google-sub-123456789")
                .email("user@example.com")
                .name("Jane Doe")
                .pictureUrl("https://example.com/avatar.jpg")
                .role("ROLE_USER")
                .build();
    }

    @Test
    @DisplayName("Should persist and find user by Google stable subject identifier")
    void shouldCreateAndFindUserByGoogleSub() {
        User saved = userRepository.save(sampleUser);
        entityManager.flush();
        entityManager.clear();

        Optional<User> found = userRepository.findByGoogleSub("google-sub-123456789");
        assertThat(found).isPresent();
        assertThat(found.get().getId()).isEqualTo(saved.getId());
        assertThat(found.get().getEmail()).isEqualTo("user@example.com");
        assertThat(found.get().getName()).isEqualTo("Jane Doe");
        assertThat(found.get().getRole()).isEqualTo("ROLE_USER");
        assertThat(found.get().getCreatedAt()).isNotNull();
    }

    @Test
    @DisplayName("Should enforce unique Google subject constraint")
    void shouldRejectDuplicateGoogleSub() {
        userRepository.save(sampleUser);
        entityManager.flush();

        User duplicate = User.builder()
                .googleSub("google-sub-123456789")
                .email("another@example.com")
                .name("Another Person")
                .build();

        assertThrows(Exception.class, () -> {
            userRepository.save(duplicate);
            entityManager.flush();
        });
    }

    @Test
    @DisplayName("Should persist and find user by Supabase ID")
    void shouldCreateAndFindUserBySupabaseId() {
        User supabaseUser = User.builder()
                .supabaseId("sb-user-987654321")
                .email("supabase.user@example.com")
                .name("Supabase User")
                .role("ROLE_USER")
                .build();

        User saved = userRepository.save(supabaseUser);
        entityManager.flush();
        entityManager.clear();

        Optional<User> found = userRepository.findBySupabaseId("sb-user-987654321");
        assertThat(found).isPresent();
        assertThat(found.get().getId()).isEqualTo(saved.getId());
        assertThat(found.get().getEmail()).isEqualTo("supabase.user@example.com");
        assertThat(found.get().getGoogleSub()).isNull();
    }
}
