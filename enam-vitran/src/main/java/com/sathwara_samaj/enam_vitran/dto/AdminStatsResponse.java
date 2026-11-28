package com.sathwara_samaj.enam_vitran.dto;

import java.util.List;

public record AdminStatsResponse(
        long totalSubmissions,
        long schoolSubmissions,
        long collegeSubmissions,
        boolean registrationsOpen,
        List<String> availableDegrees,
        List<String> availableCourses,
        List<Integer> availableYears
) {
}
