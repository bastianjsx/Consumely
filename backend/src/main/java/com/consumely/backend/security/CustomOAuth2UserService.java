package com.consumely.backend.security;

import com.consumely.backend.entity.User;
import com.consumely.backend.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserRequest;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserService;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Slf4j
public class CustomOAuth2UserService extends OidcUserService {

    private final UserRepository userRepository;

    @Override
    @Transactional
    public OidcUser loadUser(OidcUserRequest userRequest) throws OAuth2AuthenticationException {
        OidcUser oidcUser = super.loadUser(userRequest);
        Map<String, Object> attributes = oidcUser.getAttributes();

        String googleSub = (String) attributes.get("sub");
        if (googleSub == null || googleSub.isBlank()) {
            throw new OAuth2AuthenticationException(new OAuth2Error("invalid_token", "Google subject identifier (sub) missing", null));
        }

        String email = (String) attributes.get("email");
        if (email == null || email.isBlank()) {
            throw new OAuth2AuthenticationException(new OAuth2Error("invalid_email", "Google email is missing", null));
        }

        Object emailVerifiedObj = attributes.get("email_verified");
        boolean emailVerified = emailVerifiedObj instanceof Boolean && (Boolean) emailVerifiedObj;
        if (!emailVerified) {
            log.warn("Rejected login attempt with unverified Google email: {}", email);
            throw new OAuth2AuthenticationException(new OAuth2Error("unverified_email", "Google email is not verified", null));
        }

        String name = (String) attributes.getOrDefault("name", email.split("@")[0]);
        String pictureUrl = (String) attributes.get("picture");

        Optional<User> existingUserBySub = userRepository.findByGoogleSub(googleSub);

        User user;
        if (existingUserBySub.isPresent()) {

            user = existingUserBySub.get();
            user.setName(name);
            if (pictureUrl != null && !pictureUrl.isBlank()) {
                user.setPictureUrl(pictureUrl);
            }
            user = userRepository.save(user);
            log.info("Existing user logged in via Google OAuth: id={}, email={}", user.getId(), user.getEmail());
        } else {

            Optional<User> existingUserByEmail = userRepository.findByEmail(email);
            if (existingUserByEmail.isPresent()) {
                log.warn("Account linking conflict: email {} already exists with different credentials", email);
                throw new OAuth2AuthenticationException(new OAuth2Error("account_conflict", "An account with this email already exists under a different identity provider.", null));
            }

            user = User.builder()
                    .googleSub(googleSub)
                    .email(email)
                    .name(name)
                    .pictureUrl(pictureUrl)
                    .role("ROLE_USER")
                    .build();

            user = userRepository.save(user);
            log.info("New user registered via Google OAuth: id={}, email={}", user.getId(), user.getEmail());
        }

        return new CustomOAuth2User(user, oidcUser);
    }
}
