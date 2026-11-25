package com.consumely.backend.security;

import com.consumely.backend.entity.User;
import com.consumely.backend.repository.UserRepository;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSVerifier;
import com.nimbusds.jose.crypto.ECDSAVerifier;
import com.nimbusds.jose.crypto.Ed25519Verifier;
import com.nimbusds.jose.crypto.MACVerifier;
import com.nimbusds.jose.crypto.RSASSAVerifier;
import com.nimbusds.jose.jwk.ECKey;
import com.nimbusds.jose.jwk.JWK;
import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.OctetKeyPair;
import com.nimbusds.jose.jwk.RSAKey;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Collections;
import java.util.Date;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Component
@Slf4j
public class SupabaseAuthFilter extends OncePerRequestFilter {

    private static final long JWKS_CACHE_TTL_MS = 60 * 60 * 1000L;

    private final UserRepository userRepository;
    private final String supabaseUrl;
    private final String jwksUri;
    private final String jwtSecret;
    private final HttpClient httpClient;

    private volatile JWKSet cachedJwkSet;
    private volatile long jwksFetchedAtMs;

    public SupabaseAuthFilter(
            UserRepository userRepository,
            @Value("${supabase.url:}") String supabaseUrl,
            @Value("${supabase.jwks-uri:}") String jwksUri,
            @Value("${supabase.jwt-secret:}") String jwtSecret
    ) {
        this.userRepository = userRepository;
        this.supabaseUrl = supabaseUrl == null ? "" : supabaseUrl.trim().replaceAll("/+$", "");
        this.jwksUri = (jwksUri != null && !jwksUri.isBlank())
                ? jwksUri.trim()
                : (!this.supabaseUrl.isEmpty() ? this.supabaseUrl + "/auth/v1/.well-known/jwks.json" : "");
        this.jwtSecret = jwtSecret == null ? "" : jwtSecret.trim();
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(5))
                .build();
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {

        String authHeader = request.getHeader("Authorization");
        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            String token = authHeader.substring(7).trim();
            try {
                SignedJWT signedJWT = SignedJWT.parse(token);

                if (!verifySignature(signedJWT)) {
                    log.warn("Rejected Supabase JWT with invalid signature");
                    response.sendError(HttpServletResponse.SC_UNAUTHORIZED, "Invalid token signature");
                    return;
                }

                JWTClaimsSet claims = signedJWT.getJWTClaimsSet();

                Date expirationTime = claims.getExpirationTime();
                if (expirationTime == null || expirationTime.before(new Date())) {
                    log.warn("Supabase JWT token is missing expiration or has expired");
                    response.sendError(HttpServletResponse.SC_UNAUTHORIZED, "Token has expired");
                    return;
                }

                if (!supabaseUrl.isEmpty()) {
                    String expectedIssuer = supabaseUrl + "/auth/v1";
                    if (!expectedIssuer.equals(claims.getIssuer())) {
                        log.warn("Rejected Supabase JWT with unexpected issuer: {}", claims.getIssuer());
                        response.sendError(HttpServletResponse.SC_UNAUTHORIZED, "Invalid token issuer");
                        return;
                    }
                }

                List<String> audience = claims.getAudience();
                if (audience != null && !audience.isEmpty() && !audience.contains("authenticated")) {
                    log.warn("Rejected Supabase JWT with unexpected audience: {}", audience);
                    response.sendError(HttpServletResponse.SC_UNAUTHORIZED, "Invalid token audience");
                    return;
                }

                String supabaseId = claims.getSubject();
                String email = (String) claims.getClaim("email");

                if (supabaseId == null || supabaseId.isBlank()) {
                    response.sendError(HttpServletResponse.SC_UNAUTHORIZED, "Invalid token subject");
                    return;
                }

                Optional<User> existingUser = userRepository.findBySupabaseId(supabaseId);
                if (existingUser.isEmpty() && email != null) {
                    existingUser = userRepository.findByEmail(email);
                }

                User user;
                if (existingUser.isPresent()) {
                    user = existingUser.get();
                    if (user.getSupabaseId() == null || !user.getSupabaseId().equals(supabaseId)) {
                        user.setSupabaseId(supabaseId);
                        user = userRepository.save(user);
                    }
                } else {
                    String name = email != null ? email.split("@")[0] : "User";
                    Object metadataObj = claims.getClaim("user_metadata");
                    if (metadataObj instanceof Map<?, ?> meta) {
                        Object nameObj = meta.get("full_name") != null ? meta.get("full_name") : meta.get("name");
                        if (nameObj instanceof String str && !str.isBlank()) {
                            name = str;
                        }
                    }

                    user = User.builder()
                            .supabaseId(supabaseId)
                            .email(email != null ? email : (supabaseId + "@consumely.app"))
                            .name(name)
                            .role("ROLE_USER")
                            .build();
                    user = userRepository.save(user);
                    log.info("Provisioned new user from Supabase token: id={}, email={}", user.getId(), user.getEmail());
                }

                UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                        user,
                        token,
                        Collections.singletonList(new SimpleGrantedAuthority("ROLE_USER"))
                );
                SecurityContextHolder.getContext().setAuthentication(authentication);
            } catch (Exception ex) {
                log.warn("Failed to parse or verify Supabase Bearer token: {}", ex.getMessage());
                response.sendError(HttpServletResponse.SC_UNAUTHORIZED, "Invalid authentication token");
                return;
            }
        }

        filterChain.doFilter(request, response);
    }

    private boolean verifySignature(SignedJWT signedJWT) throws Exception {
        JWSAlgorithm alg = signedJWT.getHeader().getAlgorithm();
        if (alg == null) {
            return false;
        }

        if (JWSAlgorithm.Family.HMAC_SHA.contains(alg)) {
            if (jwtSecret.isEmpty()) {
                return false;
            }
            JWSVerifier verifier = new MACVerifier(jwtSecret.getBytes(StandardCharsets.UTF_8));
            return signedJWT.verify(verifier);
        }

        if (JWSAlgorithm.Family.EC.contains(alg)
                || JWSAlgorithm.Family.RSA.contains(alg)
                || JWSAlgorithm.EdDSA.equals(alg)) {
            String keyId = signedJWT.getHeader().getKeyID();
            JWK jwk = findJwk(keyId);
            if (jwk == null) {
                return false;
            }
            JWSVerifier verifier = buildAsymmetricVerifier(jwk);
            return verifier != null && signedJWT.verify(verifier);
        }

        return false;
    }

    private JWSVerifier buildAsymmetricVerifier(JWK jwk) throws Exception {
        if (jwk instanceof ECKey ecKey) {
            return new ECDSAVerifier(ecKey.toECPublicKey());
        }
        if (jwk instanceof RSAKey rsaKey) {
            return new RSASSAVerifier(rsaKey.toRSAPublicKey());
        }
        if (jwk instanceof OctetKeyPair okp) {
            return new Ed25519Verifier(okp.toPublicJWK());
        }
        return null;
    }

    private JWK findJwk(String keyId) throws Exception {
        if (jwksUri.isEmpty()) {
            return null;
        }

        JWKSet jwkSet = getJwkSet(false);
        JWK match = matchKey(jwkSet, keyId);
        if (match == null) {
            jwkSet = getJwkSet(true);
            match = matchKey(jwkSet, keyId);
        }
        return match;
    }

    private JWK matchKey(JWKSet jwkSet, String keyId) {
        if (jwkSet == null || jwkSet.getKeys().isEmpty()) {
            return null;
        }
        if (keyId != null && !keyId.isBlank()) {
            return jwkSet.getKeyByKeyId(keyId);
        }
        return jwkSet.getKeys().get(0);
    }

    private synchronized JWKSet getJwkSet(boolean forceRefresh) throws Exception {
        long now = System.currentTimeMillis();
        if (!forceRefresh && cachedJwkSet != null && (now - jwksFetchedAtMs) < JWKS_CACHE_TTL_MS) {
            return cachedJwkSet;
        }

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(jwksUri))
                .timeout(Duration.ofSeconds(5))
                .GET()
                .build();

        HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() != 200) {
            throw new IllegalStateException("Failed to fetch JWKS from " + jwksUri + " (HTTP " + response.statusCode() + ")");
        }

        cachedJwkSet = JWKSet.parse(response.body());
        jwksFetchedAtMs = now;
        return cachedJwkSet;
    }
}
