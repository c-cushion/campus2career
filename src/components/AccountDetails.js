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
import { fetchUserAttributes, deleteUser } from 'aws-amplify/auth';
import { useNavigate } from 'react-router-dom';

const UserProfile = ({ setUser }) => {
 const [userAttributes, setUserAttributes] = useState(null);
 const [loading, setLoading] = useState(true);
 const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
 const [deleteError, setDeleteError] = useState(null);
 const navigate = useNavigate();

 useEffect(() => {
   const fetchAttributes = async () => {
     try {
       const attributes = await fetchUserAttributes();
       setUserAttributes(attributes);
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
     
     // Redirect to homepage 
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
             value={userAttributes.given_name || ''}
             isReadOnly
             placeholder="Enter your first name"
             width="100%"
           />
         </Flex>

         {/* Last Name */}
         <Flex direction="row" alignItems="center" gap="2rem">
           <Text fontWeight="bold" width="150px">Last Name</Text>
           <TextField
             value={userAttributes.family_name || ''}
             isReadOnly
             placeholder="Enter your last name"
             width="100%"
           />
         </Flex>

         {/* Location */}
         <Flex direction="row" alignItems="center" gap="2rem">
           <Text fontWeight="bold" width="150px">Location</Text>
           <TextField
             value={userAttributes['custom:location'] || ''}
             isReadOnly
             placeholder="Enter your location"
             width="100%"
           />
         </Flex>

         {/* Action Buttons */}
         <Flex direction="row" justifyContent="space-between" marginTop="1rem" gap="1rem">
           <Button variation="primary" width="50%">Edit Details</Button>
           <Button 
             variation="destructive" 
             width="50%"
             onClick={() => setShowDeleteConfirmation(true)}
           >
             Delete Account
           </Button>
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