import apiClient from '../../utils/apiClient';

export const uploadProcurementDatasets = async (formData) => {
  const response = await apiClient.post('/uploads', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 0,
  });
  return response.data;
};

export const getProcurementUploadStatus = async (uploadId) => {
  const response = await apiClient.get(`/uploads/${uploadId}/status`, {
    timeout: 0,
  });
  return response.data;
};

export const resetProcurementUploads = async (challengeId = 'MS_01') => {
  await apiClient.delete(`/challenges/${challengeId}/uploads`);
};


// CHALLENGE__01
export const runContractSplittingAnalysis = async (config) => {
  const response = await apiClient.post('/contract-splitting/config', null, {
    params: config,
  });
  return response.data;
};


// CHALLENGE__02
export const runComplianceScan = async (config) => {
  const response = await apiClient.post('/compliance/scans', config);
  return response.data;
};
