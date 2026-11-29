package com.sathwara_samaj.enam_vitran.dto;

import java.time.Instant;

public record SubmissionResponse(
        Long id,
        String submissionCode,
        String studentName,
        String studentSurname,
        String studentType,
        Integer resultYear,
        String resultYearLabel,
        String grade,
        Instant createdAt,
        String message
) {
}
