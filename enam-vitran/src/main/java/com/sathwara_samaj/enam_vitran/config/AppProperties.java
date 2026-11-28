package com.sathwara_samaj.enam_vitran.config;

import java.util.List;
import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Getter
@Setter
@Configuration
@ConfigurationProperties(prefix = "app")
public class AppProperties {

    private Admin admin = new Admin();
    private Cors cors = new Cors();
    private Storage storage = new Storage();
    private String frontendUrl = "http://localhost:4200";
    private long maxMarksheetSizeBytes = 2L * 1024L * 1024L;

    @Getter
    @Setter
    public static class Admin {
        private String password = "Sathwara_Samaj@EnamVitran#2026";
        private String tokenSecret = "SathwaraSamajEnamVitran2026SecretKeyForStatelessHmacSigning!";
        private long tokenTtlSeconds = 43200; // 12 hours
        private long exportTokenTtlSeconds = 300; // 5 minutes
    }

    @Getter
    @Setter
    public static class Cors {
        private List<String> allowedOrigins = List.of("http://localhost:4200");
    }

    @Getter
    @Setter
    public static class Storage {
        /**
         * Modes: auto, s3, database, local
         * In 'auto' mode, uses S3 if endpoint/bucket/keys are configured, otherwise PostgreSQL database storage.
         */
        private String mode = "auto";
        private String localDir = "./uploads/marksheets";
        private S3 s3 = new S3();

        @Getter
        @Setter
        public static class S3 {
            private String endpoint = "";
            private String region = "us-east-005";
            private String bucket = "";
            private String accessKey = "";
            private String secretKey = "";
            private boolean pathStyle = true;

            public boolean isConfigured() {
                return endpoint != null && !endpoint.isBlank()
                        && bucket != null && !bucket.isBlank()
                        && accessKey != null && !accessKey.isBlank()
                        && secretKey != null && !secretKey.isBlank();
            }
        }
    }
}
