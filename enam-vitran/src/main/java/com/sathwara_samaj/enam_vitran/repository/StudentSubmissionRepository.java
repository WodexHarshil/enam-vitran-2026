package com.sathwara_samaj.enam_vitran.repository;

import com.sathwara_samaj.enam_vitran.model.StudentSubmission;
import com.sathwara_samaj.enam_vitran.model.StudentType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

public interface StudentSubmissionRepository
        extends JpaRepository<StudentSubmission, Long>, JpaSpecificationExecutor<StudentSubmission> {

    Optional<StudentSubmission> findByIdAndMarksheetToken(Long id, String marksheetToken);

    Optional<StudentSubmission> findBySubmissionCodeIgnoreCase(String submissionCode);

    boolean existsBySubmissionCode(String submissionCode);

    long countByStudentType(StudentType studentType);

    @Query("""
            SELECT DISTINCT
              CASE WHEN UPPER(s.collegeDegree) = 'OTHER' AND s.collegeDegreeOther IS NOT NULL AND TRIM(s.collegeDegreeOther) <> ''
                   THEN TRIM(s.collegeDegreeOther)
                   ELSE s.collegeDegree
              END
            FROM StudentSubmission s
            WHERE s.studentType = com.sathwara_samaj.enam_vitran.model.StudentType.COLLEGE
              AND s.collegeDegree IS NOT NULL
            ORDER BY 1
            """)
    List<String> findDistinctCollegeDegrees();

    @Query("""
            SELECT DISTINCT
              CASE WHEN UPPER(s.collegeCourse) = 'OTHER' AND s.collegeCourseOther IS NOT NULL AND TRIM(s.collegeCourseOther) <> ''
                   THEN TRIM(s.collegeCourseOther)
                   ELSE s.collegeCourse
              END
            FROM StudentSubmission s
            WHERE s.studentType = com.sathwara_samaj.enam_vitran.model.StudentType.COLLEGE
              AND s.collegeCourse IS NOT NULL
            ORDER BY 1
            """)
    List<String> findDistinctCollegeCourses();

    @Query("SELECT DISTINCT s.resultYear FROM StudentSubmission s ORDER BY s.resultYear DESC")
    List<Integer> findDistinctResultYears();

    Page<StudentSubmission> findAllByOrderByIdAsc(Pageable pageable);
}
