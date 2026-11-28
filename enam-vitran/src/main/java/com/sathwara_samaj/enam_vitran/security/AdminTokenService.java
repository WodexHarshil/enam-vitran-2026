package com.sathwara_samaj.enam_vitran.security;

import com.sathwara_samaj.enam_vitran.config.AppProperties;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Base64;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AdminTokenService {

    public static final String SCOPE_SESSION = "ADMIN_SESSION";
    public static final String SCOPE_EXPORT = "ADMIN_EXPORT";

    private final AppProperties appProperties;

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
        byte[] a = rawPassword.getBytes(StandardCharsets.UTF_8);
        byte[] b = expected.getBytes(StandardCharsets.UTF_8);
        return MessageDigest.isEqual(a, b);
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
            if (fields.length != 2) {
                return false;
            }
            if (!expectedScope.equals(fields[0])) {
                return false;
            }
            long expiresEpochSec = Long.parseLong(fields[1]);
            return Instant.now().getEpochSecond() <= expiresEpochSec;
        } catch (Exception e) {
            return false;
        }
    }

    private IssuedToken issueToken(String scope, long ttlSeconds) {
        Instant expiresAt = Instant.now().plusSeconds(ttlSeconds);
        String payload = scope + ":" + expiresAt.getEpochSecond();
        String payloadB64 = Base64.getUrlEncoder().withoutPadding()
                .encodeToString(payload.getBytes(StandardCharsets.UTF_8));
        String signature = sign(payloadB64);
        return new IssuedToken(payloadB64 + "." + signature, expiresAt);
    }

    private String sign(String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            byte[] secret = appProperties.getAdmin().getTokenSecret().getBytes(StandardCharsets.UTF_8);
            mac.init(new SecretKeySpec(secret, "HmacSHA256"));
            byte[] hmac = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(hmac);
        } catch (Exception e) {
            throw new IllegalStateException("Token signing failure", e);
        }
    }

    public record IssuedToken(String token, Instant expiresAt) {
    }
}
