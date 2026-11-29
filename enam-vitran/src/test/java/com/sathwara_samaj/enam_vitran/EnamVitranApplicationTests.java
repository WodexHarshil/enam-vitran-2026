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
import com.sathwara_samaj.enam_vitran.service.DatabaseHeartbeatService;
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
import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.Statement;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import javax.sql.DataSource;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.mock.web.MockMultipartFile;

class EnamVitranApplicationTests {

    @Test
    void adminTokenPasswordBindingAndRevocationWork() {
        AppProperties props = new AppProperties();
        AdminTokenService tokenService = new AdminTokenService(props);

        assertThat(tokenService.verifyPassword("Sathwara_Samaj@EnamVitran#2026")).isTrue();
        assertThat(tokenService.verifyPassword("wrong-password")).isFalse();

        var session = tokenService.issueSessionToken();
        assertThat(tokenService.validateToken(session.token(), AdminTokenService.SCOPE_SESSION)).isTrue();
        assertThat(tokenService.validateToken(session.token(), AdminTokenService.SCOPE_EXPORT)).isFalse();

        tokenService.revokeToken(session.token());
        assertThat(tokenService.validateToken(session.token(), AdminTokenService.SCOPE_SESSION)).isFalse();

        var session2 = tokenService.issueSessionToken();
        assertThat(tokenService.validateToken(session2.token(), AdminTokenService.SCOPE_SESSION)).isTrue();
        props.getAdmin().setPassword("ChangedPassword#123");
        assertThat(tokenService.validateToken(session2.token(), AdminTokenService.SCOPE_SESSION)).isFalse();

        var export = tokenService.issueExportToken();
        assertThat(tokenService.validateToken(export.token(), AdminTokenService.SCOPE_EXPORT)).isTrue();
    }

    @Test
    void marksheetValidationAllowsLargeImagesAndPdfsWhileBlockingInvalidFiles() {
        AppProperties props = new AppProperties();
        ImageValidationService validator = new ImageValidationService(props);

        byte[] largeJpeg = new byte[3 * 1024 * 1024];
        largeJpeg[0] = (byte) 0xFF;
        largeJpeg[1] = (byte) 0xD8;
        largeJpeg[2] = (byte) 0xFF;
        MockMultipartFile validLargeJpg = new MockMultipartFile("marksheet", "sheet.jpg", "image/jpeg", largeJpeg);
        var jpgResult = validator.validate(validLargeJpg);
        assertThat(jpgResult.contentType()).isEqualTo("image/jpeg");
        assertThat(jpgResult.extension()).isEqualTo("jpg");

        MockMultipartFile validPdf = new MockMultipartFile(
                "marksheet", "sheet.pdf", "application/pdf", "%PDF-1.4 sample".getBytes(StandardCharsets.UTF_8));
        var pdfResult = validator.validate(validPdf);
        assertThat(pdfResult.contentType()).isEqualTo("application/pdf");
        assertThat(pdfResult.extension()).isEqualTo("pdf");

        MockMultipartFile htmlDisguised = new MockMultipartFile(
                "marksheet", "evil.jpg", "image/jpeg", "<script>alert(1)</script>".getBytes(StandardCharsets.UTF_8));
        assertThatThrownBy(() -> validator.validate(htmlDisguised))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void databaseHeartbeatRunsSelect1QueryAndSeedsSettings() throws Exception {
        DataSource dataSource = Mockito.mock(DataSource.class);
        Connection conn = Mockito.mock(Connection.class);
        Statement stmt = Mockito.mock(Statement.class);
        ResultSet rs = Mockito.mock(ResultSet.class);
        @SuppressWarnings("unchecked")
        ObjectProvider<DataSource> dsProvider = Mockito.mock(ObjectProvider.class);
        AppSettingRepository settingRepo = Mockito.mock(AppSettingRepository.class);
        @SuppressWarnings("unchecked")
        ObjectProvider<AppSettingRepository> repoProvider = Mockito.mock(ObjectProvider.class);

        Mockito.when(dsProvider.getIfAvailable()).thenReturn(dataSource);
        Mockito.when(repoProvider.getIfAvailable()).thenReturn(settingRepo);
        Mockito.when(dataSource.getConnection()).thenReturn(conn);
        Mockito.when(conn.createStatement()).thenReturn(stmt);
        Mockito.when(stmt.executeQuery("SELECT 1")).thenReturn(rs);
        Mockito.when(rs.next()).thenReturn(true);

        DatabaseHeartbeatService heartbeat = new DatabaseHeartbeatService(dsProvider, repoProvider);
        assertThat(heartbeat.pingDatabase()).isTrue();
        Mockito.verify(stmt).executeQuery("SELECT 1");

        heartbeat.seedKeepaliveConfig();
        Mockito.verify(settingRepo, Mockito.atLeast(5)).save(Mockito.any(AppSetting.class));
    }

    @Test
    void excelExportGeneratesValidXlsxMatchingNewFormOrderAndColumns() throws Exception {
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
        String sheetXml = entries.get("xl/worksheets/sheet1.xml");
        assertThat(sheetXml)
                .contains("વિદ્યાર્થીની અટક")
                .contains("હાલનું સંપૂર્ણ સરનામું")
                .contains("ગ્રેડ")
                .contains("2025-2026")
                .contains("A1:R3")
                .contains("<hyperlink ref=\"Q2\"")
                .contains("<hyperlink ref=\"Q3\"");
        assertThat(entries.get("xl/worksheets/_rels/sheet1.xml.rels"))
                .contains("https://example.vercel.app/marksheet/1?token=tok-1")
                .contains("https://example.vercel.app/marksheet/2?token=tok-2");
    }

    @Test
    void zipExportCreatesRegistrationNumberFolders() throws Exception {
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
        assertThat(entries.keySet()).anyMatch(k -> k.startsWith("EV26-AAA11111/EV26-AAA11111"));
        assertThat(entries.keySet()).anyMatch(k -> k.startsWith("EV26-BBB22222/EV26-BBB22222"));
    }

    @Test
    void collegeAndSchoolSubmissionsAndAdminDeletionsWork() throws Exception {
        StudentSubmission s1 = sampleSubmission(1L, "EV26-AAA11111", "9876543210", StudentType.SCHOOL, "tok-1");
        StudentSubmission s2 = sampleSubmission(2L, "EV26-BBB22222", "9876543211", StudentType.COLLEGE, "tok-2");

        StudentSubmissionRepository repo = Mockito.mock(StudentSubmissionRepository.class);
        ImageValidationService validator = new ImageValidationService(new AppProperties());
        MarksheetStorageService storage = Mockito.mock(MarksheetStorageService.class);
        RegistrationStatusService regStatus = Mockito.mock(RegistrationStatusService.class);
        Mockito.when(regStatus.isRegistrationsOpen()).thenReturn(true);
        Mockito.when(storage.store(Mockito.anyString(), Mockito.any(), Mockito.anyString()))
                .thenReturn(StorageType.S3);
        Mockito.when(repo.findById(1L)).thenReturn(Optional.of(s1));
        Mockito.when(repo.findById(2L)).thenReturn(Optional.of(s2));
        Mockito.when(repo.findBySubmissionCodeIgnoreCase("EV26-BBB22222")).thenReturn(Optional.of(s2));
        Mockito.when(repo.findAllById(Mockito.any())).thenReturn(List.of(s1, s2));
        Mockito.when(repo.save(Mockito.any())).thenAnswer(inv -> {
            StudentSubmission arg = inv.getArgument(0);
            arg.setId(10L);
            return arg;
        });

        SubmissionService service = new SubmissionService(repo, validator, storage, regStatus);
        assertThat(service.verifyAndGetByPublicToken(1L, "tok-1").getId()).isEqualTo(1L);
        assertThatThrownBy(() -> service.verifyAndGetByPublicToken(2L, "tok-1"))
                .isInstanceOf(SecurityException.class);

        MockMultipartFile jpgFile = new MockMultipartFile(
                "marksheet", "m.jpg", "image/jpeg", new byte[] {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF});

        // College submission succeeds cleanly
        var collegeRes = service.createSubmission(
                "Aarav", "Parmar", "Rameshbhai", "9876543210", "Ahmedabad",
                "COLLEGE", null, null, null, "OTHER", "Custom Degree", "OTHER", "Custom Course",
                new BigDecimal("8.95"), "A+", "2025-2026", jpgFile);
        assertThat(collegeRes.studentType()).isEqualTo("COLLEGE");
        assertThat(collegeRes.resultYearLabel()).isEqualTo("2025-2026");

        // Std 10 without percentile must fail
        assertThatThrownBy(() -> service.createSubmission(
                "Aarav", "Parmar", "Rameshbhai", "9876543210", "Ahmedabad",
                "SCHOOL", 10, new BigDecimal("90"), null, null, null, null, null, null, "A1", "2025-2026", jpgFile))
                .isInstanceOf(IllegalArgumentException.class);

        // Delete by registration code cleans up DB and storage
        var singleDelete = service.deleteBySubmissionCode("EV26-BBB22222");
        assertThat(singleDelete.deletedCount()).isEqualTo(1L);
        Mockito.verify(repo).delete(s2);
        Mockito.verify(storage).delete(StorageType.DATABASE, s2.getMarksheetStorageKey());

        // Bulk delete
        var bulkRes = service.deleteByIds(List.of(1L, 2L));
        assertThat(bulkRes.deletedCount()).isEqualTo(2L);
        Mockito.verify(repo).deleteAll(List.of(s1, s2));

        // Delete all
        Mockito.when(repo.findAllByOrderByIdAsc(Mockito.any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(s1, s2)))
                .thenReturn(new PageImpl<>(List.of()));
        var allRes = service.deleteAllSubmissions();
        assertThat(allRes.deletedCount()).isEqualTo(2L);
        Mockito.verify(repo).deleteAllInBatch(List.of(s1, s2));

        Mockito.when(regStatus.isRegistrationsOpen()).thenReturn(false);
        assertThatThrownBy(() -> service.createSubmission(
                "Aarav", "Parmar", "Rameshbhai", "9876543210", "Ahmedabad",
                "SCHOOL", 10, null, new BigDecimal("95"), null, null, null, null, null, null, "2025-2026", jpgFile))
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
            s.setSchoolPercentage(null);
            s.setSchoolPercentile(new BigDecimal("98.10"));
            s.setGrade("A1");
        } else {
            s.setCollegeDegree("B.E. / B.Tech");
            s.setCollegeCourse("Computer Engineering / Computer Science");
            s.setCollegeCgpa(new BigDecimal("9.15"));
            s.setGrade("A+");
        }
        s.setResultYear(2026);
        s.setResultYearLabel("2025-2026");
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
