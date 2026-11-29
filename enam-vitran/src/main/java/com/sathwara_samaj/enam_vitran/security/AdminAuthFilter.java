package com.sathwara_samaj.enam_vitran.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import lombok.RequiredArgsConstructor;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Enforces admin authentication and path hygiene before requests reach DispatcherServlet,
 * ensuring wrong HTTP methods, unmatched subpaths, and traversal attempts under /api/admin/**
 * all fail closed with 401 Unauthorized.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 10)
@RequiredArgsConstructor
public class AdminAuthFilter extends OncePerRequestFilter {

    private final AdminAuthInterceptor adminAuthInterceptor;

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        if (!adminAuthInterceptor.authorizeIfApplicable(request, response)) {
            return;
        }
        filterChain.doFilter(request, response);
    }
}
