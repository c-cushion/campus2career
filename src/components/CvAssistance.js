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

const CvAssistance = () => {
  // CV Analysis state
  const [selectedFile, setSelectedFile] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  
  // File Manager state
  const [files, setFiles] = useState([]);
  const [authStatus, setAuthStatus] = useState("checking");
  const [notification, setNotification] = useState({ show: false, message: '', type: 'info' });
  
  useEffect(() => {
    // Check authentication status first
    checkAuth();
  }, []);
  
  // CV Analysis handlers
  const handleFileChange = (e) => {
    if (e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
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
      setSelectedFile(e.dataTransfer.files[0]);
    }
  };
  
  const handleUploadAndAnalyze = async () => {
    if (!selectedFile) return;
    
    try {
      setIsAnalyzing(true);
      showNotification(`Uploading and analyzing ${selectedFile.name}...`, 'info');
      
      // Upload the file
      await uploadData({
        key: selectedFile.name,
        data: selectedFile,
        options: {
          accessLevel: 'private',
          contentType: selectedFile.type
        }
      });
      
      // Simulate analysis time
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Clear the selected file
      setSelectedFile(null);
      
      // Clear the file input
      const fileInput = document.getElementById('cv-file-upload');
      if (fileInput) fileInput.value = '';
      
      // Refresh the file list
      await listFiles();
      
      showNotification(`${selectedFile.name} uploaded and analyzed successfully!`, 'success');
    } catch (error) {
      console.error('Error uploading file:', error);
      showNotification('Upload failed: ' + error.message, 'error');
    } finally {
      setIsAnalyzing(false);
    }
  };
  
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
  
  async function handleDownload(fileName) {
    try {
      showNotification(`Downloading ${fileName.split('/').pop()}...`);
      
      const result = await downloadData({
        key: fileName,
        options: {
          accessLevel: 'private'
        }
      });
      
      const blob = await result.body.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      
      const actualFileName = fileName.split('/').pop();
      a.download = actualFileName;
      
      a.click();
      URL.revokeObjectURL(url);
      
      showNotification(`${actualFileName} downloaded successfully!`, 'success');
    } catch (error) {
      console.error('Error downloading file:', error);
      showNotification('Download failed: ' + error.message, 'error');
    }
  }
  

  
  async function handleDelete(fileName) {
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
  }
  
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
                  accept=".pdf,.docx"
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
              
              <Heading level={4} marginTop="1rem">Recently Uploaded</Heading>
              
              {/* Recent Upload Item */}
              <Card borderRadius="8px" padding="1rem" backgroundColor="#F8F9FA">
                <Flex justifyContent="space-between" alignItems="center">
                  <Text fontWeight="bold">CHANGE ME</Text>
                  <Text color="#647686">Today</Text>
                </Flex>
                <Flex marginTop="0.5rem" alignItems="center" gap="0.5rem">
                  <View 
                    backgroundColor="#F39C12" 
                    width="40%" 
                    height="8px" 
                    borderRadius="4px"
                  />
                  <Text color="#647686" fontSize="0.9rem">Processing...</Text>
                </Flex>
              </Card>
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
                  <Heading level={3} textAlign="center">AI Feedback Preview</Heading>
                  
                  <Card backgroundColor="#E3F2FD" padding="1rem" borderRadius="8px">
                    <Flex direction="column" gap="0.5rem">
                      <Text fontWeight="bold">Structure:</Text>
                      <Text color="#647686">CHANGE ME</Text>
                    </Flex>
                  </Card>
                  
                  <Card backgroundColor="#E3F2FD" padding="1rem" borderRadius="8px">
                    <Flex direction="column" gap="0.5rem">
                      <Text fontWeight="bold">Content:</Text>
                      <Text color="#647686">CHANGE ME</Text>
                    </Flex>
                  </Card>
                  
                  <Card backgroundColor="#E3F2FD" padding="1rem" borderRadius="8px">
                    <Flex direction="column" gap="0.5rem">
                      <Text fontWeight="bold">Keywords:</Text>
                      <Text color="#647686">CHANGE ME</Text>
                    </Flex>
                  </Card>
                  
                  <Flex direction="column" gap="0.5rem" marginTop="1rem">
                    <View 
                      backgroundColor="#E0E0E0" 
                      height="10px" 
                      borderRadius="5px"
                    >
                      <View 
                        backgroundColor="#2ECC71" 
                        height="10px" 
                        width="65%" 
                        borderRadius="5px"
                      />
                    </View>
                    <Text fontWeight="bold">CV Score: CHANGE ME</Text>
                  </Flex>
                </Flex>
              </Card>
            </Flex>
          </Flex>
        </Flex>
      </Card>
      
      {/* File Manager Section */}
      <Card borderRadius="8px" padding="2rem" marginTop="2rem">
        <Flex direction="column" gap="1.5rem">
          <Heading level={2}>File Manager</Heading>
          <Text color="#647686" fontSize="1.1rem">
            Your uploaded CVs
          </Text>
          
          <Flex direction="column" gap="0.5rem" marginTop="1rem">
            {files.length === 0 ? (
              <Card borderRadius="8px" padding="2rem" backgroundColor="#F8F9FA" textAlign="center">
                <View
                  backgroundColor="#E3F2FD"
                  width="60px"
                  height="60px"
                  borderRadius="50%"
                  display="flex"
                  justifyContent="center"
                  alignItems="center"
                  margin="0 auto 1rem"
                >
                  <Text color="#3498DB" fontSize="1.5rem">📄</Text>
                </View>
                <Text color="#647686" fontSize="1.1rem">No files uploaded yet</Text>
                <Text color="#647686" fontSize="0.9rem" marginTop="0.5rem">
                  Upload your first CV above to get started
                </Text>
              </Card>
            ) : (
              files.map(file => (
                <Card key={file.key} borderRadius="8px" padding="1rem" backgroundColor="#F8F9FA">
                  <Flex justifyContent="space-between" alignItems="center" flexWrap="wrap" gap="1rem">
                    <Flex alignItems="center" gap="0.5rem">
                      <View
                        backgroundColor="#E3F2FD"
                        width="40px"
                        height="40px"
                        borderRadius="50%"
                        display="flex"
                        justifyContent="center"
                        alignItems="center"
                      >
                        <Text color="#3498DB">📄</Text>
                      </View>
                      <Text fontWeight="bold" fontSize="1rem">{file.key.split('/').pop()}</Text>
                    </Flex>
                    <Flex gap="0.5rem" flexWrap="wrap">
                      <Button 
                        size="small" 
                        onClick={() => handleDownload(file.key)}
                        backgroundColor="#3498DB"
                        color="white"
                      >
                        Download
                      </Button>
                      <Button 
                        size="small" 
                        onClick={() => handleDelete(file.key)}
                        backgroundColor="#E74C3C"
                        color="white"
                      >
                        Delete
                      </Button>
                    </Flex>
                  </Flex>
                </Card>
              ))
            )}
          </Flex>
        </Flex>
      </Card>
    </View>
  );
};

export default CvAssistance;