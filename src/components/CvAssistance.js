import React, { useState } from 'react';
import { 
  Flex,
  View,
  Text,
  Heading,
  Button,
  Card,
} from '@aws-amplify/ui-react';
import '@aws-amplify/ui-react/styles.css';

const CvAssistance = () => {
  const [file, setFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  
  const handleFileChange = (e) => {
    if (e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };
  
  const handleDragOver = (e) => {
    e.preventDefault();
  };
  
  const handleDrop = (e) => {
    e.preventDefault();
    if (e.dataTransfer.files[0]) {
      setFile(e.dataTransfer.files[0]);
    }
  };
  
  const handleUpload = () => {
    if (!file) return;
    
    setIsUploading(true);
    
    // Simulate processing
    setTimeout(() => {
      setIsUploading(false);
    }, 2000);
  };
  
  return (
    <View padding="2rem">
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
                onDrop={handleDrop}
                style={{ cursor: 'pointer' }}
                onClick={() => document.getElementById('file-upload').click()}
              >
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
                <input
                  type="file"
                  id="file-upload"
                  accept=".pdf,.docx"
                  style={{ display: 'none' }}
                  onChange={handleFileChange}
                />
              </Flex>
              
              <Button
                variation="primary"
                backgroundColor="#3498DB"
                size="large"
                onClick={handleUpload}
                isDisabled={!file || isUploading}
                isLoading={isUploading}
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
                      <Text>CHANGE ME</Text>
                    </Flex>
                  </Card>
                  
                  <Card backgroundColor="#E3F2FD" padding="1rem" borderRadius="8px">
                    <Flex direction="column" gap="0.5rem">
                      <Text fontWeight="bold">Content:</Text>
                      <Text>CHANGE ME</Text>
                    </Flex>
                  </Card>
                  
                  <Card backgroundColor="#E3F2FD" padding="1rem" borderRadius="8px">
                    <Flex direction="column" gap="0.5rem">
                      <Text fontWeight="bold">Keywords:</Text>
                      <Text>CHANGE ME</Text>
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
    </View>
  );
};

export default CvAssistance;