package com.sathwara_samaj.enam_vitran.dto;

import java.util.List;

public record PagedSubmissionsResponse(
        List<SubmissionSummaryDto> items,
        int page,
        int size,
        long totalElements,
        int totalPages,
        boolean hasNext,
        boolean hasPrevious
) {
}
