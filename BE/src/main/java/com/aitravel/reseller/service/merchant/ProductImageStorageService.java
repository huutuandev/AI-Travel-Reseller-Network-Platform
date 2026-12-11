package com.aitravel.reseller.service.merchant;

import com.aitravel.reseller.exception.ResourceNotFoundException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.UUID;
import java.util.regex.Pattern;

@Service
public class ProductImageStorageService {

    public static final String PUBLIC_URL_PREFIX = "/api/v1/public/product-images/";
    private static final long MAX_IMAGE_BYTES = 5L * 1024 * 1024;
    private static final Pattern SAFE_FILENAME =
            Pattern.compile("^[a-f0-9-]{36}\\.(jpg|png|webp)$");

    private final Path storageDir;

    public ProductImageStorageService(
            @Value("${app.uploads.product-images-dir:uploads/products}") String storageDir
    ) {
        this.storageDir = Paths.get(storageDir).toAbsolutePath().normalize();
    }

    public UploadedImage store(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Vui lòng chọn tệp ảnh hợp lệ.");
        }
        if (file.getSize() > MAX_IMAGE_BYTES) {
            throw new IllegalArgumentException("Ảnh sản phẩm không được vượt quá 5MB.");
        }

        byte[] header = readHeaderBytes(file);
        DetectedFormat format = detectImageFormat(header);
        if (format == null) {
            throw new IllegalArgumentException("Chỉ hỗ trợ ảnh định dạng JPG, PNG hoặc WebP.");
        }

        String fileName = UUID.randomUUID() + "." + format.extension();
        try {
            Files.createDirectories(storageDir);
            Path target = storageDir.resolve(fileName).normalize();
            if (!target.startsWith(storageDir)) {
                throw new IllegalArgumentException("Tên tệp ảnh không hợp lệ.");
            }
            try (InputStream input = file.getInputStream()) {
                Files.copy(input, target, StandardCopyOption.REPLACE_EXISTING);
            }
            return new UploadedImage(
                    PUBLIC_URL_PREFIX + fileName,
                    fileName,
                    format.mediaType().toString(),
                    file.getSize()
            );
        } catch (IOException ex) {
            throw new IllegalStateException("Không thể lưu tệp ảnh sản phẩm.", ex);
        }
    }

    public LoadedImage load(String fileName) {
        if (fileName == null || !SAFE_FILENAME.matcher(fileName).matches()) {
            throw new ResourceNotFoundException("Product image not found");
        }

        Path target = storageDir.resolve(fileName).normalize();
        if (!target.startsWith(storageDir) || !Files.isRegularFile(target)) {
            throw new ResourceNotFoundException("Product image not found");
        }

        try {
            Resource resource = new UrlResource(target.toUri());
            if (!resource.exists() || !resource.isReadable()) {
                throw new ResourceNotFoundException("Product image not found");
            }
            return new LoadedImage(resource, mediaTypeForFileName(fileName));
        } catch (MalformedURLException ex) {
            throw new ResourceNotFoundException("Product image not found");
        }
    }

    public static boolean isPublicProductImagePath(String value) {
        if (value == null || !value.startsWith(PUBLIC_URL_PREFIX)) {
            return false;
        }
        String fileName = value.substring(PUBLIC_URL_PREFIX.length());
        return SAFE_FILENAME.matcher(fileName).matches();
    }

    private byte[] readHeaderBytes(MultipartFile file) {
        try (InputStream input = file.getInputStream()) {
            return input.readNBytes(12);
        } catch (IOException ex) {
            throw new IllegalArgumentException("Không thể đọc tệp ảnh tải lên.");
        }
    }

    private DetectedFormat detectImageFormat(byte[] bytes) {
        if (bytes.length >= 3
                && (bytes[0] & 0xFF) == 0xFF
                && (bytes[1] & 0xFF) == 0xD8
                && (bytes[2] & 0xFF) == 0xFF) {
            return new DetectedFormat("jpg", MediaType.IMAGE_JPEG);
        }
        if (bytes.length >= 8
                && (bytes[0] & 0xFF) == 0x89
                && bytes[1] == 0x50
                && bytes[2] == 0x4E
                && bytes[3] == 0x47
                && bytes[4] == 0x0D
                && bytes[5] == 0x0A
                && bytes[6] == 0x1A
                && bytes[7] == 0x0A) {
            return new DetectedFormat("png", MediaType.IMAGE_PNG);
        }
        if (bytes.length >= 12
                && bytes[0] == 'R' && bytes[1] == 'I' && bytes[2] == 'F' && bytes[3] == 'F'
                && bytes[8] == 'W' && bytes[9] == 'E' && bytes[10] == 'B' && bytes[11] == 'P') {
            return new DetectedFormat("webp", MediaType.parseMediaType("image/webp"));
        }
        return null;
    }

    private MediaType mediaTypeForFileName(String fileName) {
        if (fileName.endsWith(".png")) {
            return MediaType.IMAGE_PNG;
        }
        if (fileName.endsWith(".webp")) {
            return MediaType.parseMediaType("image/webp");
        }
        return MediaType.IMAGE_JPEG;
    }

    private record DetectedFormat(String extension, MediaType mediaType) {}

    public record UploadedImage(String url, String fileName, String contentType, long size) {}

    public record LoadedImage(Resource resource, MediaType mediaType) {}
}
