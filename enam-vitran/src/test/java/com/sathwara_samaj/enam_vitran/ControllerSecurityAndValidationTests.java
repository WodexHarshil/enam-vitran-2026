package com.sathwara_samaj.enam_vitran;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.sathwara_samaj.enam_vitran.config.AppProperties;
import com.sathwara_samaj.enam_vitran.config.WebConfig;
import com.sathwara_samaj.enam_vitran.controller.AdminAuthController;
import com.sathwara_samaj.enam_vitran.controller.AdminSubmissionController;
import com.sathwara_samaj.enam_vitran.controller.HealthController;
import com.sathwara_samaj.enam_vitran.controller.PublicSubmissionController;
import com.sathwara_samaj.enam_vitran.dto.DeleteResultResponse;
import com.sathwara_samaj.enam_vitran.dto.SubmissionResponse;
import com.sathwara_samaj.enam_vitran.exception.RegistrationClosedException;
import com.sathwara_samaj.enam_vitran.security.AdminAuthFilter;
import com.sathwara_samaj.enam_vitran.security.AdminAuthInterceptor;
import com.sathwara_samaj.enam_vitran.security.AdminTokenService;
import com.sathwara_samaj.enam_vitran.security.LoginRateLimiter;
import com.sathwara_samaj.enam_vitran.service.ExcelExportService;
import com.sathwara_samaj.enam_vitran.service.RegistrationStatusService;
import com.sathwara_samaj.enam_vitran.service.RegistrationStatusService.RegistrationStatus;
import com.sathwara_samaj.enam_vitran.service.SubmissionService;
import com.sathwara_samaj.enam_vitran.service.ZipExportService;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(controllers = {
    HealthController.class,
    AdminAuthController.class,
    PublicSubmissionController.class,
    AdminSubmissionController.class
})
@Import({WebConfig.class, AdminAuthFilter.class, AdminAuthInterceptor.class, AdminTokenService.class, LoginRateLimiter.class})
@EnableConfigurationProperties(AppProperties.class)
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_EACH_TEST_METHOD)
class ControllerSecurityAndValidationTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private AdminTokenService tokenService;

    @MockitoBean
    private SubmissionService submissionService;

    @MockitoBean
    private RegistrationStatusService registrationStatusService;

    @MockitoBean
    private ExcelExportService excelExportService;

    @MockitoBean
    private ZipExportService zipExportService;

    @Test
    void healthEndpointIsPublic() throws Exception {
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));
    }

    @Test
    void adminEndpointsBlockAllUnauthenticatedAndBypassAttempts() throws Exception {
        mockMvc.perform(get("/api/admin/stats")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/admin/verify")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/admin/login")).andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/admin/login;bypass=1")).andExpect(status().isUnauthorized());
        mockMvc.perform(delete("/api/admin/submissions/1")).andExpect(status().isUnauthorized());
        mockMvc.perform(delete("/api/admin/submissions/by-code/EV26-AAA11111")).andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/admin/submissions/bulk-delete")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"ids\":[1,2]}"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/admin/submissions/delete-all")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"confirm\":true}"))
                .andExpect(status().isUnauthorized());

        // Export token must never work on non-export endpoints
        String exportToken = tokenService.issueExportToken().token();
        mockMvc.perform(get("/api/admin/stats").header("Authorization", "Bearer " + exportToken))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/admin/submissions/delete-all")
                        .param("auth", exportToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"confirm\":true}"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/admin/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"password\":\"wrong\"}"))
                .andExpect(status().isUnauthorized());

        String loginBody = mockMvc.perform(post("/api/admin/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"password\":\"Sathwara_Samaj@EnamVitran#2026\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andReturn()
                .getResponse()
                .getContentAsString();

        String sessionToken = loginBody.replaceAll("(?s).*\"token\"\\s*:\\s*\"([^\"]+)\".*", "$1");

        mockMvc.perform(get("/api/admin/verify").header("Authorization", "Bearer " + sessionToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.authenticated").value(true));

        when(submissionService.deleteByIds(List.of(1L, 2L)))
                .thenReturn(new DeleteResultResponse(2L, "deleted"));
        mockMvc.perform(post("/api/admin/submissions/bulk-delete")
                        .header("Authorization", "Bearer " + sessionToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"ids\":[1,2]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.deletedCount").value(2));

        // Logout revokes token server-side immediately
        mockMvc.perform(post("/api/admin/logout").header("Authorization", "Bearer " + sessionToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.loggedOut").value(true));

        mockMvc.perform(get("/api/admin/verify").header("Authorization", "Bearer " + sessionToken))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void loginRateLimiterCannotBeBypassedBySpoofingLeftmostXForwardedFor() throws Exception {
        for (int i = 0; i < 5; i++) {
            mockMvc.perform(post("/api/admin/login")
                            .header("X-Forwarded-For", "10.0.0." + i + ", 198.51.100.42")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"password\":\"wrong\"}"))
                    .andExpect(status().isUnauthorized());
        }

        mockMvc.perform(post("/api/admin/login")
                        .header("X-Forwarded-For", "203.0.113.99, 198.51.100.42")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"password\":\"Sathwara_Samaj@EnamVitran#2026\"}"))
                .andExpect(status().isTooManyRequests());
    }

    @Test
    void publicSubmissionEndpointAcceptsSchoolAndCollegeMultipartForms() throws Exception {
        when(submissionService.createSubmission(
                any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), any()))
                .thenReturn(new SubmissionResponse(
                        1L, "EV26-TEST1234", "Aarav", "Parmar", "COLLEGE", 2026, "2025-2026", "A+", Instant.now(), "ok"));

        MockMultipartFile file = new MockMultipartFile(
                "marksheet", "marksheet.jpg", "image/jpeg", new byte[] {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF});

        mockMvc.perform(multipart("/api/submissions")
                        .file(file)
                        .param("studentSurname", "Parmar")
                        .param("studentName", "Aarav")
                        .param("fatherName", "Rameshbhai")
                        .param("fatherMobile", "9876543210")
                        .param("address", "Ahmedabad")
                        .param("studentType", "COLLEGE")
                        .param("collegeDegree", "B.E. / B.Tech")
                        .param("collegeCourse", "Computer Engineering / Computer Science")
                        .param("collegeCgpa", "8.75")
                        .param("grade", "A+")
                        .param("resultYear", "2025-2026"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.submissionCode").value("EV26-TEST1234"))
                .andExpect(jsonPath("$.resultYearLabel").value("2025-2026"));
    }

    @Test
    void publicMarksheetEndpointBlocksInvalidToken() throws Exception {
        when(submissionService.getPublicMarksheetInfo(eq(42L), eq("wrong-token")))
                .thenThrow(new SecurityException("આ માર્કશીટ જોવા માટે માન્ય લિંક નથી."));

        mockMvc.perform(get("/api/public/marksheets/42").param("token", "wrong-token"))
                .andExpect(status().isForbidden());
    }

    @Test
    void registrationStatusCanBeReadPubliclyAndToggledByAdmin() throws Exception {
        when(registrationStatusService.getStatus())
                .thenReturn(new RegistrationStatus(false, Instant.now()));
        when(registrationStatusService.setRegistrationsOpen(false))
                .thenReturn(new RegistrationStatus(false, Instant.now()));

        mockMvc.perform(get("/api/registrations/status"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.open").value(false));

        mockMvc.perform(post("/api/admin/registration-status")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"open\":false}"))
                .andExpect(status().isUnauthorized());

        String adminToken = tokenService.issueSessionToken().token();
        mockMvc.perform(post("/api/admin/registration-status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"open\":false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.open").value(false));

        when(submissionService.createSubmission(
                any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), any()))
                .thenThrow(new RegistrationClosedException("હાલમાં રજીસ્ટ્રેશન બંધ છે."));

        MockMultipartFile file = new MockMultipartFile(
                "marksheet", "marksheet.jpg", "image/jpeg", new byte[] {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF});

        mockMvc.perform(multipart("/api/submissions")
                        .file(file)
                        .param("studentSurname", "Parmar")
                        .param("studentName", "Aarav")
                        .param("fatherName", "Rameshbhai")
                        .param("fatherMobile", "9876543210")
                        .param("address", "Ahmedabad")
                        .param("studentType", "SCHOOL")
                        .param("schoolStandard", "10")
                        .param("schoolPercentile", "91.50")
                        .param("resultYear", "2025-2026"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("REGISTRATIONS_CLOSED"));
    }
}
