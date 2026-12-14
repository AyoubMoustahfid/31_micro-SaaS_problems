package com.example.microSaas.upload.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;

import com.example.microSaas.platform.entity.UploadedFile;
import com.example.microSaas.platform.exception.ApiException;
import com.example.microSaas.platform.repository.UploadBatchRepository;
import com.example.microSaas.platform.repository.UploadedFileRepository;
import com.example.microSaas.upload.enums.UploadEnums.ProcessingStatus;

class UploadQueueServiceTest {

    @Test
    void doesNotEnqueueWhenChallengeAlreadyHasActiveOrSavedData() {
        UploadBatchRepository batchRepository =
            mock(UploadBatchRepository.class);
        UploadedFileRepository fileRepository =
            mock(UploadedFileRepository.class);
        UploadJobDispatcher dispatcher = mock(UploadJobDispatcher.class);
        JdbcTemplate jdbcTemplate = mock(JdbcTemplate.class);
        when(fileRepository.existsByChallengeIdAndProcessingStatusIn(
            "MS_02",
            List.of(
                ProcessingStatus.PENDING,
                ProcessingStatus.PROCESSING,
                ProcessingStatus.COMPLETED
            )
        )).thenReturn(true);
        UploadQueueService service = new UploadQueueService(
            batchRepository,
            fileRepository,
            dispatcher,
            jdbcTemplate
        );

        ApiException exception = assertThrows(
            ApiException.class,
            () -> service.enqueue(
                UUID.randomUUID(),
                "MS_02",
                List.of(mock(UploadedFile.class))
            )
        );

        assertEquals(HttpStatus.CONFLICT, exception.getStatus());
        assertTrue(exception.getMessage().contains(
            "Remove the challenge's existing uploads"
        ));
        verify(fileRepository).existsByChallengeIdAndProcessingStatusIn(
            "MS_02",
            List.of(
                ProcessingStatus.PENDING,
                ProcessingStatus.PROCESSING,
                ProcessingStatus.COMPLETED
            )
        );
        verifyNoInteractions(batchRepository, dispatcher);
    }
}
