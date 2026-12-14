package com.example.microSaas.upload.scanner;

import java.nio.file.Path;
import java.util.List;

public interface AntivirusScanner {

    ScanResult scan(Path file);

    default ScanResult scan(List<Path> files) {
        if (files == null || files.isEmpty()) {
            return ScanResult.ERROR;
        }
        for (Path file : files) {
            ScanResult result = scan(file);
            if (result != ScanResult.CLEAN) {
                return result;
            }
        }
        return ScanResult.CLEAN;
    }

    enum ScanResult {
        CLEAN,
        INFECTED,
        ERROR
    }
}