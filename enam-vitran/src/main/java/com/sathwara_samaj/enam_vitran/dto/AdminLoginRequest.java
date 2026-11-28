package com.sathwara_samaj.enam_vitran.dto;

import jakarta.validation.constraints.NotBlank;

public record AdminLoginRequest(
        @NotBlank(message = "કૃપા કરીને પાસવર્ડ દાખલ કરો.")
        String password
) {
}
