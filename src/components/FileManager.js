import React, { useState, useEffect } from 'react';
import { Flex, View, Button, Text, Heading, Card, Alert } from '@aws-amplify/ui-react';
import { uploadData, downloadData, list, remove, getUrl } from 'aws-amplify/storage';
import { fetchAuthSession, getCurrentUser } from 'aws-amplify/auth';

function FileManager() {
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [authStatus, setAuthStatus] = useState("checking");
  const [notification, setNotification] = useState({ show: false, message: '', type: 'info' });
  
  useEffect(() => {
    // Check authentication status first
    checkAuth();
  }, []);
  
  // Function to show a notification with auto-dismiss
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
      
      // Just use the items directly - Amplify will handle the user's private folder
      setFiles(result.items || []);
    } catch (error) {
      console.error('Error listing files:', error);
      showNotification('Failed to refresh file list: ' + error.message, 'error');
    }
  }
  
  async function handleFileUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    try {
      setUploading(true);
      showNotification(`Uploading ${file.name}...`, 'info');
      
      const uploadStartTime = Date.now();
      
      // Use the file name directly - Amplify will add the private/[identityId]/ prefix
      await uploadData({
        key: file.name, // Just use the filename directly
        data: file,
        options: {
          accessLevel: 'private', // This tells Amplify to use the private/[identityId]/ path
          contentType: file.type
        }
      });
      
      console.log(`File uploaded: ${file.name}`);
      
      // Calculate how long the upload took
      const uploadDuration = Date.now() - uploadStartTime;
      
      // If upload was quick, wait until at least 3 seconds have passed before continuing
      if (uploadDuration < 3000) {
        await new Promise(resolve => setTimeout(resolve, 3000 - uploadDuration));
      }
      
      // Clear the file input
      event.target.value = null;
      
      // Refresh the file list to show the new file
      await listFiles();
      
      // Show success notification after the list is refreshed
      showNotification(`${file.name} was uploaded successfully!`, 'success');
    } catch (error) {
      console.error('Error uploading file:', error);
      showNotification('Upload failed: ' + error.message, 'error');
    } finally {
      setUploading(false);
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
      
      // Extract just the filename without the path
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
  
  async function handleGetSignedUrl(fileName) {
    try {
      showNotification(`Creating share link...`);
      
      const { url } = await getUrl({
        key: fileName,
        options: {
          accessLevel: 'private',
          expiresIn: 3600
        }
      });
      
      window.open(url, '_blank');
      showNotification(`Share link created and opened!`, 'success');
    } catch (error) {
      console.error('Error generating signed URL:', error);
      showNotification('Failed to generate URL: ' + error.message, 'error');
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

  // Refresh file list manually
  const refreshFiles = async () => {
    showNotification('Refreshing file list...');
    await listFiles();
    showNotification('File list refreshed!', 'success');
  };
  
  // Debugging function
  async function debugAuth() {
    try {
      const user = await getCurrentUser();
      const session = await fetchAuthSession();
      
      console.log("=== AUTH DEBUGGING ===");
      console.log("User:", user);
      console.log("Auth session:", session);
      console.log("Identity ID:", session.identityId);
      
      console.log("=== S3 LIST ATTEMPT ===");
      try {
        const result = await list({
          options: {
            accessLevel: 'private'
          }
        });
        console.log("List result:", result);
        
        // Check buckets
        console.log("List of buckets and paths in result:");
        result.items.forEach((item, index) => {
          console.log(`Item ${index}: ${item.key}`);
        });
      } catch (listError) {
        console.error("List error:", listError);
      }
    } catch (error) {
      console.error("Debug error:", error);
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
      <View padding="1rem">
        <Heading level={2}>Your Files</Heading>
        <Text>Checking authentication...</Text>
      </View>
    );
  }

  if (authStatus === "unauthenticated") {
    return (
      <View padding="1rem">
        <Heading level={2}>Your Files</Heading>
        <Text>Please sign in to access your files.</Text>
      </View>
    );
  }
  
  return (
    <View padding="1rem">
      <Heading level={2}>Your Files</Heading>
      
      {/* Notification area */}
      {renderNotification()}
      
      <View marginTop="1rem" marginBottom="1rem">
        <Flex alignItems="center" gap="1rem">
          <input 
            type="file" 
            onChange={handleFileUpload}
            disabled={uploading} 
          />
          {uploading && <Text>Uploading...</Text>}
        </Flex>
      </View>
      
      <Flex direction="column" gap="0.5rem">
        {files.length === 0 ? (
          <Text>No files uploaded yet</Text>
        ) : (
          files.map(file => (
            <Card key={file.key} padding="1rem" variation="outlined">
              <Flex justifyContent="space-between" alignItems="center">
                <Text fontWeight="bold">{file.key.split('/').pop()}</Text>
                <Flex gap="0.5rem">
                  <Button size="small" onClick={() => handleDownload(file.key)}>Download</Button>
                  <Button size="small" onClick={() => handleGetSignedUrl(file.key)}>Share Link</Button>
                  <Button size="small" variation="destructive" onClick={() => handleDelete(file.key)}>Delete</Button>
                </Flex>
              </Flex>
            </Card>
          ))
        )}
      </Flex>
    </View>
  );
}

export default FileManager;