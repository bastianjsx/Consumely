package com.consumely.backend.security;

import com.consumely.backend.entity.User;
import com.consumely.backend.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

@Service
@RequiredArgsConstructor
public class CurrentUserService {

    private final UserRepository userRepository;

    public Optional<User> getCurrentUserOptional() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            return Optional.empty();
        }

        Object principal = authentication.getPrincipal();
        if (principal instanceof User user) {
            return Optional.of(user);
        }
        if (principal instanceof CustomOAuth2User customOAuth2User) {
            return Optional.of(customOAuth2User.getUser());
        }

        String identifier = authentication.getName();
        if (identifier == null || "anonymousUser".equalsIgnoreCase(identifier)) {
            return Optional.empty();
        }

        return userRepository.findBySupabaseId(identifier)
                .or(() -> userRepository.findByGoogleSub(identifier))
                .or(() -> userRepository.findByEmail(identifier));
    }

    public User getCurrentUserOrThrow() {
        return getCurrentUserOptional()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User is not authenticated"));
    }
}
