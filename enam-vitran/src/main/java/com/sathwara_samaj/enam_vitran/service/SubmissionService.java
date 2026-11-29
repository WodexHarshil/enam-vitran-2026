package com.sathwara_samaj.enam_vitran.service;

import com.sathwara_samaj.enam_vitran.dto.AdminStatsResponse;
import com.sathwara_samaj.enam_vitran.dto.MarksheetPublicViewDto;
import com.sathwara_samaj.enam_vitran.dto.PagedSubmissionsResponse;
import com.sathwara_samaj.enam_vitran.dto.SubmissionResponse;
import com.sathwara_samaj.enam_vitran.dto.SubmissionSummaryDto;
import com.sathwara_samaj.enam_vitran.exception.RegistrationClosedException;
import com.sathwara_samaj.enam_vitran.model.StorageType;
import com.sathwara_samaj.enam_vitran.model.StudentSubmission;
import com.sathwara_samaj.enam_vitran.model.StudentType;
import com.sathwara_samaj.enam_vitran.repository.StudentSubmissionRepository;
import com.sathwara_samaj.enam_vitran.repository.StudentSubmissionSpecifications;
import com.sathwara_samaj.enam_vitran.service.ImageValidationService.ValidatedImage;
import com.sathwara_samaj.enam_vitran.storage.MarksheetStorageService;
import java.io.FileNotFoundException;
import java.io.IOException;
import java.io.InputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
@RequiredArgsConstructor
public class SubmissionService {

    private static final String CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
    private static final SecureRandom RANDOM = new SecureRandom();

    private final StudentSubmissionRepository repository;
    private final ImageValidationService imageValidator;
    private final MarksheetStorageService storageService;
    private final RegistrationStatusService registrationStatusService;

    @Transactional
    public SubmissionResponse createSubmission(
            String studentName,
            String studentSurname,
            String fatherName,
            String fatherMobile,
            String address,
            String studentTypeRaw,
            Integer schoolStandard,
            BigDecimal schoolPercentage,
            BigDecimal schoolPercentile,
            String collegeDegree,
            String collegeDegreeOther,
            String collegeCourse,
            String collegeCourseOther,
            BigDecimal collegeCgpa,
            String grade,
            String resultYearRaw,
            MultipartFile marksheetFile
    ) {
        if (!registrationStatusService.isRegistrationsOpen()) {
            throw new RegistrationClosedException(
                    "હાલમાં રજીસ્ટ્રેશન બંધ કરવામાં આવ્યા છે. નવી અરજી સ્વીકારવામાં આવતી નથી.");
        }
        String cleanSurname = requireText(studentSurname, "વિદ્યાર્થીની અટક લખવી ફરજિયાત છે.", 100);
        String cleanName = requireText(studentName, "વિદ્યાર્થીનું નામ લખવું ફરજિયાત છે.", 100);
        String cleanFatherName = requireText(fatherName, "પિતાનું નામ લખવું ફરજિયાત છે.", 100);
        String cleanMobile = normalizeAndValidateMobile(fatherMobile);
        String cleanAddress = requireText(address, "હાલનું સંપૂર્ણ સરનામું લખવું ફરજિયાત છે.", 500);
        StudentType studentType = parseStudentType(studentTypeRaw);
        String cleanGrade = normalizeOptionalGrade(grade);

        ParsedResultYear parsedYear = parseCompulsoryResultYear(resultYearRaw);

        StudentSubmission entity = new StudentSubmission();
        entity.setStudentName(cleanName);
        entity.setStudentSurname(cleanSurname);
        entity.setFatherName(cleanFatherName);
        entity.setFatherMobile(cleanMobile);
        entity.setAddress(cleanAddress);
        entity.setStudentType(studentType);
        entity.setGrade(cleanGrade);
        entity.setResultYear(parsedYear.numericYear());
        entity.setResultYearLabel(parsedYear.label());

        if (studentType == StudentType.SCHOOL) {
            if (schoolStandard == null || schoolStandard < 1 || schoolStandard > 12) {
                throw new IllegalArgumentException("શાળાના વિદ્યાર્થી માટે ધોરણ ૧ થી ૧૨ પસંદ કરવું ફરજિયાત છે.");
            }
            entity.setSchoolStandard(schoolStandard);
            boolean isBoardStandard = (schoolStandard == 10 || schoolStandard == 12);
            if (isBoardStandard) {
                if (schoolPercentile == null
                        || schoolPercentile.compareTo(BigDecimal.ZERO) < 0
                        || schoolPercentile.compareTo(new BigDecimal("100")) > 0) {
                    throw new IllegalArgumentException(
                            "ધોરણ ૧૦ અને ૧૨ માટે માન્ય પર્સેન્ટાઈલ (૦ થી ૧૦૦ ની વચ્ચે) દાખલ કરવો ફરજિયાત છે.");
                }
                entity.setSchoolPercentile(schoolPercentile.setScale(2, RoundingMode.HALF_UP));
                entity.setSchoolPercentage(null);
            } else {
                if (schoolPercentage == null
                        || schoolPercentage.compareTo(BigDecimal.ZERO) <= 0
                        || schoolPercentage.compareTo(new BigDecimal("100")) > 0) {
                    throw new IllegalArgumentException("માન્ય ટકાવારી (૦ થી ૧૦૦ ની વચ્ચે) દાખલ કરવી ફરજિયાત છે.");
                }
                entity.setSchoolPercentage(schoolPercentage.setScale(2, RoundingMode.HALF_UP));
                entity.setSchoolPercentile(null);
            }
        } else {
            String cleanDegree = requireText(collegeDegree, "કોલેજના વિદ્યાર્થી માટે ડિગ્રી પસંદ કરવી ફરજિયાત છે.", 120);
            String cleanDegreeOther = null;
            if ("OTHER".equalsIgnoreCase(cleanDegree)) {
                cleanDegreeOther = requireText(collegeDegreeOther, "અન્ય ડિગ્રીનું નામ લખવું ફરજિયાત છે.", 150);
                cleanDegree = "OTHER";
            }

            String cleanCourse = requireText(collegeCourse, "કોલેજના વિદ્યાર્થી માટે કોર્સ પસંદ કરવો ફરજિયાત છે.", 160);
            String cleanCourseOther = null;
            if ("OTHER".equalsIgnoreCase(cleanCourse)) {
                cleanCourseOther = requireText(collegeCourseOther, "અન્ય કોર્સનું નામ લખવું ફરજિયાત છે.", 150);
                cleanCourse = "OTHER";
            }

            if (collegeCgpa == null
                    || collegeCgpa.compareTo(BigDecimal.ZERO) <= 0
                    || collegeCgpa.compareTo(new BigDecimal("10")) > 0) {
                throw new IllegalArgumentException("માન્ય સીજીપીએ (૦.૧ થી ૧૦ ની વચ્ચે) દાખલ કરો.");
            }

            entity.setCollegeDegree(cleanDegree);
            entity.setCollegeDegreeOther(cleanDegreeOther);
            entity.setCollegeCourse(cleanCourse);
            entity.setCollegeCourseOther(cleanCourseOther);
            entity.setCollegeCgpa(collegeCgpa.setScale(2, RoundingMode.HALF_UP));
        }

        ValidatedImage validatedImage = imageValidator.validate(marksheetFile);
        String submissionCode = generateSubmissionCode();
        String marksheetToken = generateSecureToken();
        String storageKey = "marksheets/" + parsedYear.numericYear() + "/" + submissionCode + "_" + cleanMobile + "." + validatedImage.extension();

        StorageType storageType;
        try {
            storageType = storageService.store(storageKey, validatedImage.bytes(), validatedImage.contentType());
        } catch (IOException e) {
            throw new IllegalStateException("માર્કશીટ અપલોડ કરવામાં સમસ્યા આવી. કૃપા કરીને ફરી પ્રયાસ કરો.", e);
        }

        entity.setSubmissionCode(submissionCode);
        entity.setMarksheetToken(marksheetToken);
        entity.setMarksheetStorageType(storageType);
        entity.setMarksheetStorageKey(storageKey);
        entity.setMarksheetOriginalFilename(validatedImage.sanitizedFilename());
        entity.setMarksheetContentType(validatedImage.contentType());
        entity.setMarksheetSizeBytes((long) validatedImage.bytes().length);

        StudentSubmission saved = repository.save(entity);
        return new SubmissionResponse(
                saved.getId(),
                saved.getSubmissionCode(),
                saved.getStudentName(),
                saved.getStudentSurname(),
                saved.getStudentType().name(),
                saved.getResultYear(),
                saved.resolveDisplayResultYear(),
                saved.getGrade(),
                saved.getCreatedAt(),
                "તમારું ફોર્મ સફળતાપૂર્વક સબમિટ થઈ ગયું છે."
        );
    }

    @Transactional(readOnly = true)
    public PagedSubmissionsResponse findAdminSubmissions(
            String studentTypeRaw,
            Integer standard,
            String degree,
            String course,
            Integer resultYear,
            String search,
            String sortBy,
            String sortDir,
            int page,
            int size
    ) {
        StudentType studentType = parseOptionalStudentType(studentTypeRaw);
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);
        Sort sort = buildSort(sortBy, sortDir);
        Pageable pageable = PageRequest.of(safePage, safeSize, sort);

        Specification<StudentSubmission> spec = StudentSubmissionSpecifications.withFilters(
                studentType, standard, degree, course, resultYear, search
        );

        Page<StudentSubmission> result = repository.findAll(spec, pageable);
        List<SubmissionSummaryDto> items = result.getContent().stream()
                .map(SubmissionSummaryDto::from)
                .toList();

        return new PagedSubmissionsResponse(
                items,
                result.getNumber(),
                result.getSize(),
                result.getTotalElements(),
                result.getTotalPages(),
                result.hasNext(),
                result.hasPrevious()
        );
    }

    @Transactional(readOnly = true)
    public AdminStatsResponse getAdminStats() {
        long total = repository.count();
        long school = repository.countByStudentType(StudentType.SCHOOL);
        long college = repository.countByStudentType(StudentType.COLLEGE);
        boolean open = registrationStatusService.isRegistrationsOpen();
        List<String> degrees = repository.findDistinctCollegeDegrees();
        List<String> courses = repository.findDistinctCollegeCourses();
        List<Integer> years = repository.findDistinctResultYears();
        return new AdminStatsResponse(total, school, college, open, degrees, courses, years);
    }

    @Transactional(readOnly = true)
    public StudentSubmission getById(Long id) throws FileNotFoundException {
        return repository.findById(id)
                .orElseThrow(() -> new FileNotFoundException("વિદ્યાર્થીનો રેકોર્ડ મળ્યો નથી."));
    }

    @Transactional(readOnly = true)
    public StudentSubmission verifyAndGetByPublicToken(Long id, String token) throws FileNotFoundException {
        if (token == null || token.isBlank()) {
            throw new SecurityException("અમાન્ય અથવા અધૂરી માર્કશીટ લિંક.");
        }
        StudentSubmission submission = repository.findById(id)
                .orElseThrow(() -> new FileNotFoundException("માર્કશીટ રેકોર્ડ મળ્યો નથી."));

        byte[] expected = submission.getMarksheetToken().getBytes(StandardCharsets.UTF_8);
        byte[] provided = token.trim().getBytes(StandardCharsets.UTF_8);
        if (!MessageDigest.isEqual(expected, provided)) {
            throw new SecurityException("આ માર્કશીટ જોવા માટે માન્ય લિંક નથી.");
        }
        return submission;
    }

    @Transactional(readOnly = true)
    public MarksheetPublicViewDto getPublicMarksheetInfo(Long id, String token) throws FileNotFoundException {
        return MarksheetPublicViewDto.from(verifyAndGetByPublicToken(id, token));
    }

    public InputStream openMarksheetStream(StudentSubmission submission) throws IOException {
        return storageService.loadStream(submission.getMarksheetStorageType(), submission.getMarksheetStorageKey());
    }

    public static Sort buildSort(String sortBy, String sortDir) {
        boolean asc = "asc".equalsIgnoreCase(sortDir);
        Sort.Direction dir = asc ? Sort.Direction.ASC : Sort.Direction.DESC;
        String key = sortBy == null ? "createdAt" : sortBy.trim();

        return switch (key) {
            case "percentage" -> Sort.by(
                    new Sort.Order(dir, "schoolPercentage").nullsLast(),
                    Sort.Order.desc("createdAt"),
                    Sort.Order.desc("id")
            );
            case "percentile" -> Sort.by(
                    new Sort.Order(dir, "schoolPercentile").nullsLast(),
                    Sort.Order.desc("createdAt"),
                    Sort.Order.desc("id")
            );
            case "cgpa" -> Sort.by(
                    new Sort.Order(dir, "collegeCgpa").nullsLast(),
                    Sort.Order.desc("createdAt"),
                    Sort.Order.desc("id")
            );
            default -> Sort.by(
                    new Sort.Order(dir, "createdAt"),
                    new Sort.Order(dir, "id")
            );
        };
    }

    private String normalizeOptionalGrade(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        String trimmed = raw.trim();
        if (trimmed.length() > 30) {
            throw new IllegalArgumentException("ગ્રેડ મહત્તમ ૩૦ અક્ષરો સુધી લખી શકાય છે.");
        }
        return trimmed;
    }

    private ParsedResultYear parseCompulsoryResultYear(String raw) {
        if (raw == null || raw.isBlank()) {
            return new ParsedResultYear(2026, "2025-2026");
        }
        String trimmed = raw.trim();
        if ("2025-2026".equals(trimmed) || "૨૦૨૫-૨૦૨૬".equals(trimmed) || "2026".equals(trimmed)) {
            return new ParsedResultYear(2026, "2025-2026");
        }
        throw new IllegalArgumentException("પરિણામનું વર્ષ ૨૦૨૫-૨૦૨૬ હોવું ફરજિયાત છે.");
    }

    private record ParsedResultYear(int numericYear, String label) {
    }

    private String requireText(String val, String errorMsg, int maxLen) {
        if (val == null || val.isBlank()) {
            throw new IllegalArgumentException(errorMsg);
        }
        String trimmed = val.trim();
        if (trimmed.length() > maxLen) {
            throw new IllegalArgumentException("દાખલ કરેલ માહિતી ખૂબ લાંબી છે (મહત્તમ " + maxLen + " અક્ષરો).");
        }
        return trimmed;
    }

    private String normalizeAndValidateMobile(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new IllegalArgumentException("પિતાનો મોબાઈલ નંબર દાખલ કરવો ફરજિયાત છે.");
        }
        String digits = raw.replaceAll("[^0-9]", "");
        if (digits.length() == 12 && digits.startsWith("91")) {
            digits = digits.substring(2);
        } else if (digits.length() == 11 && digits.startsWith("0")) {
            digits = digits.substring(1);
        }
        if (!digits.matches("^[6-9]\\d{9}$")) {
            throw new IllegalArgumentException("માન્ય 10 અંકનો મોબાઈલ નંબર દાખલ કરો.");
        }
        return digits;
    }

    private StudentType parseStudentType(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new IllegalArgumentException("વિદ્યાર્થીનો વિભાગ (શાળા અથવા કોલેજ) પસંદ કરો.");
        }
        try {
            return StudentType.valueOf(raw.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("અમાન્ય વિદ્યાર્થી વિભાગ: " + raw);
        }
    }

    private StudentType parseOptionalStudentType(String raw) {
        if (raw == null || raw.isBlank() || "ALL".equalsIgnoreCase(raw.trim())) {
            return null;
        }
        return parseStudentType(raw);
    }

    private String generateSubmissionCode() {
        StringBuilder sb = new StringBuilder("EV26-");
        for (int i = 0; i < 8; i++) {
            sb.append(CODE_ALPHABET.charAt(RANDOM.nextInt(CODE_ALPHABET.length())));
        }
        return sb.toString();
    }

    private String generateSecureToken() {
        byte[] buf = new byte[32];
        RANDOM.nextBytes(buf);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(buf);
    }
}
