package com.sathwara_samaj.enam_vitran.dto;

public record DeleteResultResponse(
        long deletedCount,
        String message
) {
}
