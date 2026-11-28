package com.sathwara_samaj.enam_vitran;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.sathwara_samaj.enam_vitran.config.AppProperties;
import com.sathwara_samaj.enam_vitran.exception.RegistrationClosedException;
import com.sathwara_samaj.enam_vitran.model.AppSetting;
import com.sathwara_samaj.enam_vitran.model.StorageType;
import com.sathwara_samaj.enam_vitran.model.StudentSubmission;
import com.sathwara_samaj.enam_vitran.model.StudentType;
import com.sathwara_samaj.enam_vitran.repository.AppSettingRepository;
import com.sathwara_samaj.enam_vitran.repository.StudentSubmissionRepository;
import com.sathwara_samaj.enam_vitran.security.AdminTokenService;
import com.sathwara_samaj.enam_vitran.service.ExcelExportService;
import com.sathwara_samaj.enam_vitran.service.ImageValidationService;
import com.sathwara_samaj.enam_vitran.service.RegistrationStatusService;
import com.sathwara_samaj.enam_vitran.service.SubmissionService;
import com.sathwara_samaj.enam_vitran.service.ZipExportService;
import com.sathwara_samaj.enam_vitran.storage.MarksheetStorageService;
import jakarta.persistence.EntityManager;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.mock.web.MockMultipartFile;

class EnamVitranApplicationTests {

    @Test
    void adminTokenAndPasswordVerificationWork() {
        AppProperties props = new AppProperties();
        AdminTokenService tokenService = new AdminTokenService(props);

        assertThat(tokenService.verifyPassword("Sathwara_Samaj@EnamVitran#2026")).isTrue();
        assertThat(tokenService.verifyPassword("wrong-password")).isFalse();

        var session = tokenService.issueSessionToken();
        assertThat(tokenService.validateToken(session.token(), AdminTokenService.SCOPE_SESSION)).isTrue();
        assertThat(tokenService.validateToken(session.token(), AdminTokenService.SCOPE_EXPORT)).isFalse();

        var export = tokenService.issueExportToken();
        assertThat(tokenService.validateToken(export.token(), AdminTokenService.SCOPE_EXPORT)).isTrue();
    }

    @Test
    void imageValidationEnforcesMagicBytesAndMax2Mb() {
        AppProperties props = new AppProperties();
        ImageValidationService validator = new ImageValidationService(props);

        byte[] jpegHeader = new byte[] {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 0x00, 0x10};
        MockMultipartFile validJpg = new MockMultipartFile("marksheet", "sheet.jpg", "image/jpeg", jpegHeader);
        var result = validator.validate(validJpg);
        assertThat(result.contentType()).isEqualTo("image/jpeg");
        assertThat(result.extension()).isEqualTo("jpg");

        MockMultipartFile pdfDisguised = new MockMultipartFile(
                "marksheet", "fake.jpg", "image/jpeg", "%PDF-1.4 fake".getBytes(StandardCharsets.UTF_8));
        assertThatThrownBy(() -> validator.validate(pdfDisguised))
                .isInstanceOf(IllegalArgumentException.class);

        byte[] oversized = new byte[2 * 1024 * 1024 + 5];
        oversized[0] = (byte) 0xFF;
        oversized[1] = (byte) 0xD8;
        oversized[2] = (byte) 0xFF;
        MockMultipartFile tooLarge = new MockMultipartFile("marksheet", "big.jpg", "image/jpeg", oversized);
        assertThatThrownBy(() -> validator.validate(tooLarge))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void excelExportGeneratesValidXlsxWithPerRecordHyperlinks() throws Exception {
        StudentSubmission s1 = sampleSubmission(1L, "EV26-AAA11111", "9876543210", StudentType.SCHOOL, "tok-1");
        StudentSubmission s2 = sampleSubmission(2L, "EV26-BBB22222", "9876543211", StudentType.COLLEGE, "tok-2");

        StudentSubmissionRepository repo = Mockito.mock(StudentSubmissionRepository.class);
        EntityManager em = Mockito.mock(EntityManager.class);
        Mockito.when(repo.findAll(Mockito.<Specification<StudentSubmission>>any(), Mockito.any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(s1, s2)));

        ExcelExportService exporter = new ExcelExportService(repo, em);
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        exporter.writeExcel(out, "https://example.vercel.app", null, null, null, null, null, null, "createdAt", "desc");

        Map<String, String> entries = unzipTextEntries(out.toByteArray());
        assertThat(entries).containsKeys(
                "[Content_Types].xml",
                "_rels/.rels",
                "xl/workbook.xml",
                "xl/_rels/workbook.xml.rels",
                "xl/styles.xml",
                "xl/worksheets/sheet1.xml",
                "xl/worksheets/_rels/sheet1.xml.rels"
        );
        assertThat(entries.get("xl/worksheets/sheet1.xml")).contains("<hyperlinks>");
        assertThat(entries.get("xl/worksheets/_rels/sheet1.xml.rels"))
                .contains("https://example.vercel.app/marksheet/1?token=tok-1")
                .contains("https://example.vercel.app/marksheet/2?token=tok-2");
    }

    @Test
    void zipExportCreatesMobileNumberFoldersEvenForDuplicateMobile() throws Exception {
        StudentSubmission s1 = sampleSubmission(1L, "EV26-AAA11111", "9876543210", StudentType.SCHOOL, "tok-1");
        StudentSubmission s2 = sampleSubmission(2L, "EV26-BBB22222", "9876543210", StudentType.COLLEGE, "tok-2");

        StudentSubmissionRepository repo = Mockito.mock(StudentSubmissionRepository.class);
        EntityManager em = Mockito.mock(EntityManager.class);
        MarksheetStorageService storage = Mockito.mock(MarksheetStorageService.class);

        Mockito.when(repo.findAllByOrderByIdAsc(Mockito.any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(s1, s2)));
        Mockito.when(storage.loadStream(Mockito.any(), Mockito.anyString()))
                .thenAnswer(inv -> new ByteArrayInputStream(new byte[] {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF}));

        ZipExportService zipService = new ZipExportService(repo, storage, em);
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        zipService.writeAllMarksheetsZip(out);

        Map<String, byte[]> entries = unzipBinaryEntries(out.toByteArray());
        assertThat(entries.keySet()).anyMatch(k -> k.startsWith("9876543210/EV26-AAA11111"));
        assertThat(entries.keySet()).anyMatch(k -> k.startsWith("9876543210_2/EV26-BBB22222"));
    }

    @Test
    void marksheetTokenStrictlyBelongsToItsOwnRecordAndSortUsesNullsLast() throws Exception {
        StudentSubmission s1 = sampleSubmission(1L, "EV26-AAA11111", "9876543210", StudentType.SCHOOL, "tok-1");
        StudentSubmission s2 = sampleSubmission(2L, "EV26-BBB22222", "9876543211", StudentType.COLLEGE, "tok-2");

        StudentSubmissionRepository repo = Mockito.mock(StudentSubmissionRepository.class);
        ImageValidationService validator = new ImageValidationService(new AppProperties());
        MarksheetStorageService storage = Mockito.mock(MarksheetStorageService.class);
        RegistrationStatusService regStatus = Mockito.mock(RegistrationStatusService.class);
        Mockito.when(regStatus.isRegistrationsOpen()).thenReturn(true);
        Mockito.when(repo.findById(1L)).thenReturn(Optional.of(s1));
        Mockito.when(repo.findById(2L)).thenReturn(Optional.of(s2));

        SubmissionService service = new SubmissionService(repo, validator, storage, regStatus);
        assertThat(service.verifyAndGetByPublicToken(1L, "tok-1").getId()).isEqualTo(1L);
        assertThatThrownBy(() -> service.verifyAndGetByPublicToken(2L, "tok-1"))
                .isInstanceOf(SecurityException.class);

        Mockito.when(regStatus.isRegistrationsOpen()).thenReturn(false);
        assertThatThrownBy(() -> service.createSubmission(
                "Aarav", "Parmar", "Rameshbhai", "9876543210", "Ahmedabad",
                "SCHOOL", 10, new BigDecimal("90"), null, null, null, null, null, null, 2026,
                new MockMultipartFile("marksheet", "m.jpg", "image/jpeg", new byte[] {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF})))
                .isInstanceOf(RegistrationClosedException.class);

        AppSettingRepository settingRepo = Mockito.mock(AppSettingRepository.class);
        Mockito.when(settingRepo.findById(RegistrationStatusService.KEY_REGISTRATIONS_OPEN))
                .thenReturn(Optional.of(new AppSetting(RegistrationStatusService.KEY_REGISTRATIONS_OPEN, "false", Instant.now())));
        RegistrationStatusService statusService = new RegistrationStatusService(settingRepo);
        assertThat(statusService.isRegistrationsOpen()).isFalse();

        Sort pctSort = SubmissionService.buildSort("percentile", "desc");
        Sort.Order pctOrder = pctSort.getOrderFor("schoolPercentile");
        assertThat(pctOrder).isNotNull();
        assertThat(pctOrder.getNullHandling()).isEqualTo(Sort.NullHandling.NULLS_LAST);
    }

    private StudentSubmission sampleSubmission(
            Long id, String code, String mobile, StudentType type, String token) {
        StudentSubmission s = new StudentSubmission();
        s.setId(id);
        s.setSubmissionCode(code);
        s.setStudentName("Aarav");
        s.setStudentSurname("Parmar");
        s.setFatherName("Rameshbhai");
        s.setFatherMobile(mobile);
        s.setAddress("Ahmedabad, Gujarat");
        s.setStudentType(type);
        if (type == StudentType.SCHOOL) {
            s.setSchoolStandard(10);
            s.setSchoolPercentage(new BigDecimal("92.50"));
            s.setSchoolPercentile(new BigDecimal("98.10"));
        } else {
            s.setCollegeDegree("B.E. / B.Tech");
            s.setCollegeCourse("Computer Engineering / Computer Science");
            s.setCollegeCgpa(new BigDecimal("9.15"));
        }
        s.setResultYear(2026);
        s.setMarksheetStorageType(StorageType.DATABASE);
        s.setMarksheetStorageKey("marksheets/2026/" + code + ".jpg");
        s.setMarksheetOriginalFilename("marksheet.jpg");
        s.setMarksheetContentType("image/jpeg");
        s.setMarksheetSizeBytes(1024L);
        s.setMarksheetToken(token);
        s.setCreatedAt(Instant.now());
        return s;
    }

    private Map<String, String> unzipTextEntries(byte[] zipBytes) throws Exception {
        Map<String, String> map = new HashMap<>();
        try (ZipInputStream zis = new ZipInputStream(new ByteArrayInputStream(zipBytes))) {
            ZipEntry entry;
            while ((entry = zis.getNextEntry()) != null) {
                map.put(entry.getName(), new String(zis.readAllBytes(), StandardCharsets.UTF_8));
            }
        }
        return map;
    }

    private Map<String, byte[]> unzipBinaryEntries(byte[] zipBytes) throws Exception {
        Map<String, byte[]> map = new HashMap<>();
        try (ZipInputStream zis = new ZipInputStream(new ByteArrayInputStream(zipBytes))) {
            ZipEntry entry;
            while ((entry = zis.getNextEntry()) != null) {
                if (!entry.isDirectory()) {
                    map.put(entry.getName(), zis.readAllBytes());
                }
            }
        }
        return map;
    }
}
