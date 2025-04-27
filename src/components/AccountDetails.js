import React, { useState, useEffect } from 'react';
import { 
 Flex, 
 View, 
 Text, 
 Heading, 
 TextField, 
 Button,
 Alert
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
      setEditedAttributes(attributes);  // Add this line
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
     // Delete the user
     await deleteUser();
     
     // Clear user state
     setUser(null);
     
     // Redirect to LandingPage 
     navigate('/', { replace: true });
   } catch (error) {
     console.error('Error deleting account:', error);
     setDeleteError('Failed to delete account. Please try again.');
     setShowDeleteConfirmation(false);
   }
 };

 if (loading) {
   return <div>Loading...</div>;
 }

 if (!userAttributes) {
   return <div>No user data found</div>;
 }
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

 return (
   <View>
     <Flex 
       direction="column" 
       justifyContent="center" 
       alignItems="center" 
       padding="1rem"
     >
       <Flex 
         direction="column" 
         width="100%" 
         maxWidth="500px" 
         gap="1rem"
       >
         <Heading level={4}>Your Profile</Heading>

         {/* Email */}
         <Flex direction="row" alignItems="center" gap="2rem">
           <Text fontWeight="bold" width="150px">Email</Text>
           <TextField
             value={userAttributes.email || ''}
             isReadOnly
             placeholder="Enter your Email"
             width="100%"
           />
         </Flex>

         {/* First Name */}
         <Flex direction="row" alignItems="center" gap="2rem">
           <Text fontWeight="bold" width="150px">First Name</Text>
           <TextField
              value={editedAttributes.given_name || ''}
              onChange={(e) => handleInputChange('given_name', e.target.value)}
              placeholder="Enter your first name"
              width="100%"
              isReadOnly={!isEditing}
            />
         </Flex>

         {/* Last Name */}
         <Flex direction="row" alignItems="center" gap="2rem">
           <Text fontWeight="bold" width="150px">Last Name</Text>
           <TextField
              value={editedAttributes.family_name || ''}
              onChange={(e) => handleInputChange('family_name', e.target.value)}
              placeholder="Enter your last name"
              width="100%"
              isReadOnly={!isEditing}
            />
         </Flex>

         {/* Location */}
         <Flex direction="row" alignItems="center" gap="2rem">
           <Text fontWeight="bold" width="150px">Location</Text>
           <TextField
             value={editedAttributes['custom:location'] || ''}
             onChange={(e) => handleInputChange('custom:location', e.target.value)}
             placeholder="Enter your location"
             width="100%"
             isReadOnly={!isEditing}
           />
         </Flex>
         
         {updateSuccess && (
          <Alert variation="success">
            Profile updated successfully!
          </Alert>
        )}

        {updateError && (
          <Alert variation="error">
            {updateError}
          </Alert>
        )}

         {/* Action Buttons */}
          <Flex direction="row" justifyContent="space-between" marginTop="1rem" gap="1rem">
            {isEditing ? (
              <>
                <Button 
                  variation="primary" 
                  width="50%"
                  onClick={handleSave}
                >
                  Save Changes
                </Button>
                <Button 
                  variation="secondary" 
                  width="50%"
                  onClick={handleCancel}
                >
                  Cancel
                </Button>
              </>
            ) : (
              <>
                <Button 
                  variation="primary" 
                  width="50%"
                  onClick={() => setIsEditing(true)}
                >
                  Edit Details
                </Button>
                <Button 
                  variation="destructive" 
                  width="50%"
                  onClick={() => setShowDeleteConfirmation(true)}
                >
                  Delete Account
                </Button>
              </>
            )}
          </Flex>

         {/* Delete Confirmation */}
         {showDeleteConfirmation && (
           <Flex direction="column" gap="1rem" marginTop="1rem">
             <Alert 
               variation="warning"
               isDismissible={false}
             >
               Are you sure you want to delete your account? 
               This action cannot be undone.
             </Alert>
             
             <Flex direction="row" justifyContent="space-between">
               <Button 
                 variation="secondary"
                 onClick={() => setShowDeleteConfirmation(false)}
               >
                 Cancel
               </Button>
               <Button 
                 variation="destructive"
                 onClick={handleDeleteAccount}
               >
                 Confirm Delete
               </Button>
             </Flex>

             {deleteError && (
               <Alert variation="error">
                 {deleteError}
               </Alert>
             )}
           </Flex>
         )}
       </Flex>
     </Flex>
   </View>
 );
};

export default UserProfile;