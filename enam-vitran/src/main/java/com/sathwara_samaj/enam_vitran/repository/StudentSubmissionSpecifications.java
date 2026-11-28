package com.sathwara_samaj.enam_vitran.repository;

import com.sathwara_samaj.enam_vitran.model.StudentSubmission;
import com.sathwara_samaj.enam_vitran.model.StudentType;
import jakarta.persistence.criteria.Predicate;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.jpa.domain.Specification;

public final class StudentSubmissionSpecifications {

    private StudentSubmissionSpecifications() {
    }

    public static Specification<StudentSubmission> withFilters(
            StudentType studentType,
            Integer standard,
            String degree,
            String course,
            Integer resultYear,
            String search
    ) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (studentType != null) {
                predicates.add(cb.equal(root.get("studentType"), studentType));
            }
            if (standard != null) {
                predicates.add(cb.equal(root.get("studentType"), StudentType.SCHOOL));
                predicates.add(cb.equal(root.get("schoolStandard"), standard));
            }
            if (degree != null && !degree.isBlank()) {
                String degLower = degree.trim().toLowerCase();
                predicates.add(cb.equal(root.get("studentType"), StudentType.COLLEGE));
                Predicate directMatch = cb.equal(cb.lower(root.get("collegeDegree")), degLower);
                Predicate otherMatch = cb.and(
                        cb.equal(cb.upper(root.get("collegeDegree")), "OTHER"),
                        cb.equal(cb.lower(cb.trim(root.get("collegeDegreeOther"))), degLower)
                );
                predicates.add(cb.or(directMatch, otherMatch));
            }
            if (course != null && !course.isBlank()) {
                String courseLower = course.trim().toLowerCase();
                predicates.add(cb.equal(root.get("studentType"), StudentType.COLLEGE));
                Predicate directMatch = cb.equal(cb.lower(root.get("collegeCourse")), courseLower);
                Predicate otherMatch = cb.and(
                        cb.equal(cb.upper(root.get("collegeCourse")), "OTHER"),
                        cb.equal(cb.lower(cb.trim(root.get("collegeCourseOther"))), courseLower)
                );
                predicates.add(cb.or(directMatch, otherMatch));
            }
            if (resultYear != null) {
                predicates.add(cb.equal(root.get("resultYear"), resultYear));
            }
            if (search != null && !search.isBlank()) {
                String pattern = "%" + search.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("studentName")), pattern),
                        cb.like(cb.lower(root.get("studentSurname")), pattern),
                        cb.like(cb.lower(root.get("fatherName")), pattern),
                        cb.like(cb.lower(root.get("fatherMobile")), pattern),
                        cb.like(cb.lower(root.get("submissionCode")), pattern),
                        cb.like(cb.lower(root.get("address")), pattern)
                ));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
