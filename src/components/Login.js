import React, { useEffect, useState } from 'react';
import { Authenticator, useAuthenticator, View } from '@aws-amplify/ui-react';
import '@aws-amplify/ui-react/styles.css';

const Login = ({ setUser, setShowAuth, initialAuthMode = 'signin' }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');

  // Add CSS to hide the specific tabs element and enhance styling
  useEffect(() => {
    // Create a style element
    const style = document.createElement('style');
    
    // Enhanced CSS for Amplify components
    style.textContent = `
      /* Hide the tabs list */
      .amplify-tabs__list {
        display: none !important;
      }
      
      /* COMPLETE RESET - Remove ALL Amplify styling */
      .amplify-authenticator,
      .amplify-authenticator *,
      .amplify-authenticator *::before,
      .amplify-authenticator *::after {
        --amplify-colors-background-primary: transparent !important;
        --amplify-colors-background-secondary: transparent !important;
        --amplify-colors-background-tertiary: transparent !important;
        --amplify-colors-border-primary: transparent !important;
        --amplify-colors-border-secondary: transparent !important;
        --amplify-colors-border-tertiary: transparent !important;
        background: transparent !important;
        border: none !important;
        box-shadow: none !important;
      }
      
      /* Remove padding from all containers */
      .amplify-authenticator [class*="amplify-"],
      .amplify-authenticator form,
      .amplify-authenticator form > div,
      .amplify-authenticator .amplify-flex,
      .amplify-authenticator .amplify-field,
      .amplify-authenticator .amplify-field-group {
        padding-left: 0 !important;
        padding-right: 0 !important;
        margin-left: 0 !important;
        margin-right: 0 !important;
      }
      
      /* Only apply custom styling where needed */
      .amplify-authenticator {
        --amplify-colors-brand-primary: #667eea;
        --amplify-colors-brand-primary-hover: #764ba2;
        --amplify-radii-small: 8px;
        --amplify-radii-medium: 12px;
      }
      
      /* Target ALL possible container elements */
      .amplify-authenticator > div,
      .amplify-authenticator > div > div,
      .amplify-authenticator > div > div > div,
      .amplify-tabs,
      .amplify-tabs__panel,
      .amplify-card,
      .amplify-flex,
      [data-amplify-authenticator],
      [data-amplify-container],
      [data-amplify-router],
      [data-amplify-slot],
      .amplify-authenticator form,
      .amplify-authenticator form > div,
      .amplify-authenticator form > .amplify-flex,
      .amplify-authenticator [class*="amplify-"] {
        border: none !important;
        box-shadow: none !important;
        background: transparent !important;
        padding: 0 !important;
        margin: 0 !important;
      }
      
      /* Re-add padding only to the form container */
      .amplify-authenticator form > .amplify-flex {
        padding-top: 1rem !important;
        padding-bottom: 1rem !important;
        padding-left: 0 !important;
        padding-right: 0 !important;
        margin: 0 !important;
        width: 100% !important;
      }
      
      /* Force all form field containers to have consistent spacing */
      .amplify-authenticator [data-amplify-authenticator-signin] .amplify-field,
      .amplify-authenticator [data-amplify-authenticator-signup] .amplify-field {
        margin: 0 !important;
        padding: 0 !important;
        width: 100% !important;
      }
      
      /* Enhanced input fields - fixed spacing for ALL input types */
      .amplify-input,
      input[type="email"],
      input[type="text"]:not(.amplify-field-group input),
      input[name="given_name"],
      input[name="family_name"],
      input[name="custom:location"],
      input[name="username"],
      input[name="confirmation_code"] {
        border-radius: 12px !important;
        border: 3px solid #e0e0e0 !important;
        padding: 0.75rem 1rem !important;
        font-size: 1rem !important;
        transition: all 0.2s !important;
        height: 52px !important;
        box-sizing: border-box !important;
        background-color: white !important;
        width: 100% !important;
        margin: 0 !important;
      }
      
      .amplify-input:focus,
      input[type="email"]:focus,
      input[type="text"]:focus:not(.amplify-field-group input),
      input[name="given_name"]:focus,
      input[name="family_name"]:focus,
      input[name="custom:location"]:focus,
      input[name="username"]:focus,
      input[name="confirmation_code"]:focus {
        border-color: #667eea !important;
        box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1) !important;
        outline: none !important;
        transform: none !important;
      }
      
      /* Fix for password field group - ensure proper alignment */
      .amplify-field-group {
        display: flex !important;
        gap: 0 !important;
        background: transparent !important;
        border: none !important;
        position: relative !important;
        width: 100% !important;
        margin: 0 !important;
      }
      
      .amplify-field-group__field-wrapper {
        flex: 1 !important;
        background: transparent !important;
        border: none !important;
        margin: 0 !important;
      }
      
      /* Password input - with curved internal border */
      .amplify-field-group input[type="password"],
      .amplify-field-group input[type="text"] {
        border-radius: 12px 0 0 12px !important;
        border: 3px solid #e0e0e0 !important;
        border-right: 3px solid #e0e0e0 !important;
        border-top-right-radius: 4px !important;
        border-bottom-right-radius: 4px !important;
        padding: 0.75rem 1rem !important;
        height: 52px !important;
        box-sizing: border-box !important;
        font-size: 1rem !important;
        transition: all 0.2s !important;
        background-color: white !important;
        margin: 0 !important;
        width: 100% !important;
      }
      
      /* Password input focus - with purple border */
      .amplify-field-group input[type="password"]:focus,
      .amplify-field-group input[type="text"]:focus {
        border-color: #667eea !important;
        border-right-color: #667eea !important;
        box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1) !important;
        outline: none !important;
      }
      
      /* Show/hide button - with curved internal border */
      .amplify-field__show-password {
        position: relative !important;
        border: 3px solid #e0e0e0 !important;
        border-left: 3px solid #e0e0e0 !important;
        border-top-left-radius: 4px !important;
        border-bottom-left-radius: 4px !important;
        border-top-right-radius: 12px !important;
        border-bottom-right-radius: 12px !important;
        padding: 0.75rem 1rem !important;
        background-color: white !important;
        height: 52px !important;
        box-sizing: border-box !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        margin-left: -3px !important;
        margin-right: 0 !important;
      }
      
      /* Show/hide button focus when password field is focused - with purple border */
      .amplify-field-group input[type="password"]:focus + .amplify-field__show-password,
      .amplify-field-group input[type="text"]:focus + .amplify-field__show-password {
        border-color: #667eea !important;
        border-left-color: #667eea !important;
      }
      
      /* Ensure proper spacing for all fields */
      .amplify-field {
        position: relative !important;
        background: transparent !important;
        border: none !important;
        margin: 0 !important;
        padding: 0 !important;
        width: 100% !important;
      }
      
      /* Enhanced buttons */
      .amplify-button--primary {
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%) !important;
        border: none !important;
        border-radius: 25px !important;
        padding: 0.75rem 2rem !important;
        font-size: 1rem !important;
        font-weight: 600 !important;
        transition: all 0.3s !important;
        box-shadow: 0 4px 15px rgba(102, 126, 234, 0.3) !important;
      }
      
      .amplify-button--primary:hover {
        transform: translateY(-2px) !important;
        box-shadow: 0 6px 20px rgba(102, 126, 234, 0.4) !important;
      }
      
      /* Enhanced labels */
      .amplify-label {
        font-weight: 600 !important;
        color: #333 !important;
        margin-bottom: 0.5rem !important;
        background: transparent !important;
      }
      
      /* Enhanced form fields container */
      .amplify-flex {
        gap: 1rem !important;
        background: transparent !important;
        border: none !important;
      }
      
      /* Enhanced links */
      .amplify-button--link {
        color: #667eea !important;
        font-weight: 500 !important;
        transition: all 0.2s !important;
        background: transparent !important;
      }
      
      .amplify-button--link:hover {
        color: #764ba2 !important;
        text-decoration: none !important;
      }
      
      /* Error messages */
      .amplify-alert {
        border-radius: 8px !important;
        padding: 1rem !important;
        background-color: rgba(254, 215, 215, 0.9) !important;
        border: 1px solid #f56565 !important;
      }

      /* Float animation for bubbles */
      @keyframes float {
        0% {
          transform: translateY(0px);
        }
        50% {
          transform: translateY(-30px);
        }
        100% {
          transform: translateY(0px);
        }
      }
      
      /* Loading spinner animation */
      @keyframes spin {
        0% {
          transform: rotate(0deg);
        }
        100% {
          transform: rotate(360deg);
        }
      }
    `;
    
    // Append the style to the document head
    document.head.appendChild(style);
    
    // Clean up function
    return () => {
      document.head.removeChild(style);
    };
  }, []);

  // Track form submissions
  useEffect(() => {
    const handleSubmit = (e) => {
      // Check if a form was submitted
      const form = e.target.closest('form');
      if (form) {
        // Check which form is being submitted by looking at the visible fields
        const emailField = form.querySelector('input[name="username"]');
        const passwordField = form.querySelector('input[type="password"]');
        const firstNameField = form.querySelector('input[name="given_name"]');
        const confirmCodeField = form.querySelector('input[name="confirmation_code"]');
        
        // Only show loading if fields have values
        if (confirmCodeField && confirmCodeField.value) {
          // This is email verification
          setIsLoading(true);
          setLoadingMessage('Verifying your email...');
        } else if (firstNameField && emailField && passwordField && 
                   firstNameField.value && emailField.value && passwordField.value) {
          // This is sign up (has first name field)
          setIsLoading(true);
          setLoadingMessage('Creating your account...');
        } else if (emailField && passwordField && 
                   emailField.value && passwordField.value && !firstNameField) {
          // This is sign in (no first name field)
          setIsLoading(true);
          setLoadingMessage('Signing you in...');
        }
      }
    };

    // Add event listener for form submissions
    document.addEventListener('submit', handleSubmit);

    // Clean up
    return () => {
      document.removeEventListener('submit', handleSubmit);
    };
  }, []);

  // Reset loading state when auth state changes - removed this entirely
  // The loading screen will stay visible until the component unmounts

  // Custom components to display the title with blue background
  const components = {
    Header() {
      return null; // Remove the default header
    },
  };

  return (
    <div style={{ 
      position: 'relative',
      display: 'flex', 
      flexDirection: 'column', 
      minHeight: '100vh',
      overflow: 'hidden'
    }}>
      {/* Full page animated background */}
      <div
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          zIndex: -1
        }}
      >
        {/* Animated bubbles covering entire background */}
        <div
          style={{
            position: 'absolute',
            top: '-100px',
            left: '-100px',
            width: '300px',
            height: '300px',
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.1)',
            animation: 'float 6s ease-in-out infinite'
          }}
        />
        <div
          style={{
            position: 'absolute',
            bottom: '-150px',
            right: '-150px',
            width: '400px',
            height: '400px',
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.08)',
            animation: 'float 8s ease-in-out infinite reverse'
          }}
        />
        <div
          style={{
            position: 'absolute',
            top: '40%',
            left: '10%',
            width: '250px',
            height: '250px',
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.06)',
            animation: 'float 10s ease-in-out infinite'
          }}
        />
        <div
          style={{
            position: 'absolute',
            bottom: '30%',
            right: '20%',
            width: '350px',
            height: '350px',
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.07)',
            animation: 'float 12s ease-in-out infinite reverse'
          }}
        />
        <div
          style={{
            position: 'absolute',
            top: '60%',
            right: '40%',
            width: '200px',
            height: '200px',
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.09)',
            animation: 'float 15s ease-in-out infinite'
          }}
        />
      </div>

      {/* Enhanced Header with gradient and logo */}
      <div 
        style={{ 
          backgroundColor: '#2e3a46',
          padding: '1.5rem 2rem',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
          position: 'relative',
          zIndex: 1,
          minHeight: '130px'
        }}
      >
        {/* Logo - Exact same as NavigationBar */}
        <div style={{ 
          position: 'absolute', 
          left: '2rem',
          top: '10px',
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          cursor: 'pointer',
          transition: 'transform 0.2s'
        }}
        onClick={() => setShowAuth(false)}
        onMouseEnter={(e) => {
          e.currentTarget.style.transform = 'scale(1.05)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = 'scale(1)';
        }}
        >
          <img 
            src="/campus2career_logo.png" 
            alt="Campus2Career Logo" 
            style={{ 
              height: '100px',
              width: 'auto',
              filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.2))'
            }}
          />
          {/* Tagline - always to the right of logo */}
          <div style={{
            color: 'white',
            marginLeft: '15px',
            fontSize: '0.85rem',
            fontWeight: '500',
            opacity: 0.9,
            letterSpacing: '0.3px',
            lineHeight: '1.2',
            textAlign: 'left'
          }}>
            <div>Smarten Your Search.</div>
            <div>Sharpen Your CV.</div>
          </div>
        </div>
        
        <span 
          style={{ 
            fontSize: '2.5rem',
            fontWeight: 'bold',
            color: 'white',
            textShadow: '0 2px 4px rgba(0,0,0,0.2)',
            letterSpacing: '0.5px',
            cursor: 'pointer',
            transition: 'transform 0.2s'
          }}
          onClick={() => setShowAuth(false)}
          onMouseEnter={(e) => {
            e.target.style.transform = 'scale(1.05)';
          }}
          onMouseLeave={(e) => {
            e.target.style.transform = 'scale(1)';
          }}
        >
          Campus2Career
        </span>
      </div>

      {/* Enhanced title section with gradient */}
      <div style={{ 
        background: 'rgba(255,255,255,0.1)',
        backdropFilter: 'blur(20px)',
        padding: '3rem 1rem',
        textAlign: 'center',
        width: '100%',
        position: 'relative',
        overflow: 'hidden',
        zIndex: 1
      }}>
        
        <h1 style={{ 
          fontSize: '2.5rem',
          fontWeight: 'bold',
          margin: 0,
          color: 'white',
          textShadow: '0 2px 10px rgba(0,0,0,0.2)',
          position: 'relative',
          zIndex: 1
        }}>
          {initialAuthMode === 'signin' ? 'Welcome Back!' : 'Join Campus2Career'}
        </h1>
        <p style={{
          color: 'rgba(255,255,255,0.9)',
          fontSize: '1.1rem',
          marginTop: '0.5rem',
          position: 'relative',
          zIndex: 1
        }}>
          {initialAuthMode === 'signin' 
            ? 'Sign in to continue your internship journey' 
            : 'Create an account to find your perfect internship'}
        </p>
      </div>

      {/* Enhanced Auth Container */}
      <div style={{ 
        flex: 1, 
        display: 'flex', 
        flexDirection: 'column', 
        justifyContent: 'center', 
        alignItems: 'center',
        padding: '3rem 1rem',
        position: 'relative',
        zIndex: 1
      }}>
        <div className="auth-content" style={{
          maxWidth: '500px',
          width: '100%',
          position: 'relative'
        }}>
          {/* Decorative gradient border */}
          <div style={{
            position: 'absolute',
            top: '-2px',
            left: '-2px',
            right: '-2px',
            bottom: '-2px',
            background: 'linear-gradient(135deg, rgba(255,255,255,0.3) 0%, rgba(255,255,255,0.1) 100%)',
            borderRadius: '18px',
            zIndex: -1
          }} />
          
          <div style={{
            background: 'rgba(255,255,255,0.95)',
            borderRadius: '16px',
            overflow: 'hidden',
            backdropFilter: 'blur(20px)',
            boxShadow: '0 20px 40px rgba(0,0,0,0.1)',
            padding: '2rem 3rem 2rem 2rem',
            border: '3px solid rgba(255,255,255,0.3)',
            position: 'relative',
            minHeight: initialAuthMode === 'signup' ? '650px' : '500px' // Different heights for signin vs signup
          }}>
            {/* Loading overlay */}
            {isLoading && (
              <div style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: 'rgba(255,255,255,0.98)',
                backdropFilter: 'blur(10px)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 10,
                borderRadius: '16px'
              }}>
                {/* Spinner */}
                <div style={{
                  width: '50px',
                  height: '50px',
                  border: '4px solid rgba(102, 126, 234, 0.2)',
                  borderTop: '4px solid #667eea',
                  borderRadius: '50%',
                  animation: 'spin 1s linear infinite'
                }} />
                
                {/* Loading message */}
                <p style={{
                  marginTop: '1.5rem',
                  fontSize: '1.1rem',
                  fontWeight: '600',
                  color: '#667eea',
                  textAlign: 'center'
                }}>
                  {loadingMessage}
                </p>
                
                <p style={{
                  marginTop: '0.5rem',
                  fontSize: '0.9rem',
                  color: 'rgba(102, 126, 234, 0.7)',
                  textAlign: 'center'
                }}>
                  Please wait...
                </p>
              </div>
            )}
            
            <div style={{
              marginLeft: '-1.25rem',
              width: 'calc(100% + 3rem)',
              opacity: isLoading ? 0 : 1, // Hide form during loading but keep it in DOM
              transition: 'opacity 0.3s ease'
            }}>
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
                  phone_number: {
                    isRequired: false,
                    display: 'none'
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
                if (user) {
                  setUser(user);
                  setShowAuth(false);
                  // Don't clear loading here - let the component unmount naturally
                }
                return null;
              }}
                          </Authenticator>
            </div>
          </div>
          
          {/* Enhanced Cancel button - same style as Sign in */}
          <button 
            onClick={() => setShowAuth(false)}
            style={{
              display: 'block',
              width: '100%',
              marginTop: '1.5rem',
              padding: '0.75rem 2rem',
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              color: 'white',
              border: 'none',
              borderRadius: '25px',
              fontWeight: '600',
              fontSize: '1rem',
              cursor: 'pointer',
              textAlign: 'center',
              transition: 'all 0.3s',
              position: 'relative',
              overflow: 'hidden',
              boxShadow: '0 4px 15px rgba(102, 126, 234, 0.3)'
            }}
            onMouseEnter={(e) => {
              e.target.style.transform = 'translateY(-2px)';
              e.target.style.boxShadow = '0 6px 20px rgba(102, 126, 234, 0.4)';
            }}
            onMouseLeave={(e) => {
              e.target.style.transform = 'translateY(0)';
              e.target.style.boxShadow = '0 4px 15px rgba(102, 126, 234, 0.3)';
            }}
          >
            Cancel
          </button>
          
          {/* Additional help text - with translucent background */}
          <p style={{
            textAlign: 'center',
            marginTop: '2rem',
            color: 'white',
            fontSize: '0.9rem',
            background: 'rgba(255,255,255,0.1)',
            backdropFilter: 'blur(20px)',
            padding: '1rem',
            borderRadius: '8px'
          }}>
            {initialAuthMode === 'signin' 
              ? "Don't have an account? Click Cancel and select Create Account" 
              : "Already have an account? Click Cancel and select Sign In"}
          </p>
        </div>
      </div>

      {/* Enhanced Footer - matching other pages */}
      <div style={{
        backgroundColor: '#2e3a46',
        padding: '2rem',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '1rem',
        boxShadow: '0 -2px 10px rgba(0,0,0,0.1)',
        marginTop: 'auto',
        position: 'relative',
        zIndex: 1
      }}>
        {/* Main Footer Content */}
        <div style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          gap: '0.5rem',
          flexWrap: 'wrap'
        }}>
          <span style={{ 
            color: 'white',
            fontSize: '1rem',
            fontWeight: '500',
            letterSpacing: '0.5px'
          }}>
            © 2025 Campus2Career
          </span>
          <span style={{ 
            color: 'rgba(255,255,255,0.4)',
            fontSize: '1rem',
            margin: '0 0.5rem'
          }}>
            •
          </span>
          <span style={{ 
            color: 'rgba(255,255,255,0.8)',
            fontSize: '0.95rem'
          }}>
            Powered by <strong style={{ color: '#ffffff', fontWeight: '600' }}>OpenAI GPT-4o</strong>
          </span>
        </div>

        {/* Decorative Line */}
        <div style={{
          width: '100px',
          height: '3px',
          background: 'linear-gradient(90deg, #667eea 0%, #764ba2 100%)',
          borderRadius: '2px',
          opacity: 0.8
        }} />

        {/* Footer Links */}
        <div style={{
          display: 'flex',
          gap: '2rem',
          justifyContent: 'center',
          flexWrap: 'wrap'
        }}>
          <span
            style={{
              color: 'rgba(255,255,255,0.7)',
              fontSize: '0.9rem',
              cursor: 'pointer',
              transition: 'all 0.2s',
              borderBottom: '2px solid transparent'
            }}
            onMouseEnter={(e) => {
              e.target.style.color = 'white';
              e.target.style.borderBottomColor = '#667eea';
            }}
            onMouseLeave={(e) => {
              e.target.style.color = 'rgba(255,255,255,0.7)';
              e.target.style.borderBottomColor = 'transparent';
            }}
          >
            Privacy Policy
          </span>
          <span
            style={{
              color: 'rgba(255,255,255,0.7)',
              fontSize: '0.9rem',
              cursor: 'pointer',
              transition: 'all 0.2s',
              borderBottom: '2px solid transparent'
            }}
            onMouseEnter={(e) => {
              e.target.style.color = 'white';
              e.target.style.borderBottomColor = '#667eea';
            }}
            onMouseLeave={(e) => {
              e.target.style.color = 'rgba(255,255,255,0.7)';
              e.target.style.borderBottomColor = 'transparent';
            }}
          >
            Terms of Service
          </span>
        </div>
      </div>
    </div>
  );
};

export default Login;