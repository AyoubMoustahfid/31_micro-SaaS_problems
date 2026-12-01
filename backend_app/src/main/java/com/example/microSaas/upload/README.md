# Upload Files Service

The upload package provides CSV ingestion for the challenge platform. It stages
uploaded files, scans them with ClamAV, validates their headers and row data,
and asynchronously persists each dataset to PostgreSQL.

Base path: `/api/v1`


## Upload API

![Upload service architecture](../../../../../../../assets/Upload_Image_Architect.png)

### Upload files

```http
POST /api/v1/uploads
Content-Type: multipart/form-data
```

Form fields:

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `challengeId` | text | yes | Registered challenge ID, such as `MS_01` |
| `files` | file list | yes | One or more `.csv` files |
| `datasetNames` | text list | yes | Dataset name for each file, in the same order |

The number of `files` entries must match the number of `datasetNames` entries.

```bash
curl -X POST "http://localhost:8080/api/v1/uploads" \
  -F "challengeId=MS_01" \
  -F "datasetNames=vendor" \
  -F "files=@vendors.csv"
```

For several files:

```bash
curl -X POST "http://localhost:8080/api/v1/uploads" \
  -F "challengeId=MS_01" \
  -F "datasetNames=vendor" \
  -F "datasetNames=contract" \
  -F "files=@vendors.csv" \
  -F "files=@contracts.csv"
```

A successful request returns `202 Accepted` and a `Location` header that points
to the batch status endpoint.

```json
{
  "uploadId": "2fbfc7e4-5b9d-4f6d-b5a1-f6f7a5ab3c10",
  "challengeId": "MS_01",
  "status": "PROCESSING",
  "files": [
    {
      "fileId": "780aef0a-39d5-42fb-b55d-c04c07c5c4b6",
      "originalName": "vendors.csv",
      "datasetName": "vendor",
      "status": "PENDING"
    }
  ]
}
```

The staged file is scanned synchronously before it enters the processing queue.
An infected or unavailable antivirus scan prevents the upload from being queued.

### Check upload batch status

```http
GET /api/v1/uploads/{uploadId}/status
```

Example:

```bash
curl "http://localhost:8080/api/v1/uploads/2fbfc7e4-5b9d-4f6d-b5a1-f6f7a5ab3c10/status"
```

Upload batch statuses:

| Status | Meaning |
| --- | --- |
| `PROCESSING` | One or more files are pending or running |
| `COMPLETED` | Every file was processed successfully |
| `PARTIALLY_FAILED` | At least one file completed and at least one failed |
| `FAILED` | No file completed successfully |

File statuses are `PENDING`, `PROCESSING`, `COMPLETED`, or `FAILED`.

## Retrieval APIs

### Read rows for one uploaded file

```http
GET /api/v1/uploads/{fileId}/data?size=100
```

- `fileId` must be a valid UUID.
- `size` is a positive integer from `1` through `500`; the default is `100`.
- Rows are returned in persisted row order.

### Read rows for every file in a challenge

```http
GET /api/v1/challenges/{challengeId}/all?size=100
```

The response contains the challenge ID and one result entry per uploaded file.

### Delete every upload for a challenge

```http
DELETE /api/v1/challenges/{challengeId}/uploads
```

This removes uploaded file records, persisted dataset rows, upload batch records,
and matching clean/staging files.

```json
{
  "challengeId": "MS_01",
  "deletedFiles": 2
}
```

## Processing lifecycle

1. The request validates challenge, dataset names, file count, size, extension,
   and metadata.
2. Each file is copied to `app.storage.root/staging`.
3. ClamAV scans a separate copy under `app.storage.root/processing`.
4. The antivirus scan copy is removed.
5. A batch and uploaded-file records are committed to PostgreSQL.
6. After the transaction commits, jobs are dispatched asynchronously.
7. Dataset prerequisites are respected:
   - contracts wait for vendors;
   - purchase orders wait for vendors and contracts.
8. The staged CSV is validated again, including required headers and row values.
9. Clean CSV content is moved to `app.storage.root/clean/{challengeId}/`.
10. Dataset rows are inserted in batches of 500.
11. The batch status is updated as files complete or fail.

Processing leases use `app.upload.job-lease-seconds`. Stale `PROCESSING` jobs
can be requeued as `PENDING`.

## Validation and limits

Default limits:

- Maximum 10 files per request.
- Maximum 20 MB per file.
- Maximum 50 MB across all files in a request.
- Maximum 1,000,000 data rows per file.
- Only `.csv` filenames and CSV content are accepted.
- Dataset names may contain letters, digits, `_`, or `-` and must be unique.
- CSV headers must be non-empty and match the selected dataset exactly after
  normalization.
- CSV rows must contain the same number of fields as the header.
- Vendor, contract, purchase-order, and invoice fields receive additional
  required-value, date, numeric, uniqueness, and foreign-key validation while
  being persisted.

The multipart request also has a 20 MB per-file and 60 MB request limit in
`application.yml`.

## Configuration

The upload service reads these settings from `application.yml` or environment
variables:

| Property | Environment variable | Default |
| --- | --- | --- |
| `app.storage.root` | `FILE_STORAGE_PATH` | `./private-uploads` |
| `app.upload.max-files` | - | `10` |
| `app.upload.max-file-size` | - | `20971520` |
| `app.upload.max-total-size` | - | `52428800` |
| `app.upload.allowed-extension` | - | `csv` |
| `app.upload.queue-poll-ms` | - | `5000` |
| `app.upload.job-lease-seconds` | - | `1800` |
| `app.antivirus.executable` | `CLAMAV_EXECUTABLE` | `C:/Program Files/ClamAV/clamscan.exe` |
| `app.antivirus.database-directory` | `CLAMAV_DATABASE_DIRECTORY` | `${user.home}/.clamav/database` |
| `app.antivirus.timeout-seconds` | - | `60` |

The Spring multipart limits can also be overridden in `application.yml`:

```yaml
spring:
  servlet:
    multipart:
      enabled: true
      max-file-size: 20MB
      max-request-size: 60MB
```

For local ClamAV use, confirm that the executable and virus-database directory
exist. ClamAV exit code `0` is clean, `1` is infected, and other outcomes are
scanner errors.
