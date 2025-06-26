import React, { useEffect } from 'react';
import { Authenticator, useAuthenticator, View } from '@aws-amplify/ui-react';
import '@aws-amplify/ui-react/styles.css';

const Login = ({ setUser, setShowAuth, initialAuthMode = 'signin' }) => {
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
      
      /* Enhanced authenticator styling */
      .amplify-authenticator {
        --amplify-colors-background-primary: #ffffff;
        --amplify-colors-background-secondary: #f8f9fa;
        --amplify-colors-brand-primary: #667eea;
        --amplify-colors-brand-primary-hover: #764ba2;
        --amplify-colors-border-primary: #e0e0e0;
        --amplify-radii-small: 8px;
        --amplify-radii-medium: 12px;
        box-shadow: 0 10px 30px rgba(0,0,0,0.1);
        border-radius: 16px;
        overflow: hidden;
      }
      
      /* Enhanced input fields */
      .amplify-input {
        border-radius: 8px !important;
        border: 2px solid #e0e0e0 !important;
        padding: 0.75rem 1rem !important;
        font-size: 1rem !important;
        transition: all 0.2s !important;
      }
      
      .amplify-input:focus {
        border-color: #667eea !important;
        box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1) !important;
      }
      
      /* Fix for password field group to remove gaps */
      .amplify-field-group {
        display: flex !important;
        gap: 0 !important;
      }
      
      .amplify-field-group__field-wrapper {
        flex: 1 !important;
      }
      
      /* Fix for password visibility button */
      .amplify-field__show-password {
        position: relative !important;
        right: auto !important;
        top: auto !important;
        transform: none !important;
        border: 2px solid #e0e0e0 !important;
        border-left: none !important;
        border-radius: 0 8px 8px 0 !important;
        padding: 0.75rem 1rem !important;
        margin: 0 !important;
        background-color: white !important;
        height: auto !important;
      }
      
      /* Round only left corners of password inputs */
      .amplify-field-group input[type="password"] {
        border-radius: 8px 0 0 8px !important;
        border-right: none !important;
        padding-right: 1rem !important;
      }
      
      .amplify-field {
        position: relative !important;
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
      }
      
      /* Enhanced form fields container */
      .amplify-flex {
        gap: 1rem !important;
      }
      
      /* Enhanced links */
      .amplify-button--link {
        color: #667eea !important;
        font-weight: 500 !important;
        transition: all 0.2s !important;
      }
      
      .amplify-button--link:hover {
        color: #764ba2 !important;
        text-decoration: none !important;
      }
      
      /* Error messages */
      .amplify-alert {
        border-radius: 8px !important;
        padding: 1rem !important;
      }
    `;
    
    // Append the style to the document head
    document.head.appendChild(style);
    
    // Clean up function
    return () => {
      document.head.removeChild(style);
    };
  }, []);

  // Custom components to display the title with blue background
  const components = {
    Header() {
      return null; // Remove the default header
    },
  };

  return (
    <div style={{ 
      display: 'flex', 
      flexDirection: 'column', 
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #f5f7fa 0%, #e9ecef 100%)'
    }}>
      {/* Enhanced Header with gradient and logo */}
      <div 
        style={{ 
          backgroundColor: '#2e3a46',
          padding: '1.5rem 2rem',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
          position: 'relative'
        }}
      >
        {/* Logo - Positioned absolutely on the left */}
        <div style={{ 
          position: 'absolute', 
          left: '2rem',
          display: 'flex',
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
              height: '90px',
              width: 'auto',
              filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.2))'
            }}
          />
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
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        padding: '3rem 1rem',
        textAlign: 'center',
        width: '100%',
        position: 'relative',
        overflow: 'hidden'
      }}>
        {/* Decorative circles */}
        <div style={{
          position: 'absolute',
          top: '-30px',
          left: '-30px',
          width: '100px',
          height: '100px',
          borderRadius: '50%',
          background: 'rgba(255,255,255,0.1)'
        }} />
        <div style={{
          position: 'absolute',
          bottom: '-40px',
          right: '-40px',
          width: '120px',
          height: '120px',
          borderRadius: '50%',
          background: 'rgba(255,255,255,0.08)'
        }} />
        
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
        padding: '3rem 1rem'
      }}>
        <div className="auth-content" style={{
          maxWidth: '450px',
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
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            borderRadius: '18px',
            zIndex: -1
          }} />
          
          <div style={{
            background: 'white',
            borderRadius: '16px',
            overflow: 'hidden'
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
                setUser(user);
                setShowAuth(false);
                return null;
              }}
            </Authenticator>
          </div>
          
          {/* Enhanced Cancel button */}
          <button 
            onClick={() => setShowAuth(false)}
            style={{
              display: 'block',
              width: '100%',
              marginTop: '1.5rem',
              padding: '0.75rem 2rem',
              backgroundColor: '#6c757d',
              color: 'white',
              border: 'none',
              borderRadius: '25px',
              fontWeight: '600',
              fontSize: '1rem',
              cursor: 'pointer',
              textAlign: 'center',
              transition: 'all 0.3s',
              position: 'relative',
              overflow: 'hidden'
            }}
            onMouseEnter={(e) => {
              e.target.style.backgroundColor = '#5a6268';
              e.target.style.transform = 'translateY(-2px)';
              e.target.style.boxShadow = '0 5px 15px rgba(0,0,0,0.2)';
            }}
            onMouseLeave={(e) => {
              e.target.style.backgroundColor = '#6c757d';
              e.target.style.transform = 'translateY(0)';
              e.target.style.boxShadow = 'none';
            }}
          >
            Cancel
          </button>
          
          {/* Additional help text */}
          <p style={{
            textAlign: 'center',
            marginTop: '2rem',
            color: '#4a5568',
            fontSize: '0.9rem',
            backgroundColor: 'rgba(255,255,255,0.9)',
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
        marginTop: 'auto'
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