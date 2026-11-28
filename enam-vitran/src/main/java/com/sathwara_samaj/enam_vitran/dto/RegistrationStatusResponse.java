package com.sathwara_samaj.enam_vitran.dto;

import java.time.Instant;

public record RegistrationStatusResponse(
        boolean open,
        Instant updatedAt
) {
}
