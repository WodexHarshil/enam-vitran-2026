package com.sathwara_samaj.enam_vitran.controller;

import com.sathwara_samaj.enam_vitran.config.AppProperties;
import com.sathwara_samaj.enam_vitran.dto.AdminStatsResponse;
import com.sathwara_samaj.enam_vitran.dto.BulkDeleteRequest;
import com.sathwara_samaj.enam_vitran.dto.DeleteAllRequest;
import com.sathwara_samaj.enam_vitran.dto.DeleteResultResponse;
import com.sathwara_samaj.enam_vitran.dto.PagedSubmissionsResponse;
import com.sathwara_samaj.enam_vitran.dto.RegistrationStatusResponse;
import com.sathwara_samaj.enam_vitran.dto.SubmissionSummaryDto;
import com.sathwara_samaj.enam_vitran.dto.UpdateRegistrationStatusRequest;
import com.sathwara_samaj.enam_vitran.model.StudentSubmission;
import com.sathwara_samaj.enam_vitran.model.StudentType;
import com.sathwara_samaj.enam_vitran.service.ExcelExportService;
import com.sathwara_samaj.enam_vitran.service.RegistrationStatusService;
import com.sathwara_samaj.enam_vitran.service.SubmissionService;
import com.sathwara_samaj.enam_vitran.service.ZipExportService;
import jakarta.servlet.http.HttpServletRequest;
import java.io.FileNotFoundException;
import java.io.IOException;
import java.net.URI;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminSubmissionController {

    private static final MediaType XLSX_MEDIA_TYPE = MediaType.parseMediaType(
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");

    private final SubmissionService submissionService;
    private final RegistrationStatusService registrationStatusService;
    private final ExcelExportService excelExportService;
    private final ZipExportService zipExportService;
    private final PublicSubmissionController publicController;
    private final AppProperties appProperties;

    @PostMapping("/registration-status")
    public RegistrationStatusResponse updateRegistrationStatus(
            @RequestBody UpdateRegistrationStatusRequest request
    ) {
        var updated = registrationStatusService.setRegistrationsOpen(request.open());
        return new RegistrationStatusResponse(updated.open(), updated.updatedAt());
    }

    @GetMapping("/submissions")
    public PagedSubmissionsResponse listSubmissions(
            @RequestParam(value = "studentType", required = false) String studentType,
            @RequestParam(value = "standard", required = false) Integer standard,
            @RequestParam(value = "degree", required = false) String degree,
            @RequestParam(value = "course", required = false) String course,
            @RequestParam(value = "resultYear", required = false) Integer resultYear,
            @RequestParam(value = "search", required = false) String search,
            @RequestParam(value = "sortBy", defaultValue = "createdAt") String sortBy,
            @RequestParam(value = "sortDir", defaultValue = "desc") String sortDir,
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "25") int size
    ) {
        return submissionService.findAdminSubmissions(
                studentType, standard, degree, course, resultYear, search, sortBy, sortDir, page, size
        );
    }

    @GetMapping("/submissions/by-code/{submissionCode}")
    public SubmissionSummaryDto findByCode(@PathVariable String submissionCode) throws FileNotFoundException {
        return submissionService.getSummaryByCode(submissionCode);
    }

    @DeleteMapping("/submissions/{id}")
    public DeleteResultResponse deleteById(@PathVariable Long id) throws FileNotFoundException {
        return submissionService.deleteById(id);
    }

    @DeleteMapping("/submissions/by-code/{submissionCode}")
    public DeleteResultResponse deleteByCode(@PathVariable String submissionCode) throws FileNotFoundException {
        return submissionService.deleteBySubmissionCode(submissionCode);
    }

    @PostMapping("/submissions/bulk-delete")
    public DeleteResultResponse bulkDelete(@RequestBody BulkDeleteRequest request) {
        return submissionService.deleteByIds(request != null ? request.ids() : null);
    }

    @PostMapping("/submissions/delete-all")
    public DeleteResultResponse deleteAll(@RequestBody DeleteAllRequest request) {
        if (request == null || !request.confirm()) {
            throw new IllegalArgumentException("તમામ રેકોર્ડ કાઢી નાખવા માટે પુષ્ટિ કરવી ફરજિયાત છે.");
        }
        return submissionService.deleteAllSubmissions();
    }

    @GetMapping("/stats")
    public AdminStatsResponse stats() {
        return submissionService.getAdminStats();
    }

    @GetMapping("/submissions/{id}/marksheet")
    public ResponseEntity<StreamingResponseBody> getSubmissionMarksheet(
            @PathVariable Long id,
            @RequestParam(value = "download", defaultValue = "false") boolean download
    ) throws IOException {
        StudentSubmission submission = submissionService.getById(id);
        return publicController.streamMarksheetResponse(submission, download);
    }

    @GetMapping("/export/excel")
    public ResponseEntity<StreamingResponseBody> exportExcel(
            @RequestParam(value = "viewerBaseUrl", required = false) String viewerBaseUrl,
            @RequestParam(value = "studentType", required = false) String studentTypeRaw,
            @RequestParam(value = "standard", required = false) Integer standard,
            @RequestParam(value = "degree", required = false) String degree,
            @RequestParam(value = "course", required = false) String course,
            @RequestParam(value = "resultYear", required = false) Integer resultYear,
            @RequestParam(value = "search", required = false) String search,
            @RequestParam(value = "sortBy", defaultValue = "createdAt") String sortBy,
            @RequestParam(value = "sortDir", defaultValue = "desc") String sortDir,
            HttpServletRequest request
    ) {
        String safeViewerBase = resolveSafeViewerBaseUrl(viewerBaseUrl, request);
        StudentType studentType = parseOptionalType(studentTypeRaw);

        String filename = studentType == null
                ? "satwara-samaj-enam-vitran-2025-2026-all.xlsx"
                : "satwara-samaj-enam-vitran-2025-2026-filtered.xlsx";

        StreamingResponseBody body = outputStream -> excelExportService.writeExcel(
                outputStream,
                safeViewerBase,
                studentType,
                standard,
                degree,
                course,
                resultYear,
                search,
                sortBy,
                sortDir
        );

        return ResponseEntity.ok()
                .contentType(XLSX_MEDIA_TYPE)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(filename).build().toString())
                .header(HttpHeaders.CACHE_CONTROL, "private, no-store")
                .body(body);
    }

    @GetMapping("/export/marksheets-zip")
    public ResponseEntity<StreamingResponseBody> exportAllMarksheetsZip() {
        StreamingResponseBody body = zipExportService::writeAllMarksheetsZip;
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType("application/zip"))
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment()
                                .filename("satwara-samaj-enam-vitran-2025-2026-marksheets.zip")
                                .build()
                                .toString())
                .header(HttpHeaders.CACHE_CONTROL, "private, no-store")
                .body(body);
    }

    private StudentType parseOptionalType(String raw) {
        if (raw == null || raw.isBlank() || "ALL".equalsIgnoreCase(raw.trim())) {
            return null;
        }
        return StudentType.valueOf(raw.trim().toUpperCase());
    }

    private String resolveSafeViewerBaseUrl(String candidate, HttpServletRequest request) {
        String fallback = appProperties.getFrontendUrl();
        if (candidate == null || candidate.isBlank()) {
            String origin = request.getHeader(HttpHeaders.ORIGIN);
            if (isAllowedOrigin(origin)) {
                return origin;
            }
            return fallback;
        }
        String trimmed = candidate.trim().replaceAll("/+$", "");
        if (isAllowedOrigin(trimmed)) {
            return trimmed;
        }
        return fallback;
    }

    private boolean isAllowedOrigin(String url) {
        if (url == null || url.isBlank()) {
            return false;
        }
        try {
            URI parsed = URI.create(url);
            String scheme = parsed.getScheme();
            if (!"http".equalsIgnoreCase(scheme) && !"https".equalsIgnoreCase(scheme)) {
                return false;
            }
            if (parsed.getHost() == null) {
                return false;
            }
            String normalized = scheme.toLowerCase() + "://" + parsed.getAuthority().toLowerCase();
            String configuredFrontend = appProperties.getFrontendUrl().replaceAll("/+$", "").toLowerCase();
            if (normalized.equals(configuredFrontend)) {
                return true;
            }
            for (String allowed : appProperties.getCors().getAllowedOrigins()) {
                String cleanAllowed = allowed.trim().replaceAll("/+$", "").toLowerCase();
                if ("*".equals(cleanAllowed) || normalized.equals(cleanAllowed)) {
                    return true;
                }
                if (cleanAllowed.startsWith("https://*.") && normalized.startsWith("https://")) {
                    String suffix = cleanAllowed.substring("https://*".length());
                    if (parsed.getHost().toLowerCase().endsWith(suffix)) {
                        return true;
                    }
                }
            }
            return false;
        } catch (Exception e) {
            return false;
        }
    }
}
