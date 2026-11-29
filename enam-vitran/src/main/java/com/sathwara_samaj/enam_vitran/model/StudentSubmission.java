package com.sathwara_samaj.enam_vitran.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.PrePersist;
import jakarta.persistence.SequenceGenerator;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(
    name = "student_submissions",
    indexes = {
        @Index(name = "idx_sub_created_at", columnList = "created_at"),
        @Index(name = "idx_sub_mobile", columnList = "father_mobile"),
        @Index(name = "idx_sub_school_pct", columnList = "student_type, school_standard, school_percentage"),
        @Index(name = "idx_sub_school_pctile", columnList = "student_type, school_standard, school_percentile"),
        @Index(name = "idx_sub_college_cgpa", columnList = "student_type, college_degree, college_course, college_cgpa"),
        @Index(name = "idx_sub_year", columnList = "result_year")
    }
)
public class StudentSubmission {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "student_sub_seq")
    @SequenceGenerator(name = "student_sub_seq", sequenceName = "student_submissions_id_seq", allocationSize = 1)
    private Long id;

    @Column(name = "submission_code", nullable = false, unique = true, length = 32)
    private String submissionCode;

    @Column(name = "student_name", nullable = false, length = 100)
    private String studentName;

    @Column(name = "student_surname", nullable = false, length = 100)
    private String studentSurname;

    @Column(name = "father_name", nullable = false, length = 100)
    private String fatherName;

    @Column(name = "father_mobile", nullable = false, length = 15)
    private String fatherMobile;

    @Column(name = "address", nullable = false, length = 500)
    private String address;

    @Enumerated(EnumType.STRING)
    @Column(name = "student_type", nullable = false, length = 16)
    private StudentType studentType;

    // School student fields
    @Column(name = "school_standard")
    private Integer schoolStandard;

    @Column(name = "school_percentage", precision = 5, scale = 2)
    private BigDecimal schoolPercentage;

    @Column(name = "school_percentile", precision = 5, scale = 2)
    private BigDecimal schoolPercentile;

    // College student fields
    @Column(name = "college_degree", length = 120)
    private String collegeDegree;

    @Column(name = "college_degree_other", length = 150)
    private String collegeDegreeOther;

    @Column(name = "college_course", length = 160)
    private String collegeCourse;

    @Column(name = "college_course_other", length = 150)
    private String collegeCourseOther;

    @Column(name = "college_cgpa", precision = 4, scale = 2)
    private BigDecimal collegeCgpa;

    @Column(name = "grade", length = 30)
    private String grade;

    @Column(name = "result_year", nullable = false)
    private Integer resultYear;

    @Column(name = "result_year_label", length = 20)
    private String resultYearLabel;

    // Marksheet storage metadata
    @Enumerated(EnumType.STRING)
    @Column(name = "marksheet_storage_type", nullable = false, length = 16)
    private StorageType marksheetStorageType;

    @Column(name = "marksheet_storage_key", nullable = false, length = 500)
    private String marksheetStorageKey;

    @Column(name = "marksheet_original_filename", nullable = false, length = 255)
    private String marksheetOriginalFilename;

    @Column(name = "marksheet_content_type", nullable = false, length = 64)
    private String marksheetContentType;

    @Column(name = "marksheet_size_bytes", nullable = false)
    private Long marksheetSizeBytes;

    @Column(name = "marksheet_token", nullable = false, unique = true, length = 64)
    private String marksheetToken;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        if (this.createdAt == null) {
            this.createdAt = Instant.now();
        }
    }

    public String resolveDisplayDegree() {
        if (collegeDegree == null) {
            return "";
        }
        if ("OTHER".equalsIgnoreCase(collegeDegree) && collegeDegreeOther != null && !collegeDegreeOther.isBlank()) {
            return collegeDegreeOther.trim();
        }
        return collegeDegree;
    }

    public String resolveDisplayCourse() {
        if (collegeCourse == null) {
            return "";
        }
        if ("OTHER".equalsIgnoreCase(collegeCourse) && collegeCourseOther != null && !collegeCourseOther.isBlank()) {
            return collegeCourseOther.trim();
        }
        return collegeCourse;
    }

    public String resolveDisplayResultYear() {
        if (resultYearLabel != null && !resultYearLabel.isBlank()) {
            return resultYearLabel.trim();
        }
        if (resultYear == null || resultYear == 2026) {
            return "2025-2026";
        }
        return String.valueOf(resultYear);
    }
}
