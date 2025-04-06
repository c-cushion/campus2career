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
      const session = await fetchAuthSession();
      const identityId = session.identityId;
      const prefix = `private/${identityId}/`;
  
      const result = await list(prefix, {
        options: {
          accessLevel: 'private'
        }
      });
  
      console.log('Files listed:', result);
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
      
      await uploadData({
        key: file.name,
        data: file,
        options: {
          accessLevel: 'private',
          contentType: file.type
        }
      });
      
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
      a.download = fileName.split('/').pop();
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