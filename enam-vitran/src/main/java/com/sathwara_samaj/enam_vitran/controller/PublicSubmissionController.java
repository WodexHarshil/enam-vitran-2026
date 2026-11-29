package com.sathwara_samaj.enam_vitran.controller;

import com.sathwara_samaj.enam_vitran.dto.MarksheetPublicViewDto;
import com.sathwara_samaj.enam_vitran.dto.RegistrationStatusResponse;
import com.sathwara_samaj.enam_vitran.dto.SubmissionResponse;
import com.sathwara_samaj.enam_vitran.model.StudentSubmission;
import com.sathwara_samaj.enam_vitran.service.RegistrationStatusService;
import com.sathwara_samaj.enam_vitran.service.SubmissionService;
import java.io.IOException;
import java.io.InputStream;
import java.math.BigDecimal;
import java.util.Locale;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class PublicSubmissionController {

    private final SubmissionService submissionService;
    private final RegistrationStatusService registrationStatusService;

    @GetMapping("/registrations/status")
    public ResponseEntity<RegistrationStatusResponse> getRegistrationStatus() {
        var status = registrationStatusService.getStatus();
        return ResponseEntity.ok()
                .header(HttpHeaders.CACHE_CONTROL, "no-store")
                .body(new RegistrationStatusResponse(status.open(), status.updatedAt()));
    }

    @PostMapping(value = "/submissions", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<SubmissionResponse> submitForm(
            @RequestParam("studentName") String studentName,
            @RequestParam("studentSurname") String studentSurname,
            @RequestParam("fatherName") String fatherName,
            @RequestParam("fatherMobile") String fatherMobile,
            @RequestParam("address") String address,
            @RequestParam("studentType") String studentType,
            @RequestParam(value = "schoolStandard", required = false) String schoolStandardRaw,
            @RequestParam(value = "schoolPercentage", required = false) String schoolPercentageRaw,
            @RequestParam(value = "schoolPercentile", required = false) String schoolPercentileRaw,
            @RequestParam(value = "collegeDegree", required = false) String collegeDegree,
            @RequestParam(value = "collegeDegreeOther", required = false) String collegeDegreeOther,
            @RequestParam(value = "collegeCourse", required = false) String collegeCourse,
            @RequestParam(value = "collegeCourseOther", required = false) String collegeCourseOther,
            @RequestParam(value = "collegeCgpa", required = false) String collegeCgpaRaw,
            @RequestParam(value = "grade", required = false) String grade,
            @RequestParam(value = "resultYear", required = false) String resultYear,
            @RequestPart("marksheet") MultipartFile marksheet
    ) {
        Integer schoolStandard = parseOptionalInt(schoolStandardRaw, "શાળાનું ધોરણ માન્ય નથી.");
        BigDecimal schoolPercentage = parseOptionalDecimal(schoolPercentageRaw, "ટકાવારી માન્ય સંખ્યા સ્વરૂપમાં દાખલ કરો.");
        BigDecimal schoolPercentile = parseOptionalDecimal(schoolPercentileRaw, "પર્સેન્ટાઈલ માન્ય સંખ્યા સ્વરૂપમાં દાખલ કરો.");
        BigDecimal collegeCgpa = parseOptionalDecimal(collegeCgpaRaw, "સીજીપીએ માન્ય સંખ્યા સ્વરૂપમાં દાખલ કરો.");

        SubmissionResponse created = submissionService.createSubmission(
                studentName,
                studentSurname,
                fatherName,
                fatherMobile,
                address,
                studentType,
                schoolStandard,
                schoolPercentage,
                schoolPercentile,
                collegeDegree,
                collegeDegreeOther,
                collegeCourse,
                collegeCourseOther,
                collegeCgpa,
                grade,
                resultYear,
                marksheet
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping("/public/marksheets/{id}")
    public ResponseEntity<MarksheetPublicViewDto> getMarksheetMetadata(
            @PathVariable Long id,
            @RequestParam("token") String token
    ) throws IOException {
        MarksheetPublicViewDto dto = submissionService.getPublicMarksheetInfo(id, token);
        return ResponseEntity.ok()
                .header(HttpHeaders.CACHE_CONTROL, "private, no-store")
                .header("Referrer-Policy", "no-referrer")
                .body(dto);
    }

    @GetMapping("/public/marksheets/{id}/image")
    public ResponseEntity<StreamingResponseBody> streamPublicMarksheetImage(
            @PathVariable Long id,
            @RequestParam("token") String token,
            @RequestParam(value = "download", defaultValue = "false") boolean download
    ) throws IOException {
        StudentSubmission submission = submissionService.verifyAndGetByPublicToken(id, token);
        return streamMarksheetResponse(submission, download);
    }

    public ResponseEntity<StreamingResponseBody> streamMarksheetResponse(
            StudentSubmission submission,
            boolean download
    ) {
        String ext = extensionFromContentType(submission.getMarksheetContentType());
        String filename = submission.getSubmissionCode() + "_" + submission.getFatherMobile() + "." + ext;

        ContentDisposition disposition = download
                ? ContentDisposition.attachment().filename(filename).build()
                : ContentDisposition.inline().filename(filename).build();

        StreamingResponseBody body = outputStream -> {
            try (InputStream in = submissionService.openMarksheetStream(submission)) {
                in.transferTo(outputStream);
            }
        };

        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(submission.getMarksheetContentType()))
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
                .header(HttpHeaders.CACHE_CONTROL, "private, no-store")
                .header("X-Content-Type-Options", "nosniff")
                .header("Referrer-Policy", "no-referrer")
                .body(body);
    }

    private Integer parseOptionalInt(String raw, String errorMsg) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        String normalized = normalizeAsciiDigits(raw.trim());
        try {
            return Integer.valueOf(normalized);
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException(errorMsg);
        }
    }

    private BigDecimal parseOptionalDecimal(String raw, String errorMsg) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        String normalized = normalizeAsciiDigits(raw.trim()).replace(',', '.');
        try {
            return new BigDecimal(normalized);
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException(errorMsg);
        }
    }

    private String normalizeAsciiDigits(String input) {
        StringBuilder sb = new StringBuilder(input.length());
        for (int i = 0; i < input.length(); i++) {
            char ch = input.charAt(i);
            if (ch >= '૦' && ch <= '૯') {
                sb.append((char) ('0' + (ch - '૦')));
            } else {
                sb.append(ch);
            }
        }
        return sb.toString();
    }

    private String extensionFromContentType(String contentType) {
        if (contentType == null) {
            return "jpg";
        }
        String lower = contentType.toLowerCase(Locale.ROOT);
        if ("application/pdf".equals(lower)) {
            return "pdf";
        }
        if ("image/png".equals(lower)) {
            return "png";
        }
        if ("image/webp".equals(lower)) {
            return "webp";
        }
        if ("image/gif".equals(lower)) {
            return "gif";
        }
        if ("image/bmp".equals(lower)) {
            return "bmp";
        }
        if ("image/heic".equals(lower) || "image/heif".equals(lower)) {
            return "heic";
        }
        return "jpg";
    }
}
