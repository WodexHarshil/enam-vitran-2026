package com.sathwara_samaj.enam_vitran.security;

import com.sathwara_samaj.enam_vitran.config.AppProperties;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AdminTokenService {

    public static final String SCOPE_SESSION = "ADMIN_SESSION";
    public static final String SCOPE_EXPORT = "ADMIN_EXPORT";

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final int MAX_REVOKED_ENTRIES = 5000;

    private final AppProperties appProperties;
    private final Map<String, Instant> revokedTokens = new ConcurrentHashMap<>();

    public IssuedToken issueSessionToken() {
        long ttl = appProperties.getAdmin().getTokenTtlSeconds();
        return issueToken(SCOPE_SESSION, ttl);
    }

    public IssuedToken issueExportToken() {
        long ttl = appProperties.getAdmin().getExportTokenTtlSeconds();
        return issueToken(SCOPE_EXPORT, ttl);
    }

    public boolean verifyPassword(String rawPassword) {
        if (rawPassword == null) {
            return false;
        }
        String expected = appProperties.getAdmin().getPassword();
        byte[] actualHash = sha256(rawPassword.getBytes(StandardCharsets.UTF_8));
        byte[] expectedHash = sha256(expected.getBytes(StandardCharsets.UTF_8));
        return MessageDigest.isEqual(actualHash, expectedHash);
    }

    public boolean validateToken(String token, String expectedScope) {
        if (token == null || token.isBlank()) {
            return false;
        }
        String[] parts = token.split("\\.");
        if (parts.length != 2) {
            return false;
        }
        try {
            String payloadB64 = parts[0];
            String sigB64 = parts[1];
            String expectedSig = sign(payloadB64);
            if (!MessageDigest.isEqual(
                    sigB64.getBytes(StandardCharsets.UTF_8),
                    expectedSig.getBytes(StandardCharsets.UTF_8))) {
                return false;
            }
            String payload = new String(Base64.getUrlDecoder().decode(payloadB64), StandardCharsets.UTF_8);
            String[] fields = payload.split(":");
            if (fields.length != 3) {
                return false;
            }
            if (!expectedScope.equals(fields[0])) {
                return false;
            }
            long expiresEpochSec = Long.parseLong(fields[1]);
            Instant expiresAt = Instant.ofEpochSecond(expiresEpochSec);
            if (Instant.now().isAfter(expiresAt)) {
                return false;
            }
            String jti = fields[2];
            Instant revokedUntil = revokedTokens.get(jti);
            return revokedUntil == null || Instant.now().isAfter(revokedUntil);
        } catch (Exception e) {
            return false;
        }
    }

    public void revokeToken(String token) {
        if (token == null || token.isBlank()) {
            return;
        }
        String[] parts = token.split("\\.");
        if (parts.length != 2) {
            return;
        }
        try {
            if (!MessageDigest.isEqual(
                    parts[1].getBytes(StandardCharsets.UTF_8),
                    sign(parts[0]).getBytes(StandardCharsets.UTF_8))) {
                return;
            }
            String payload = new String(Base64.getUrlDecoder().decode(parts[0]), StandardCharsets.UTF_8);
            String[] fields = payload.split(":");
            if (fields.length != 3) {
                return;
            }
            Instant expiresAt = Instant.ofEpochSecond(Long.parseLong(fields[1]));
            if (revokedTokens.size() > MAX_REVOKED_ENTRIES) {
                Instant now = Instant.now();
                revokedTokens.entrySet().removeIf(e -> now.isAfter(e.getValue()));
            }
            revokedTokens.put(fields[2], expiresAt);
        } catch (Exception ignored) {
            // Invalid token ignored cleanly
        }
    }

    private IssuedToken issueToken(String scope, long ttlSeconds) {
        Instant expiresAt = Instant.now().plusSeconds(ttlSeconds);
        byte[] nonceBytes = new byte[12];
        RANDOM.nextBytes(nonceBytes);
        String jti = Base64.getUrlEncoder().withoutPadding().encodeToString(nonceBytes);
        String payload = scope + ":" + expiresAt.getEpochSecond() + ":" + jti;
        String payloadB64 = Base64.getUrlEncoder().withoutPadding()
                .encodeToString(payload.getBytes(StandardCharsets.UTF_8));
        String signature = sign(payloadB64);
        return new IssuedToken(payloadB64 + "." + signature, expiresAt);
    }

    private String sign(String data) {
        try {
            byte[] derivedKey = deriveSigningKey();
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(derivedKey, "HmacSHA256"));
            byte[] hmac = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(hmac);
        } catch (Exception e) {
            throw new IllegalStateException("Token signing failure", e);
        }
    }

    private byte[] deriveSigningKey() throws Exception {
        // Binding signing key to both tokenSecret and current admin password ensures password changes invalidate prior tokens
        Mac mac = Mac.getInstance("HmacSHA256");
        byte[] baseSecret = appProperties.getAdmin().getTokenSecret().getBytes(StandardCharsets.UTF_8);
        mac.init(new SecretKeySpec(baseSecret, "HmacSHA256"));
        return mac.doFinal(appProperties.getAdmin().getPassword().getBytes(StandardCharsets.UTF_8));
    }

    private byte[] sha256(byte[] input) {
        try {
            return MessageDigest.getInstance("SHA-256").digest(input);
        } catch (Exception e) {
            throw new IllegalStateException("SHA-256 unavailable", e);
        }
    }

    public record IssuedToken(String token, Instant expiresAt) {
    }
}
