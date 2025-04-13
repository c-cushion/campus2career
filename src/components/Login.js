import React, { useEffect } from 'react';
import { Authenticator, useAuthenticator } from '@aws-amplify/ui-react';
import '@aws-amplify/ui-react/styles.css';

const Login = ({ setUser, setShowAuth, initialAuthMode = 'signin' }) => {
  // Add CSS to hide the specific tabs element
  useEffect(() => {
    // Create a style element
    const style = document.createElement('style');
    
    // CSS to specifically hide the tabs list
    style.textContent = `
      /* Hide the tabs list */
      .amplify-tabs__list {
        display: none !important;
      }
    `;
    
    // Append the style to the document head
    document.head.appendChild(style);
    
    // Clean up function
    return () => {
      document.head.removeChild(style);
    };
  }, []);

  // Custom components to display the title
  const components = {
    Header() {
      return (
        <div style={{ 
          padding: '1rem 2rem', 
          textAlign: 'center',
          borderBottom: '1px solid #eaeaea'
        }}>
          {initialAuthMode === 'signin' ? (
            <h1>Sign In</h1>
          ) : (
            <h1>Create Account</h1>
          )}
        </div>
      );
    },
  };

  // Function to handle cancel button styling
  const buttonStyle = {
    display: 'block',
    width: '100%',
    maxWidth: '584px', // Match Amplify's input width
    margin: '0 auto',
    marginTop: '16px',
    padding: '0.75rem 1rem',
    backgroundColor: '#037f9c', // Amplify primary color
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    fontWeight: '500',
    fontSize: '16px',
    cursor: 'pointer',
    textAlign: 'center'
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      {/* Header - using Flex for better alignment, clickable to cancel */}
      <div 
        style={{ 
          backgroundColor: '#2C3E50', 
          padding: '1rem 2rem',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          cursor: 'pointer' // Add cursor pointer to indicate it's clickable
        }}
        onClick={() => setShowAuth(false)} // Add onClick handler to close auth screen
      >
        <span style={{ 
          fontSize: '2.5rem',
          fontWeight: 'bold',
          color: 'white'
        }}>
          Campus2Career
        </span>
      </div>

      {/* Auth Container */}
      <div style={{ 
        flex: 1, 
        display: 'flex', 
        flexDirection: 'column', 
        justifyContent: 'center', 
        alignItems: 'center',
        padding: '2rem 1rem'
      }}>
        <div className="auth-content">
          <Authenticator
            initialState={initialAuthMode === 'signup' ? 'signUp' : 'signIn'}
            components={components}
            hideSignUp={initialAuthMode === 'signin'}
            socialProviders={[]}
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
          
          {/* Cancel button - styled to match Amplify UI buttons */}
          <button 
            onClick={() => setShowAuth(false)}
            style={buttonStyle}
          >
            Cancel
          </button>
        </div>
      </div>

      {/* Footer - using Flex for better alignment */}
      <div style={{
        backgroundColor: '#5D6D7E',
        padding: '1.5rem',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        color: 'white',
        fontSize: '0.9rem'
      }}>
        © 2025 Campus2Career • Powered by OpenAI GPT-4o
      </div>
    </div>
  );
};

export default Login;