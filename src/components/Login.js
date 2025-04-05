import React from 'react';
import { Authenticator } from '@aws-amplify/ui-react';
import '@aws-amplify/ui-react/styles.css';

const Login = ({ setUser, setShowAuth }) => {
  return (
    <div className="auth-container">
      <div className="auth-content">
        <Authenticator
          formFields={{
            signUp: {
              given_name: {
                label: 'First Name',
                placeholder: 'Enter your first name',
                isRequired: true,
              },
              family_name: {
                label: 'Last Name',
                placeholder: 'Enter your last name',
                isRequired: true,
              },
              'custom:location': {
                label: 'Location',
                placeholder: 'Enter your location',
                isRequired: true,
              },
              // Completely remove phone_number from form fields
              phone_number: {
                isRequired: false,
                display: 'none'  // Try to hide it
              },
            },
            confirmSignUp: {
              confirmation_code: {
                label: 'Email Verification Code',
                placeholder: 'Enter the code sent to your email'
              }
            }
          }}
        >
          {({ user }) => {
            setUser(user);
            setShowAuth(false);
            return null;
          }}
        </Authenticator>
      </div>
    </div>
  );
};

export default Login;