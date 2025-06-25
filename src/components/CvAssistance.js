import React, { useState, useEffect } from 'react';
import { 
  Flex,
  View,
  Text,
  Heading,
  Button,
  Card,
  Alert,
} from '@aws-amplify/ui-react';
import '@aws-amplify/ui-react/styles.css';
import { uploadData, downloadData, list, remove } from 'aws-amplify/storage';
import { fetchAuthSession, getCurrentUser } from 'aws-amplify/auth';
import awsConfig from '../aws-exports';

const CvAssistance = () => {
  // CV Analysis state
  const [selectedFile, setSelectedFile] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  
  // File Manager state
  const [files, setFiles] = useState([]);
  const [authStatus, setAuthStatus] = useState("checking");
  const [notification, setNotification] = useState({ show: false, message: '', type: 'info' });
  
  // AI Feedback state
  const [cvFeedback, setCvFeedback] = useState({
    structure: 'Your CV structure will be analysed...',
    content: 'Content quality assessment will appear here...',
    keywords: 'Industry keywords and ATS optimisation tips...',
    score: 0
  });
  
  const API_NAME = 'chatgpt_analysis';
  
  useEffect(() => {
    // Check authentication status first
    checkAuth();
  }, []);
  
  // File Manager functions
  const showNotification = (message, type = 'info') => {
    setNotification({ show: true, message, type });
    
    // Auto-dismiss after 5 seconds
    setTimeout(() => {
      setNotification({ show: false, message: '', type: 'info' });
    }, 5000);
  };
  
  async function checkAuth() {
    try {
      // Verify the user is authenticated
      const user = await getCurrentUser();
      const session = await fetchAuthSession();
      console.log("Auth session:", session);
      console.log("Current user:", user);
      
      setAuthStatus("authenticated");
      listFiles();
    } catch (error) {
      console.error("Authentication error:", error);
      setAuthStatus("unauthenticated");
    }
  }
  
  async function listFiles() {
    try {
      const result = await list({
        options: {
          accessLevel: 'private'
        }
      });

      console.log('Files listed:', result);
      setFiles(result.items || []);
    } catch (error) {
      console.error('Error listing files:', error);
      showNotification('Failed to refresh file list: ' + error.message, 'error');
    }
  }
  
  // CV Analysis handlers
  const validateFileType = (file) => {
    const acceptedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];
    
    const acceptedExtensions = ['.pdf', '.doc', '.docx'];
    const fileExtension = file.name.toLowerCase().substring(file.name.lastIndexOf('.'));
    
    if (!acceptedTypes.includes(file.type) && !acceptedExtensions.includes(fileExtension)) {
      showNotification('Invalid file type. Please upload a PDF or Word document (.pdf, .doc, .docx)', 'error');
      return false;
    }
    
    // Check file size (5MB limit)
    const maxSize = 5 * 1024 * 1024; // 5MB in bytes
    if (file.size > maxSize) {
      showNotification('File size exceeds 5MB limit. Please upload a smaller file.', 'error');
      return false;
    }
    
    return true;
  };
  
  const handleFileChange = (e) => {
    if (e.target.files[0]) {
      const file = e.target.files[0];
      if (validateFileType(file)) {
        setSelectedFile(file);
      }
    }
  };
  
  const handleDragOver = (e) => {
    e.preventDefault();
    e.currentTarget.style.backgroundColor = '#E3F2FD';
  };
  
  const handleDragLeave = (e) => {
    e.preventDefault();
    e.currentTarget.style.backgroundColor = '#F8F9FA';
  };
  
  const handleDrop = (e) => {
    e.preventDefault();
    e.currentTarget.style.backgroundColor = '#F8F9FA';
    if (e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (validateFileType(file)) {
        setSelectedFile(file);
      }
    }
  };
  
  const handleUploadAndAnalyze = async () => {
    if (!selectedFile) return;
    
    try {
      setIsAnalyzing(true);
      showNotification(`Uploading ${selectedFile.name}...`, 'info');
      
      // Get the identity ID and bucket name
      const session = await fetchAuthSession();
      const identityId = session.identityId;
      const bucketName = awsConfig.aws_user_files_s3_bucket;
      
      if (!identityId || !bucketName) {
        throw new Error('Unable to get S3 configuration');
      }
      
      // First upload the file to S3
      const uploadResult = await uploadData({
        key: selectedFile.name,
        data: selectedFile,
        options: {
          accessLevel: 'private',
          contentType: selectedFile.type
        }
      });
      
      // Construct the S3 URI
      const s3Key = `private/${identityId}/${selectedFile.name}`;
      const s3Uri = `s3://${bucketName}/${s3Key}`;
      
      console.log('File uploaded to:', s3Uri);
      showNotification(`${selectedFile.name} uploaded. Analysing...`, 'info');
      
      // Wait a moment to ensure S3 consistency
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Now send S3 URI to Lambda for analysis
      await analyzeCVWithChatGPT(s3Uri, selectedFile.name);
      
      // Clear the selected file
      const currentFileName = selectedFile.name;
      setSelectedFile(null);
      
      // Clear the file input
      const fileInput = document.getElementById('cv-file-upload');
      if (fileInput) fileInput.value = '';
      
      // Refresh the file list
      await listFiles();
      
      showNotification(`${currentFileName} analysed successfully!`, 'success');
    } catch (error) {
      console.error('Error:', error);
      showNotification('Failed to process CV: ' + error.message, 'error');
      
      // Reset feedback on error
      setCvFeedback({
        structure: 'Unable to analyse CV structure. Please try again.',
        content: 'Unable to analyse CV content. Please try again.',
        keywords: 'Unable to analyse keywords. Please try again.',
        score: 0
      });
    } finally {
      setIsAnalyzing(false);
    }
  };
  
  const analyzeCVWithChatGPT = async (s3Uri, fileName) => {
    try {
      // Get the current auth session to extract the token
      const session = await fetchAuthSession();
      const idToken = session.tokens?.idToken;
      
      if (!idToken) {
        throw new Error('No authentication token available');
      }
      
      // Find the API endpoint for the API
      const apiConfig = awsConfig.aws_cloud_logic_custom.find(
        api => api.name === API_NAME
      );
      
      if (!apiConfig) {
        throw new Error(`API '${API_NAME}' not found in aws-exports.js configuration`);
      }
      
      const apiEndpoint = `${apiConfig.endpoint}/${API_NAME}`;
      
      // Parse the S3 URI to extract bucket and key
      // Format: s3://bucket-name/path/to/file
      const s3Match = s3Uri.match(/^s3:\/\/([^\/]+)\/(.+)$/);
      if (!s3Match) {
        throw new Error('Invalid S3 URI format');
      }
      
      const bucketName = s3Match[1];
      const s3Key = s3Match[2];
      
      console.log('Sending S3 URI info to Lambda:', {
        s3Uri: s3Uri,
        bucketName: bucketName,
        s3Key: s3Key,
        fileName: fileName
      });
      
      const response = await fetch(apiEndpoint, {
        method: 'POST',
        headers: {
          'Authorization': idToken.toString(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          s3Uri: s3Uri,
          bucketName: bucketName,
          s3Key: s3Key,
          fileName: fileName
        })
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `HTTP error! Status: ${response.status}`);
      }
      
      const data = await response.json();
      
      // Parse the ChatGPT response
      if (data.translated) {
        const feedback = parseCVFeedback(data.translated);
        setCvFeedback(feedback);
      }
      
    } catch (error) {
      console.error('CV Analysis error:', error);
      showNotification('Failed to analyse CV: ' + error.message, 'error');
      
      // Set default feedback on error
      setCvFeedback({
        structure: 'Unable to analyse CV structure at this time.',
        content: 'Unable to analyse CV content at this time.',
        keywords: 'Unable to analyse keywords at this time.',
        score: 0
      });
    }
  };
  
  const parseCVFeedback = (response) => {
    // Parse the response to extract different sections
    const feedback = {
      structure: 'No structure feedback available',
      content: 'No content feedback available',
      keywords: 'No keyword feedback available',
      score: 0
    };
    
    try {
      // Extract STRUCTURE section
      const structureMatch = response.match(/STRUCTURE:\s*(.+?)(?=\n\n|CONTENT:|$)/s);
      if (structureMatch) {
        feedback.structure = structureMatch[1].trim();
      }
      
      // Extract CONTENT section
      const contentMatch = response.match(/CONTENT:\s*(.+?)(?=\n\n|KEYWORDS:|$)/s);
      if (contentMatch) {
        feedback.content = contentMatch[1].trim();
      }
      
      // Extract KEYWORDS section
      const keywordsMatch = response.match(/KEYWORDS:\s*(.+?)(?=\n\n|SCORE:|$)/s);
      if (keywordsMatch) {
        feedback.keywords = keywordsMatch[1].trim();
      }
      
      // Extract SCORE
      const scoreMatch = response.match(/SCORE:\s*(\d+)/);
      if (scoreMatch) {
        feedback.score = parseInt(scoreMatch[1], 10);
      }
    } catch (error) {
      console.error('Error parsing CV feedback:', error);
    }
    
    return feedback;
  };
  
  const handleDownloadFile = async (fileName) => {
    try {
      console.log('Attempting to download file:', fileName);
      showNotification(`Downloading ${fileName}...`);
      
      // In Amplify v6, downloadData returns an object with a result property
      const downloadResult = await downloadData({
        key: fileName,
        options: {
          accessLevel: 'private'
        }
      }).result;
      
      console.log('Download completed, result:', downloadResult);
      
      // Create blob from the downloaded data
      const blob = new Blob([downloadResult.body], { type: downloadResult.contentType });
      
      // Create download link
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      
      // Cleanup
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      showNotification(`${fileName} downloaded successfully!`, 'success');
    } catch (error) {
      console.error('Error downloading file:', error);
      showNotification('Download failed: ' + error.message, 'error');
    }
  };
  
  const handleDelete = async (fileName) => {
    try {
      const actualFileName = fileName.split('/').pop();
      showNotification(`Deleting ${actualFileName}...`);
      
      await remove({ 
        key: fileName,
        options: {
          accessLevel: 'private'
        }
      });
      
      showNotification(`${actualFileName} deleted successfully!`, 'success');
      await listFiles();
    } catch (error) {
      console.error('Error deleting file:', error);
      showNotification('Delete failed: ' + error.message, 'error');
    }
  };
  
  // Render notification alert
  const renderNotification = () => {
    if (!notification.show) return null;
    
    return (
      <Alert 
        variation={notification.type === 'error' ? 'error' : notification.type === 'success' ? 'success' : 'info'}
        isDismissible={true}
        onDismiss={() => setNotification({ show: false, message: '', type: 'info' })}
        marginBottom="1rem"
      >
        {notification.message}
      </Alert>
    );
  };

  if (authStatus === "checking") {
    return (
      <View padding="2rem">
        <Card borderRadius="8px" padding="2rem">
          <Heading level={2}>CV Analysis</Heading>
          <Text color="#647686">Checking authentication...</Text>
        </Card>
      </View>
    );
  }

  if (authStatus === "unauthenticated") {
    return (
      <View padding="2rem">
        <Card borderRadius="8px" padding="2rem">
          <Heading level={2}>CV Analysis</Heading>
          <Text color="#647686">Please sign in to access your files.</Text>
        </Card>
      </View>
    );
  }
  
  return (
    <View padding="2rem">
      {/* Notification area at the top */}
      {renderNotification()}
      
      {/* CV Analysis Section */}
      <Card borderRadius="8px" padding="2rem">
        <Flex direction="column" gap="1.5rem">
          <Heading level={2}>CV Analysis</Heading>
          <Text color="#647686" fontSize="1.1rem">
            Upload your CV for AI-powered feedback and optimisation
          </Text>
          
          <Flex 
            direction={{ base: 'column', large: 'row' }}
            gap="2rem"
            marginTop="1rem"
          >
            {/* Upload Area */}
            <Flex direction="column" width={{ base: '100%', large: '50%' }} gap="1.5rem">
              <Flex
                direction="column"
                alignItems="center"
                justifyContent="center"
                border="2px dashed #E0E0E0"
                borderRadius="8px"
                padding="3rem 1rem"
                height="200px"
                gap="1rem"
                backgroundColor="#F8F9FA"
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                style={{ cursor: 'pointer', transition: 'background-color 0.2s' }}
                onClick={() => document.getElementById('cv-file-upload').click()}
              >
                {!selectedFile ? (
                  <>
                    <View
                      backgroundColor="#E3F2FD"
                      width="60px"
                      height="60px"
                      borderRadius="50%"
                      display="flex"
                      justifyContent="center"
                      alignItems="center"
                    >
                      <Text color="#3498DB" fontSize="1.5rem">+</Text>
                    </View>
                    <Text fontSize="1.1rem" fontWeight="bold">Drag & Drop CV</Text>
                    <Text color="#647686">or click to browse</Text>
                  </>
                ) : (
                  <>
                    <View
                      backgroundColor="#2ECC71"
                      width="60px"
                      height="60px"
                      borderRadius="50%"
                      display="flex"
                      justifyContent="center"
                      alignItems="center"
                    >
                      <Text color="white" fontSize="1.5rem">✓</Text>
                    </View>
                    <Text fontSize="1.1rem" fontWeight="bold" color="#2ECC71">File Selected</Text>
                    <Text color="#647686">{selectedFile.name}</Text>
                    <Text color="#647686" fontSize="0.9rem">
                      Click to change file
                    </Text>
                  </>
                )}
                <input
                  type="file"
                  id="cv-file-upload"
                  accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  style={{ display: 'none' }}
                  onChange={handleFileChange}
                />
              </Flex>
              
              <Button
                variation="primary"
                backgroundColor="#3498DB"
                size="large"
                onClick={handleUploadAndAnalyze}
                isDisabled={!selectedFile || isAnalyzing}
                isLoading={isAnalyzing}
                color="white"
              >
                Upload & Analyse
              </Button>
              
              <Text color="#647686" fontSize="0.9rem">
                Accepted formats: PDF, DOCX (Max 5MB)
              </Text>
              
              <Heading level={4} marginTop="1rem">Your Files</Heading>
              
              {/* File list with scroll */}
              <View 
              style={{ 
                height: files.length <= 3 ? 'auto' : undefined,
                maxHeight: files.length > 3 ? 'calc(100vh - 600px)' : 'auto',
                minHeight: '120px',
                overflowY: files.length > 3 ? 'auto' : 'visible',
                borderRadius: '8px',
                border: '1px solid #E0E0E0'
              }}
              >
                {files.length === 0 ? (
                  <Card borderRadius="0" padding="1rem" backgroundColor="#F8F9FA" textAlign="center" border="none">
                    <Text color="#647686">No files uploaded yet</Text>
                  </Card>
                ) : (
                  <Flex direction="column">
                    {files.map((file, index) => {
                      const uploadDate = file.lastModified ? new Date(file.lastModified) : null;
                      const formattedDate = uploadDate ? uploadDate.toLocaleDateString('en-GB', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      }) : 'Unknown';
                      
                      return (
                        <Card 
                          key={file.key} 
                          borderRadius="0" 
                          padding="0.75rem 1rem" 
                          backgroundColor={index % 2 === 0 ? "#FFFFFF" : "#F8F9FA"}
                          borderBottom="1px solid #E0E0E0"
                        >
                          <Flex justifyContent="space-between" alignItems="center" gap="0.5rem">
                            <Flex direction="column" style={{ flex: 1, overflow: 'hidden' }}>
                              <Text fontWeight="bold" fontSize="0.9rem" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {file.key.split('/').pop()}
                              </Text>
                              <Text color="#647686" fontSize="0.75rem">
                                {formattedDate}
                              </Text>
                            </Flex>
                            <Flex gap="0.25rem" style={{ flexShrink: 0 }}>
                              <Button 
                                size="small" 
                                onClick={() => handleDownloadFile(file.key)}
                                backgroundColor="#3498DB"
                                color="white"
                                padding="0.25rem 0.75rem"
                                fontSize="0.875rem"
                              >
                                Download
                              </Button>
                              <Button 
                                size="small" 
                                onClick={() => handleDelete(file.key)}
                                backgroundColor="#E74C3C"
                                color="white"
                                padding="0.25rem 0.75rem"
                                fontSize="0.875rem"
                              >
                                Delete
                              </Button>
                            </Flex>
                          </Flex>
                        </Card>
                      );
                    })}
                  </Flex>
                )}
              </View>
            </Flex>
            
            {/* Feedback Area */}
            <Flex direction="column" width={{ base: '100%', large: '50%' }} gap="1.5rem">
              <Card 
                borderRadius="8px" 
                padding="2rem"
                height="100%"
                backgroundColor="#F8F9FA"
              >
                <Flex direction="column" gap="1.5rem">
                  <Heading level={3} textAlign="center">
                    AI Feedback Preview
                    {isAnalyzing && <Text fontSize="0.8rem" color="#647686"> - Analysing...</Text>}
                  </Heading>
                  
                  <Flex direction="column" gap="0.5rem" marginTop="1rem">
                    <View 
                      backgroundColor="#E0E0E0" 
                      height="10px" 
                      borderRadius="5px"
                    >
                      <View 
                        backgroundColor="#2ECC71" 
                        height="10px" 
                        width={`${cvFeedback.score}%`}
                        borderRadius="5px"
                      />
                    </View>
                    <Text fontWeight="bold">ATS Score: {cvFeedback.score}/100</Text>
                  </Flex>
                  <Card backgroundColor="#E3F2FD" padding="1rem" borderRadius="8px">
                    <Flex direction="column" gap="0.5rem">
                      <Text fontWeight="bold">Structure:</Text>
                      <Text color="#647686" textAlign="left" style={{ whiteSpace: 'pre-line' }}>
                        {cvFeedback.structure.replace(/\. /g, '.\n\n')}
                      </Text>
                    </Flex>
                  </Card>
                  
                  <Card backgroundColor="#E3F2FD" padding="1rem" borderRadius="8px">
                    <Flex direction="column" gap="0.5rem">
                      <Text fontWeight="bold">Content:</Text>
                      <Text color="#647686" textAlign="left" style={{ whiteSpace: 'pre-line' }}>
                        {cvFeedback.structure.replace(/\. /g, '.\n\n')}
                      </Text>                    
                    </Flex>
                  </Card>
                  
                  <Card backgroundColor="#E3F2FD" padding="1rem" borderRadius="8px">
                    <Flex direction="column" gap="0.5rem">
                      <Text fontWeight="bold">Keywords:</Text>
                      <Text color="#647686" textAlign="left" style={{ whiteSpace: 'pre-line' }}>
                        {cvFeedback.structure.replace(/\. /g, '.\n\n')}
                      </Text>                    
                    </Flex>
                  </Card>
                </Flex>
              </Card>
            </Flex>
          </Flex>
        </Flex>
      </Card>
    </View>
  );
};

export default CvAssistance;