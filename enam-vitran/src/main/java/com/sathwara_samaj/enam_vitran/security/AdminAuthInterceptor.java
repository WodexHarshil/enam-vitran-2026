package com.sathwara_samaj.enam_vitran.security;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.Locale;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

@Component
@RequiredArgsConstructor
public class AdminAuthInterceptor implements HandlerInterceptor {

    private final AdminTokenService tokenService;

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler)
            throws IOException {
        return authorizeIfApplicable(request, response);
    }

    /**
     * Checks whether the request targets an admin resource (or attempts traversal under /api)
     * and enforces authentication before request handling.
     */
    public boolean authorizeIfApplicable(HttpServletRequest request, HttpServletResponse response)
            throws IOException {
        String rawUri = request.getRequestURI();
        String path = resolveEffectivePath(request);
        String rawNormalized = rawUri == null ? "" : rawUri.replaceAll("/+", "/").toLowerCase(Locale.ROOT);

        boolean suspicious = hasSuspiciousPathSegments(rawUri);
        boolean adminTarget = isAdminPath(path) || isAdminPath(rawNormalized) || rawNormalized.contains("/admin");

        if (!adminTarget && !(suspicious && rawNormalized.startsWith("/api"))) {
            return true;
        }

        return authorizeAdminRequest(request, response, rawUri, path);
    }

    private boolean authorizeAdminRequest(
            HttpServletRequest request,
            HttpServletResponse response,
            String rawUri,
            String path
    ) throws IOException {
        applySecurityHeaders(response);

        if ("OPTIONS".equalsIgnoreCase(request.getMethod())) {
            return true;
        }

        if (hasSuspiciousPathSegments(rawUri)) {
            writeUnauthorized(response);
            return false;
        }

        if ("POST".equalsIgnoreCase(request.getMethod()) && "/api/admin/login".equals(path)) {
            return true;
        }

        String authHeader = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            String token = authHeader.substring(7).trim();
            if (tokenService.validateToken(token, AdminTokenService.SCOPE_SESSION)) {
                return true;
            }
        }

        if ("GET".equalsIgnoreCase(request.getMethod()) && isExactExportPath(path)) {
            String exportToken = request.getParameter("auth");
            if (tokenService.validateToken(exportToken, AdminTokenService.SCOPE_EXPORT)) {
                return true;
            }
        }

        writeUnauthorized(response);
        return false;
    }

    private boolean isAdminPath(String path) {
        if (path == null || path.isEmpty()) {
            return false;
        }
        String lower = path.toLowerCase(Locale.ROOT);
        return "/api/admin".equals(lower) || lower.startsWith("/api/admin/");
    }

    private String resolveEffectivePath(HttpServletRequest request) {
        String servletPath = request.getServletPath();
        if (servletPath != null && !servletPath.isBlank()) {
            return normalizePath(servletPath);
        }
        String requestUri = request.getRequestURI();
        if (requestUri == null) {
            return "";
        }
        String contextPath = request.getContextPath();
        if (contextPath != null && !contextPath.isEmpty() && requestUri.startsWith(contextPath)) {
            requestUri = requestUri.substring(contextPath.length());
        }
        return normalizePath(requestUri);
    }

    private boolean isExactExportPath(String path) {
        return "/api/admin/export/excel".equals(path)
                || "/api/admin/export/marksheets-zip".equals(path);
    }

    private boolean hasSuspiciousPathSegments(String rawUri) {
        if (rawUri == null || rawUri.isBlank()) {
            return true;
        }
        String lower = rawUri.toLowerCase(Locale.ROOT);
        return rawUri.contains(";")
                || rawUri.contains("..")
                || rawUri.contains("\\")
                || lower.contains("%2e")
                || lower.contains("%2f")
                || lower.contains("%3b")
                || lower.contains("%5c");
    }

    private String normalizePath(String path) {
        if (path == null) {
            return "";
        }
        String collapsed = path.replaceAll("/+", "/");
        if (collapsed.length() > 1 && collapsed.endsWith("/")) {
            return collapsed.substring(0, collapsed.length() - 1);
        }
        return collapsed;
    }

    private void applySecurityHeaders(HttpServletResponse response) {
        response.setHeader(HttpHeaders.CACHE_CONTROL, "no-store, no-cache, must-revalidate, private");
        response.setHeader("Pragma", "no-cache");
        response.setHeader("X-Content-Type-Options", "nosniff");
        response.setHeader("X-Frame-Options", "DENY");
    }

    private void writeUnauthorized(HttpServletResponse response) throws IOException {
        response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding("UTF-8");
        response.getWriter().write("{\"error\":\"અનધિકૃત પ્રવેશ. કૃપા કરીને એડમિન લોગિન કરો.\"}");
    }
}
