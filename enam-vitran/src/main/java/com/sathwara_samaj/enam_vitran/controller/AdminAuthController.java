package com.sathwara_samaj.enam_vitran.controller;

import com.sathwara_samaj.enam_vitran.dto.AdminLoginRequest;
import com.sathwara_samaj.enam_vitran.dto.AdminLoginResponse;
import com.sathwara_samaj.enam_vitran.security.AdminTokenService;
import com.sathwara_samaj.enam_vitran.security.AdminTokenService.IssuedToken;
import com.sathwara_samaj.enam_vitran.security.LoginRateLimiter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminAuthController {

    private final AdminTokenService tokenService;
    private final LoginRateLimiter rateLimiter;

    @PostMapping("/login")
    public ResponseEntity<?> login(
            @Valid @RequestBody AdminLoginRequest request,
            HttpServletRequest httpRequest
    ) {
        String clientIp = resolveClientIp(httpRequest);
        if (rateLimiter.isBlocked(clientIp)) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body(Map.of("error", "ઘણા ખોટા પ્રયાસો થયા છે. કૃપા કરીને ૧૫ મિનિટ પછી ફરી પ્રયાસ કરો."));
        }

        if (!tokenService.verifyPassword(request.password())) {
            rateLimiter.recordFailure(clientIp);
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", "ખોટો પાસવર્ડ! કૃપા કરીને સાચો એડમિન પાસવર્ડ દાખલ કરો."));
        }

        rateLimiter.reset(clientIp);
        IssuedToken session = tokenService.issueSessionToken();
        return ResponseEntity.ok(new AdminLoginResponse(session.token(), session.expiresAt()));
    }

    @GetMapping("/verify")
    public ResponseEntity<Map<String, Boolean>> verifySession() {
        // Reaching here means AdminAuthInterceptor already validated SCOPE_SESSION
        return ResponseEntity.ok(Map.of("authenticated", true));
    }

    @PostMapping("/logout")
    public ResponseEntity<Map<String, Boolean>> logout(HttpServletRequest httpRequest) {
        String authHeader = httpRequest.getHeader(HttpHeaders.AUTHORIZATION);
        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            tokenService.revokeToken(authHeader.substring(7).trim());
        }
        return ResponseEntity.ok(Map.of("loggedOut", true));
    }

    @PostMapping("/export-token")
    public ResponseEntity<AdminLoginResponse> createExportToken() {
        IssuedToken exportToken = tokenService.issueExportToken();
        return ResponseEntity.ok(new AdminLoginResponse(exportToken.token(), exportToken.expiresAt()));
    }

    private String resolveClientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            // Reverse proxies (Render / Cloudflare) append the true connecting client IP at the rightmost position;
            // reading the rightmost entry prevents clients from spoofing arbitrary leftmost X-Forwarded-For values.
            String[] parts = forwarded.split(",");
            for (int i = parts.length - 1; i >= 0; i--) {
                String candidate = parts[i].trim();
                if (!candidate.isEmpty()) {
                    return candidate;
                }
            }
        }
        String remoteAddr = request.getRemoteAddr();
        return remoteAddr != null ? remoteAddr : "unknown";
    }
}
