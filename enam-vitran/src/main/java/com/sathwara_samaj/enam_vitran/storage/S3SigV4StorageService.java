package com.sathwara_samaj.enam_vitran.storage;

import com.sathwara_samaj.enam_vitran.config.AppProperties;
import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.stereotype.Service;

/**
 * Lightweight zero-dependency AWS Signature V4 S3-compatible client
 * supporting Cloudflare R2, Backblaze B2, MinIO, and AWS S3.
 */
@Service
public class S3SigV4StorageService {

    private static final DateTimeFormatter AMZ_DATE_FMT =
            DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss'Z'").withZone(ZoneOffset.UTC);
    private static final DateTimeFormatter DATE_STAMP_FMT =
            DateTimeFormatter.ofPattern("yyyyMMdd").withZone(ZoneOffset.UTC);
    private static final String EMPTY_SHA256 =
            "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855";
    private static final int MAX_ATTEMPTS = 3;

    private final AppProperties appProperties;
    private final HttpClient httpClient;

    public S3SigV4StorageService(AppProperties appProperties) {
        this.appProperties = appProperties;
        // HTTP/1.1 avoids intermittent HTTP/2 GOAWAY / stream reset errors against Backblaze B2 S3 endpoints
        this.httpClient = HttpClient.newBuilder()
                .version(HttpClient.Version.HTTP_1_1)
                .connectTimeout(Duration.ofSeconds(15))
                .build();
    }

    public void store(String key, byte[] bytes, String contentType) throws IOException {
        AppProperties.Storage.S3 s3 = appProperties.getStorage().getS3();
        URI uri = buildObjectUri(s3, key);
        String payloadHash = sha256Hex(bytes);

        IOException lastError = null;
        for (int attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
            Instant now = Instant.now();
            String amzDate = AMZ_DATE_FMT.format(now);
            String dateStamp = DATE_STAMP_FMT.format(now);
            String authorization = signRequest("PUT", uri, s3, payloadHash, amzDate, dateStamp);

            HttpRequest request = HttpRequest.newBuilder(uri)
                    .timeout(Duration.ofSeconds(90))
                    .header("x-amz-content-sha256", payloadHash)
                    .header("x-amz-date", amzDate)
                    .header("Content-Type", contentType)
                    .header("Authorization", authorization)
                    .PUT(HttpRequest.BodyPublishers.ofByteArray(bytes))
                    .build();

            try {
                HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
                int status = response.statusCode();
                if (status >= 200 && status < 300) {
                    return;
                }
                lastError = new IOException("S3 PUT failed with status " + status + ": " + response.body());
                if (status < 500 && status != 429) {
                    throw lastError;
                }
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                throw new IOException("S3 upload interrupted", e);
            } catch (IOException e) {
                lastError = e;
            }

            if (attempt < MAX_ATTEMPTS) {
                sleepBeforeRetry(attempt);
            }
        }
        throw lastError != null ? lastError : new IOException("S3 PUT failed");
    }

    public InputStream loadStream(String key) throws IOException {
        AppProperties.Storage.S3 s3 = appProperties.getStorage().getS3();
        URI uri = buildObjectUri(s3, key);

        IOException lastError = null;
        for (int attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
            Instant now = Instant.now();
            String amzDate = AMZ_DATE_FMT.format(now);
            String dateStamp = DATE_STAMP_FMT.format(now);
            String authorization = signRequest("GET", uri, s3, EMPTY_SHA256, amzDate, dateStamp);

            HttpRequest request = HttpRequest.newBuilder(uri)
                    .timeout(Duration.ofSeconds(90))
                    .header("x-amz-content-sha256", EMPTY_SHA256)
                    .header("x-amz-date", amzDate)
                    .header("Authorization", authorization)
                    .GET()
                    .build();

            try {
                HttpResponse<InputStream> response = httpClient.send(request, HttpResponse.BodyHandlers.ofInputStream());
                int status = response.statusCode();
                if (status >= 200 && status < 300) {
                    return response.body();
                }
                response.body().close();
                lastError = new IOException("S3 GET failed with status " + status);
                if (status < 500 && status != 429) {
                    throw lastError;
                }
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                throw new IOException("S3 download interrupted", e);
            } catch (IOException e) {
                lastError = e;
            }

            if (attempt < MAX_ATTEMPTS) {
                sleepBeforeRetry(attempt);
            }
        }
        throw lastError != null ? lastError : new IOException("S3 GET failed");
    }

    public void delete(String key) throws IOException {
        AppProperties.Storage.S3 s3 = appProperties.getStorage().getS3();
        if (!s3.isConfigured()) {
            return;
        }
        URI uri = buildObjectUri(s3, key);
        Instant now = Instant.now();
        String amzDate = AMZ_DATE_FMT.format(now);
        String dateStamp = DATE_STAMP_FMT.format(now);
        String authorization = signRequest("DELETE", uri, s3, EMPTY_SHA256, amzDate, dateStamp);

        HttpRequest request = HttpRequest.newBuilder(uri)
                .timeout(Duration.ofSeconds(30))
                .header("x-amz-content-sha256", EMPTY_SHA256)
                .header("x-amz-date", amzDate)
                .header("Authorization", authorization)
                .DELETE()
                .build();

        try {
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            int status = response.statusCode();
            if (status == 404 || (status >= 200 && status < 300)) {
                return;
            }
            throw new IOException("S3 DELETE failed with status " + status + ": " + response.body());
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IOException("S3 delete interrupted", e);
        }
    }

    private void sleepBeforeRetry(int attempt) throws IOException {
        try {
            Thread.sleep(350L * attempt);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IOException("S3 operation interrupted", e);
        }
    }

    private URI buildObjectUri(AppProperties.Storage.S3 s3, String key) {
        String rawEndpoint = s3.getEndpoint().trim().replaceAll("/+$", "");
        if (!rawEndpoint.startsWith("http://") && !rawEndpoint.startsWith("https://")) {
            rawEndpoint = "https://" + rawEndpoint;
        }
        String cleanEndpoint = rawEndpoint;
        String cleanKey = key.replaceAll("^/+", "");
        String encodedKey = awsUriEncode(cleanKey, false);

        if (s3.isPathStyle()) {
            return URI.create(cleanEndpoint + "/" + awsUriEncode(s3.getBucket(), true) + "/" + encodedKey);
        }
        URI base = URI.create(cleanEndpoint);
        String portPart = base.getPort() > 0 ? ":" + base.getPort() : "";
        return URI.create(base.getScheme() + "://" + s3.getBucket() + "." + base.getHost() + portPart + "/" + encodedKey);
    }

    private String signRequest(
            String method,
            URI uri,
            AppProperties.Storage.S3 s3,
            String payloadHash,
            String amzDate,
            String dateStamp
    ) throws IOException {
        String hostHeader = uri.getPort() > 0 ? uri.getHost() + ":" + uri.getPort() : uri.getHost();
        String canonicalUri = uri.getRawPath();
        if (canonicalUri == null || canonicalUri.isEmpty()) {
            canonicalUri = "/";
        }
        String canonicalHeaders = "host:" + hostHeader + "\n"
                + "x-amz-content-sha256:" + payloadHash + "\n"
                + "x-amz-date:" + amzDate + "\n";
        String signedHeaders = "host;x-amz-content-sha256;x-amz-date";

        String canonicalRequest = method + "\n"
                + canonicalUri + "\n"
                + "\n"
                + canonicalHeaders + "\n"
                + signedHeaders + "\n"
                + payloadHash;

        String region = (s3.getRegion() == null || s3.getRegion().isBlank()) ? "auto" : s3.getRegion().trim();
        String credentialScope = dateStamp + "/" + region + "/s3/aws4_request";
        String stringToSign = "AWS4-HMAC-SHA256\n"
                + amzDate + "\n"
                + credentialScope + "\n"
                + sha256Hex(canonicalRequest.getBytes(StandardCharsets.UTF_8));

        byte[] signingKey = getSignatureKey(s3.getSecretKey(), dateStamp, region, "s3");
        String signature = toHex(hmacSha256(signingKey, stringToSign));

        return "AWS4-HMAC-SHA256 Credential=" + s3.getAccessKey() + "/" + credentialScope
                + ", SignedHeaders=" + signedHeaders
                + ", Signature=" + signature;
    }

    private static byte[] getSignatureKey(String secretKey, String dateStamp, String region, String service)
            throws IOException {
        byte[] kSecret = ("AWS4" + secretKey).getBytes(StandardCharsets.UTF_8);
        byte[] kDate = hmacSha256(kSecret, dateStamp);
        byte[] kRegion = hmacSha256(kDate, region);
        byte[] kService = hmacSha256(kRegion, service);
        return hmacSha256(kService, "aws4_request");
    }

    private static byte[] hmacSha256(byte[] key, String data) throws IOException {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(key, "HmacSHA256"));
            return mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
        } catch (Exception e) {
            throw new IOException("HMAC signing failure", e);
        }
    }

    private static String sha256Hex(byte[] data) throws IOException {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            return toHex(md.digest(data));
        } catch (Exception e) {
            throw new IOException("SHA-256 failure", e);
        }
    }

    private static String toHex(byte[] bytes) {
        StringBuilder sb = new StringBuilder(bytes.length * 2);
        for (byte b : bytes) {
            sb.append(Character.forDigit((b >> 4) & 0xF, 16));
            sb.append(Character.forDigit(b & 0xF, 16));
        }
        return sb.toString();
    }

    private static String awsUriEncode(String input, boolean encodeSlash) {
        StringBuilder result = new StringBuilder();
        byte[] utf8 = input.getBytes(StandardCharsets.UTF_8);
        for (byte b : utf8) {
            int ch = b & 0xFF;
            if ((ch >= 'A' && ch <= 'Z') || (ch >= 'a' && ch <= 'z')
                    || (ch >= '0' && ch <= '9') || ch == '_' || ch == '-' || ch == '~' || ch == '.') {
                result.append((char) ch);
            } else if (ch == '/' && !encodeSlash) {
                result.append('/');
            } else {
                result.append('%');
                result.append(Character.toUpperCase(Character.forDigit((ch >> 4) & 0xF, 16)));
                result.append(Character.toUpperCase(Character.forDigit(ch & 0xF, 16)));
            }
        }
        return result.toString();
    }
}
