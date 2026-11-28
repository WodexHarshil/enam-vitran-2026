package com.sathwara_samaj.enam_vitran.dto;

import java.time.Instant;

public record AdminLoginResponse(
        String token,
        Instant expiresAt
) {
}
