import React, { useState, useEffect } from 'react';
import { 
  Flex, 
  View, 
  Text, 
  Heading, 
  TextField, 
  Button,
  Alert,
  Card,
  Divider,
  Badge,
  Grid,
  Loader
} from '@aws-amplify/ui-react';
import '@aws-amplify/ui-react/styles.css';
import { fetchUserAttributes, deleteUser, updateUserAttributes } from 'aws-amplify/auth';
import { useNavigate } from 'react-router-dom';

const UserProfile = ({ setUser }) => {
  const [userAttributes, setUserAttributes] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
  const [deleteError, setDeleteError] = useState(null);
  const navigate = useNavigate();
  const [editedAttributes, setEditedAttributes] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [updateError, setUpdateError] = useState(null);
  const [updateSuccess, setUpdateSuccess] = useState(false);

  useEffect(() => {
    const fetchAttributes = async () => {
      try {
        const attributes = await fetchUserAttributes();
        setUserAttributes(attributes);
        setEditedAttributes(attributes);
      } catch (error) {
        console.error('Error fetching user attributes:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchAttributes();
  }, []);

  const handleDeleteAccount = async () => {
    try {
      await deleteUser();
      setUser(null);
      navigate('/', { replace: true });
    } catch (error) {
      console.error('Error deleting account:', error);
      setDeleteError('Failed to delete account. Please try again.');
      setShowDeleteConfirmation(false);
    }
  };

  const handleInputChange = (field, value) => {
    setEditedAttributes(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSave = async () => {
    try {
      setUpdateError(null);
      setUpdateSuccess(false);

      const updatableFields = {
        given_name: editedAttributes.given_name,
        family_name: editedAttributes.family_name,
        'custom:location': editedAttributes['custom:location']
      };

      await updateUserAttributes({
        userAttributes: updatableFields
      });

      setUserAttributes(editedAttributes);
      setIsEditing(false);
      setUpdateSuccess(true);

      setTimeout(() => {
        setUpdateSuccess(false);
      }, 3000);

    } catch (error) {
      console.error('Error updating user attributes:', error);
      setUpdateError('Failed to update profile. Please try again.');
    }
  };

  const handleCancel = () => {
    setEditedAttributes(userAttributes);
    setIsEditing(false);
    setUpdateError(null);
  };

  if (loading) {
    return (
      <View padding="2rem">
        <View maxWidth="400px" margin="0 auto">
          <Card 
            borderRadius="12px" 
            padding="3rem"
            style={{ 
              boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
              textAlign: 'center'
            }}
          >
            <Flex direction="column" alignItems="center" gap="1rem">
              <Loader size="large" />
              <Text fontSize="1.1rem" color="#647686">Loading your profile...</Text>
            </Flex>
          </Card>
        </View>
      </View>
    );
  }

  if (!userAttributes) {
    return (
      <View padding="2rem">
        <View maxWidth="400px" margin="0 auto">
          <Card 
            borderRadius="12px" 
            padding="3rem"
            style={{ 
              boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
              textAlign: 'center'
            }}
          >
            <Text fontSize="1.1rem" color="#647686">No user data found</Text>
          </Card>
        </View>
      </View>
    );
  }

  return (
    <View padding="2rem">
      <Flex direction="column" gap="2rem" maxWidth="1400px" margin="0 auto">
        
        {/* Use Grid for responsive layout */}
        <Grid
          templateColumns={{ base: "1fr", large: "1.5fr 1fr" }}
          gap="2rem"
        >
          {/* Left Column - Profile Header and Details */}
          <Flex direction="column" gap="2rem">
            {/* Profile Header Card with gradient */}
            <Card 
              borderRadius="12px" 
              padding="2.5rem"
              style={{
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                color: 'white',
                boxShadow: '0 10px 20px rgba(0,0,0,0.1)',
                position: 'relative',
                overflow: 'hidden'
              }}
            >
              <View
                style={{
                  position: 'absolute',
                  top: '-50px',
                  right: '-50px',
                  width: '200px',
                  height: '200px',
                  borderRadius: '50%',
                  background: 'rgba(255,255,255,0.1)'
                }}
              />
              <Flex direction="column" gap="1.5rem" position="relative">
                <Flex justifyContent="space-between" alignItems="center">
                  <Flex alignItems="center" gap="1.5rem">
                    <View
                      width="90px"
                      height="90px"
                      borderRadius="50%"
                      backgroundColor="rgba(255,255,255,0.2)"
                      display="flex"
                      alignItems="center"
                      justifyContent="center"
                      style={{
                        border: '3px solid rgba(255,255,255,0.3)',
                        backdropFilter: 'blur(10px)'
                      }}
                    >
                      <Text fontSize="2.5rem" color="white" fontWeight="bold">
                        {userAttributes.given_name?.charAt(0) || 'U'}
                      </Text>
                    </View>
                    <Flex direction="column">
                      <Heading level={2} style={{ color: 'white' }}>
                        {userAttributes.given_name} {userAttributes.family_name}
                      </Heading>
                      <Text fontSize="1rem" style={{ color: 'rgba(255,255,255,0.8)' }}>
                        Welcome to your profile
                      </Text>
                    </Flex>
                  </Flex>
                  <Badge 
                    variation="success" 
                    size="large"
                    style={{
                      backgroundColor: 'rgba(255,255,255,0.2)',
                      color: 'white',
                      border: '1px solid rgba(255,255,255,0.3)',
                      backdropFilter: 'blur(10px)'
                    }}
                  >
                    ✓ Active
                  </Badge>
                </Flex>
              </Flex>
            </Card>

            {/* Profile Details Card with enhanced styling */}
            <Card 
              borderRadius="12px" 
              padding="2rem"
              style={{ 
                boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
                transition: 'box-shadow 0.3s'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.1)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.05)';
              }}
            >
              <Flex direction="column" gap="1.5rem">
                <Flex justifyContent="space-between" alignItems="center">
                  <Flex alignItems="center" gap="0.75rem">
                    <Text fontSize="1.5rem">📋</Text>
                    <Heading level={4}>Profile Information</Heading>
                  </Flex>
                  {!isEditing && (
                    <Button
                      variation="link"
                      onClick={() => setIsEditing(true)}
                      style={{ 
                        color: '#3498DB',
                        fontWeight: '600',
                        padding: '0.5rem 1rem',
                        borderRadius: '6px',
                        backgroundColor: '#E3F2FD',
                        transition: 'all 0.2s'
                      }}
                      onMouseEnter={(e) => {
                        e.target.style.backgroundColor = '#BBDEFB';
                      }}
                      onMouseLeave={(e) => {
                        e.target.style.backgroundColor = '#E3F2FD';
                      }}
                    >
                      ✏️ Edit Profile
                    </Button>
                  )}
                </Flex>

                <Divider style={{ opacity: 0.3 }} />

                {/* Form Fields with enhanced styling */}
                <Flex direction="column" gap="1.5rem">
                  {/* Email Field */}
                  <Flex direction="column" gap="0.5rem">
                    <Flex alignItems="center" gap="0.5rem">
                      <Text fontSize="1rem">📧</Text>
                      <Text fontWeight="bold" fontSize="0.9rem" color="#333">Email Address</Text>
                    </Flex>
                    <TextField
                      value={userAttributes.email || ''}
                      isReadOnly
                      placeholder="Enter your Email"
                      backgroundColor="#F8F9FA"
                      style={{ 
                        cursor: 'not-allowed',
                        opacity: 0.7,
                        borderRadius: '8px',
                        padding: '0.75rem'
                      }}
                    />
                    <Text fontSize="0.8rem" color="#647686" style={{ marginLeft: '1.5rem' }}>
                      Email cannot be changed
                    </Text>
                  </Flex>

                  {/* First Name Field */}
                  <Flex direction="column" gap="0.5rem">
                    <Flex alignItems="center" gap="0.5rem">
                      <Text fontSize="1rem">👤</Text>
                      <Text fontWeight="bold" fontSize="0.9rem" color="#333">First Name</Text>
                    </Flex>
                    <TextField
                      value={editedAttributes.given_name || ''}
                      onChange={(e) => handleInputChange('given_name', e.target.value)}
                      placeholder="Enter your first name"
                      isReadOnly={!isEditing}
                      backgroundColor={isEditing ? "white" : "#F8F9FA"}
                      style={{ 
                        cursor: isEditing ? 'text' : 'not-allowed',
                        border: isEditing ? '2px solid #3498DB' : '1px solid #E0E0E0',
                        borderRadius: '8px',
                        padding: '0.75rem',
                        transition: 'all 0.2s'
                      }}
                    />
                  </Flex>

                  {/* Last Name Field */}
                  <Flex direction="column" gap="0.5rem">
                    <Flex alignItems="center" gap="0.5rem">
                      <Text fontSize="1rem">👥</Text>
                      <Text fontWeight="bold" fontSize="0.9rem" color="#333">Last Name</Text>
                    </Flex>
                    <TextField
                      value={editedAttributes.family_name || ''}
                      onChange={(e) => handleInputChange('family_name', e.target.value)}
                      placeholder="Enter your last name"
                      isReadOnly={!isEditing}
                      backgroundColor={isEditing ? "white" : "#F8F9FA"}
                      style={{ 
                        cursor: isEditing ? 'text' : 'not-allowed',
                        border: isEditing ? '2px solid #3498DB' : '1px solid #E0E0E0',
                        borderRadius: '8px',
                        padding: '0.75rem',
                        transition: 'all 0.2s'
                      }}
                    />
                  </Flex>

                  {/* Location Field */}
                  <Flex direction="column" gap="0.5rem">
                    <Flex alignItems="center" gap="0.5rem">
                      <Text fontSize="1rem">📍</Text>
                      <Text fontWeight="bold" fontSize="0.9rem" color="#333">Location</Text>
                    </Flex>
                    <TextField
                      value={editedAttributes['custom:location'] || ''}
                      onChange={(e) => handleInputChange('custom:location', e.target.value)}
                      placeholder="Enter your location"
                      isReadOnly={!isEditing}
                      backgroundColor={isEditing ? "white" : "#F8F9FA"}
                      style={{ 
                        cursor: isEditing ? 'text' : 'not-allowed',
                        border: isEditing ? '2px solid #3498DB' : '1px solid #E0E0E0',
                        borderRadius: '8px',
                        padding: '0.75rem',
                        transition: 'all 0.2s'
                      }}
                    />
                  </Flex>
                </Flex>

                {/* Success/Error Alerts with animation */}
                {updateSuccess && (
                  <Alert 
                    variation="success" 
                    isDismissible
                    style={{
                      borderRadius: '8px',
                      animation: 'slideIn 0.3s ease-out'
                    }}
                  >
                    <Flex alignItems="center" gap="0.5rem">
                      <Text>✅</Text>
                      <Text>Profile updated successfully!</Text>
                    </Flex>
                  </Alert>
                )}

                {updateError && (
                  <Alert 
                    variation="error" 
                    isDismissible
                    style={{
                      borderRadius: '8px',
                      animation: 'slideIn 0.3s ease-out'
                    }}
                  >
                    {updateError}
                  </Alert>
                )}

                {/* Action Buttons with enhanced styling */}
                {isEditing ? (
                  <Flex direction="row" gap="1rem" marginTop="1rem" justifyContent="center">
                    <Button 
                      variation="primary" 
                      backgroundColor="#3498DB"
                      onClick={handleSave}
                      style={{
                        borderRadius: '8px',
                        padding: '0.75rem 2rem',
                        fontSize: '1rem',
                        fontWeight: '600',
                        transition: 'all 0.2s'
                      }}
                      onMouseEnter={(e) => {
                        e.target.style.transform = 'translateY(-2px)';
                        e.target.style.boxShadow = '0 5px 15px rgba(52, 152, 219, 0.3)';
                      }}
                      onMouseLeave={(e) => {
                        e.target.style.transform = 'translateY(0)';
                        e.target.style.boxShadow = 'none';
                      }}
                    >
                      💾 Save Changes
                    </Button>
                    <Button 
                      variation="secondary" 
                      onClick={handleCancel}
                      style={{
                        borderRadius: '8px',
                        padding: '0.75rem 2rem',
                        fontSize: '1rem',
                        fontWeight: '600',
                        transition: 'all 0.2s'
                      }}
                      onMouseEnter={(e) => {
                        e.target.style.transform = 'translateY(-2px)';
                      }}
                      onMouseLeave={(e) => {
                        e.target.style.transform = 'translateY(0)';
                      }}
                    >
                      ❌ Cancel
                    </Button>
                  </Flex>
                ) : null}
              </Flex>
            </Card>
          </Flex>

          {/* Right Column - Account Info and Deletion */}
          <Flex direction="column" gap="2rem">
            {/* Account Information Card with icons */}
            <Card 
              borderRadius="12px" 
              padding="2rem" 
              backgroundColor="#F0F7FF"
              style={{ 
                boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
                border: '1px solid #E0E0E0'
              }}
            >
              <Flex direction="column" gap="1rem">
                <Flex alignItems="center" gap="0.75rem">
                  <Text fontSize="1.5rem">ℹ️</Text>
                  <Heading level={5}>Account Information</Heading>
                </Flex>
                <Flex direction="column" gap="0.75rem">
                  <Card 
                    backgroundColor="white" 
                    padding="0.75rem 1rem" 
                    borderRadius="8px"
                    style={{ border: '1px solid #E8E8E8' }}
                  >
                    <Flex justifyContent="space-between" alignItems="center">
                      <Flex alignItems="center" gap="0.5rem">
                        <Text>✉️</Text>
                        <Text color="#647686">Email Status</Text>
                      </Flex>
                      <Badge 
                        variation={userAttributes.email_verified ? "success" : "warning"}
                        style={{ borderRadius: '20px' }}
                      >
                        {userAttributes.email_verified ? '✓ Verified' : '⚠️ Not Verified'}
                      </Badge>
                    </Flex>
                  </Card>
                  
                  <Card 
                    backgroundColor="white" 
                    padding="0.75rem 1rem" 
                    borderRadius="8px"
                    style={{ border: '1px solid #E8E8E8' }}
                  >
                    <Flex justifyContent="space-between" alignItems="center">
                      <Flex alignItems="center" gap="0.5rem">
                        <Text>🎯</Text>
                        <Text color="#647686">Account Type</Text>
                      </Flex>
                      <Text fontWeight="bold">Standard User</Text>
                    </Flex>
                  </Card>
                  
                  <Card 
                    backgroundColor="white" 
                    padding="0.75rem 1rem" 
                    borderRadius="8px"
                    style={{ border: '1px solid #E8E8E8' }}
                  >
                    <Flex justifyContent="space-between" alignItems="center">
                      <Flex alignItems="center" gap="0.5rem">
                        <Text>🔑</Text>
                        <Text color="#647686">User ID</Text>
                      </Flex>
                      <Text 
                        fontFamily="monospace" 
                        fontSize="0.9rem"
                        backgroundColor="#F8F9FA"
                        padding="0.25rem 0.5rem"
                        borderRadius="4px"
                      >
                        {userAttributes.sub?.substring(0, 8)}...
                      </Text>
                    </Flex>
                  </Card>
                </Flex>
              </Flex>
            </Card>

            {/* Account Deletion Card with enhanced danger styling */}
            <Card 
              borderRadius="12px" 
              padding="2rem" 
              backgroundColor="#FFF5F5" 
              border="1px solid #FFE0E0"
              style={{
                boxShadow: '0 4px 12px rgba(231, 76, 60, 0.1)',
                transition: 'all 0.3s'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.boxShadow = '0 8px 24px rgba(231, 76, 60, 0.15)';
                e.currentTarget.style.borderColor = '#FFCCCC';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(231, 76, 60, 0.1)';
                e.currentTarget.style.borderColor = '#FFE0E0';
              }}
            >
              <Flex direction="column" gap="1.5rem" alignItems="center">
                <View textAlign="center">
                  <Flex alignItems="center" justifyContent="center" gap="0.75rem">
                    <Text fontSize="1.5rem">⚠️</Text>
                    <Heading level={4} color="#E74C3C">Delete Account</Heading>
                  </Flex>
                  <Text color="#647686" fontSize="0.95rem" marginTop="0.5rem">
                    Permanently remove your account and all associated data
                  </Text>
                </View>
                
                <Card 
                  backgroundColor="white" 
                  padding="1.25rem" 
                  borderRadius="8px" 
                  width="100%"
                  style={{ border: '1px solid #FFE0E0' }}
                >
                  <Flex direction="column" gap="0.75rem">
                    <Text fontSize="0.9rem" color="#647686">
                      <strong>This action will:</strong>
                    </Text>
                    <ul style={{ marginLeft: '1.5rem', color: '#647686', fontSize: '0.9rem', lineHeight: '1.6' }}>
                      <li>Permanently delete your profile and CV data</li>
                      <li>Remove all your saved internships</li>
                      <li>Remove your CV analysis history</li>
                      <li>Delete all personal information from our systems</li>
                    </ul>
                    <View 
                      backgroundColor="#FFE0E0" 
                      padding="0.5rem 1rem" 
                      borderRadius="6px"
                      textAlign="center"
                      marginTop="0.5rem"
                    >
                      <Text fontSize="0.85rem" color="#E74C3C" fontWeight="bold">
                        ⚠️ This action cannot be undone
                      </Text>
                    </View>
                  </Flex>
                </Card>
                
                {!showDeleteConfirmation ? (
                  <Button 
                    variation="destructive" 
                    onClick={() => setShowDeleteConfirmation(true)}
                    size="large"
                    style={{
                      borderRadius: '8px',
                      padding: '0.75rem 2rem',
                      fontSize: '1rem',
                      fontWeight: '600',
                      transition: 'all 0.2s'
                    }}
                    onMouseEnter={(e) => {
                      e.target.style.transform = 'translateY(-2px)';
                      e.target.style.boxShadow = '0 5px 15px rgba(231, 76, 60, 0.3)';
                    }}
                    onMouseLeave={(e) => {
                      e.target.style.transform = 'translateY(0)';
                      e.target.style.boxShadow = 'none';
                    }}
                  >
                    🗑️ Delete Account
                  </Button>
                ) : (
                  <Card 
                    borderRadius="8px" 
                    padding="1.5rem" 
                    backgroundColor="white" 
                    width="100%"
                    style={{
                      border: '2px solid #E74C3C',
                      animation: 'slideIn 0.3s ease-out'
                    }}
                  >
                    <Flex direction="column" gap="1rem" alignItems="center">
                      <Alert 
                        variation="warning"
                        isDismissible={false}
                        style={{ borderRadius: '8px' }}
                      >
                        <Flex direction="column" gap="0.5rem">
                          <Text fontWeight="bold">⚠️ Final Confirmation</Text>
                          <Text fontSize="0.9rem">
                            Are you absolutely sure? This cannot be undone.
                          </Text>
                        </Flex>
                      </Alert>
                      
                      <Flex direction="column" gap="1rem" width="100%">
                        <Button 
                          variation="destructive"
                          onClick={handleDeleteAccount}
                          width="100%"
                          style={{
                            borderRadius: '8px',
                            padding: '0.75rem',
                            fontSize: '1rem',
                            fontWeight: '600'
                          }}
                        >
                          Yes, Permanently Delete My Account
                        </Button>
                        <Button 
                          variation="secondary"
                          onClick={() => setShowDeleteConfirmation(false)}
                          width="100%"
                          style={{
                            borderRadius: '8px',
                            padding: '0.75rem',
                            fontSize: '1rem',
                            fontWeight: '600'
                          }}
                        >
                          Cancel
                        </Button>
                      </Flex>

                      {deleteError && (
                        <Alert variation="error" style={{ borderRadius: '8px' }}>
                          {deleteError}
                        </Alert>
                      )}
                    </Flex>
                  </Card>
                )}
              </Flex>
            </Card>
          </Flex>
        </Grid>
      </Flex>

      <style jsx>{`
        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </View>
  );
};

export default UserProfile;