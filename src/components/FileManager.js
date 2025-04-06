import React, { useState, useEffect } from 'react';
import { Flex, View, Button, Text, Heading, Card } from '@aws-amplify/ui-react';
import { uploadData, downloadData, list, remove, getUrl } from 'aws-amplify/storage';
import { fetchAuthSession, getCurrentUser } from 'aws-amplify/auth';

function FileManager() {
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [authStatus, setAuthStatus] = useState("checking");
  
  useEffect(() => {
    // Check authentication status first
    checkAuth();
  }, []);
  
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
    }
  }
  
  async function handleFileUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    try {
      setUploading(true);
      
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
      await listFiles();
    } catch (error) {
      console.error('Error uploading file:', error);
      alert('Upload failed: ' + error.message);
    } finally {
      setUploading(false);
    }
  }
  
  async function handleDownload(fileName) {
    try {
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
    } catch (error) {
      console.error('Error downloading file:', error);
      alert('Download failed: ' + error.message);
    }
  }
  
  async function handleGetSignedUrl(fileName) {
    try {
      const { url } = await getUrl({
        key: fileName,
        options: {
          accessLevel: 'private',
          expiresIn: 3600
        }
      });
      
      window.open(url, '_blank');
    } catch (error) {
      console.error('Error generating signed URL:', error);
      alert('Failed to generate URL: ' + error.message);
    }
  }
  
  async function handleDelete(fileName) {
    try {
      await remove({ 
        key: fileName,
        options: {
          accessLevel: 'private'
        }
      });
      await listFiles();
    } catch (error) {
      console.error('Error deleting file:', error);
      alert('Delete failed: ' + error.message);
    }
  }

  // Debugging function that can be called from a button in the UI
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
      
      <View marginTop="1rem" marginBottom="1rem">
        <input 
          type="file" 
          onChange={handleFileUpload}
          disabled={uploading} 
        />
        {uploading && <Text>Uploading...</Text>}
      </View>
      
      {/* Debug button - can be removed in production */}
      <Button onClick={debugAuth} marginBottom="1rem">Debug Auth</Button>
      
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