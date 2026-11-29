package com.sathwara_samaj.enam_vitran.dto;

import com.sathwara_samaj.enam_vitran.model.StudentSubmission;
import java.math.BigDecimal;
import java.time.Instant;

public record MarksheetPublicViewDto(
        Long id,
        String submissionCode,
        String studentName,
        String studentSurname,
        String fatherName,
        String fatherMobile,
        String studentType,
        Integer schoolStandard,
        BigDecimal schoolPercentage,
        BigDecimal schoolPercentile,
        String collegeDegree,
        String collegeCourse,
        BigDecimal collegeCgpa,
        String grade,
        Integer resultYear,
        String resultYearLabel,
        String marksheetOriginalFilename,
        String marksheetContentType,
        Long marksheetSizeBytes,
        Instant createdAt
) {
    public static MarksheetPublicViewDto from(StudentSubmission s) {
        return new MarksheetPublicViewDto(
                s.getId(),
                s.getSubmissionCode(),
                s.getStudentName(),
                s.getStudentSurname(),
                s.getFatherName(),
                s.getFatherMobile(),
                s.getStudentType().name(),
                s.getSchoolStandard(),
                s.getSchoolPercentage(),
                s.getSchoolPercentile(),
                s.resolveDisplayDegree(),
                s.resolveDisplayCourse(),
                s.getCollegeCgpa(),
                s.getGrade(),
                s.getResultYear(),
                s.resolveDisplayResultYear(),
                s.getMarksheetOriginalFilename(),
                s.getMarksheetContentType(),
                s.getMarksheetSizeBytes(),
                s.getCreatedAt()
        );
    }
}
