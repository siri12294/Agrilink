package com.agrilink.service;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import java.io.*;
import java.nio.file.*;
import java.util.UUID;
@Service
public class FileService {
    @Value("${app.upload.dir}") private String uploadDir;
    public String saveFile(MultipartFile file) throws IOException {
        Path dir = Paths.get(uploadDir).toAbsolutePath();
        Files.createDirectories(dir);
        String ext = "";
        String orig = file.getOriginalFilename();
        if(orig!=null&&orig.contains(".")) ext=orig.substring(orig.lastIndexOf("."));
        String filename = UUID.randomUUID().toString()+ext;
        Path dest = dir.resolve(filename);
        Files.copy(file.getInputStream(),dest,StandardCopyOption.REPLACE_EXISTING);
        return "/uploads/"+filename;
    }
}
