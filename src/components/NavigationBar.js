import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Flex, Text } from '@aws-amplify/ui-react';

const NavigationBar = ({ signOut, username, isAuthenticated }) => {
  const navigate = useNavigate();

  const handleNavigation = (page) => {
    navigate(page);
  };

  const handleLogin = () => {
    // Call the toggleAuth function from props to show the Amplify auth UI
    signOut(); // Use the existing signOut prop which toggles auth when user is not authenticated
  };

  const handleSignUp = () => {
    // Call the toggleAuth function from props to show the Amplify auth UI
    // We can add a parameter to indicate signup mode if needed
    signOut(true); // Pass true to indicate signup mode
  };

  return (
    <Flex direction="column" width="100%">
      {/* Top bar with Brand and Sign Out/Login - Updated to match login screen */}
      <Flex 
        direction="row" 
        justifyContent="center"
        alignItems="center"
        padding="1.2rem 2rem"
        backgroundColor="#2e3a46"
        width="100%"
        position="relative"
        style={{
          boxShadow: '0 2px 10px rgba(0,0,0,0.1)'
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
        onClick={() => handleNavigation('/')}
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

        {/* Brand Name - Centered with enhanced styling */}
        <Text
          variation="primary"
          fontSize="2.5rem"
          fontWeight="bold"
          onClick={() => handleNavigation('/')}
          style={{ 
            cursor: 'pointer',
            color: 'white',
            textShadow: '0 2px 4px rgba(0,0,0,0.2)',
            transition: 'all 0.2s',
            letterSpacing: '0.5px'
          }}
          onMouseEnter={(e) => {
            e.target.style.transform = 'scale(1.05)';
            e.target.style.textShadow = '0 3px 6px rgba(0,0,0,0.3)';
          }}
          onMouseLeave={(e) => {
            e.target.style.transform = 'scale(1)';
            e.target.style.textShadow = '0 2px 4px rgba(0,0,0,0.2)';
          }}
        >
          Campus2Career
        </Text>

        {/* Authentication Buttons - Enhanced styling */}
        {isAuthenticated ? (
          <div style={{ 
            position: 'absolute', 
            right: '2rem',
            zIndex: 5
          }}>
            <Button
              onClick={signOut}
              variation="primary"
              size="small"
              style={{
                backgroundColor: 'rgba(255,255,255,0.1)',
                border: '2px solid rgba(255,255,255,0.3)',
                color: 'white',
                borderRadius: '25px',
                padding: '0.6rem 1.5rem',
                fontSize: '0.95rem',
                fontWeight: '600',
                backdropFilter: 'blur(10px)',
                transition: 'all 0.3s',
                cursor: 'pointer'
              }}
              onMouseEnter={(e) => {
                e.target.style.backgroundColor = 'rgba(255,255,255,0.2)';
                e.target.style.borderColor = 'rgba(255,255,255,0.5)';
                e.target.style.transform = 'translateY(-2px)';
                e.target.style.boxShadow = '0 5px 15px rgba(0,0,0,0.2)';
              }}
              onMouseLeave={(e) => {
                e.target.style.backgroundColor = 'rgba(255,255,255,0.1)';
                e.target.style.borderColor = 'rgba(255,255,255,0.3)';
                e.target.style.transform = 'translateY(0)';
                e.target.style.boxShadow = 'none';
              }}
            >
              Sign Out
            </Button>
          </div>
        ) : (
          <div style={{ 
            position: 'absolute', 
            right: '2rem',
            zIndex: 5
          }}>
            <Flex direction="row" gap="1rem">
              <Button
                variation="primary"
                onClick={handleLogin}
                style={{
                  backgroundColor: 'transparent',
                  border: '2px solid rgba(255,255,255,0.5)',
                  color: 'white',
                  borderRadius: '25px',
                  padding: '0.6rem 1.5rem',
                  fontSize: '0.95rem',
                  fontWeight: '600',
                  transition: 'all 0.3s',
                  cursor: 'pointer'
                }}
                onMouseEnter={(e) => {
                  e.target.style.backgroundColor = 'rgba(255,255,255,0.1)';
                  e.target.style.borderColor = 'white';
                  e.target.style.transform = 'translateY(-2px)';
                }}
                onMouseLeave={(e) => {
                  e.target.style.backgroundColor = 'transparent';
                  e.target.style.borderColor = 'rgba(255,255,255,0.5)';
                  e.target.style.transform = 'translateY(0)';
                }}
              >
                Sign In
              </Button>
              <Button
                variation="primary"
                onClick={handleSignUp}
                style={{
                  backgroundColor: '#667eea',
                  border: '2px solid #667eea',
                  color: 'white',
                  borderRadius: '25px',
                  padding: '0.6rem 1.5rem',
                  fontSize: '0.95rem',
                  fontWeight: '600',
                  transition: 'all 0.3s',
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(102, 126, 234, 0.3)'
                }}
                onMouseEnter={(e) => {
                  e.target.style.backgroundColor = '#764ba2';
                  e.target.style.borderColor = '#764ba2';
                  e.target.style.transform = 'translateY(-2px)';
                  e.target.style.boxShadow = '0 6px 20px rgba(102, 126, 234, 0.4)';
                }}
                onMouseLeave={(e) => {
                  e.target.style.backgroundColor = '#667eea';
                  e.target.style.borderColor = '#667eea';
                  e.target.style.transform = 'translateY(0)';
                  e.target.style.boxShadow = '0 4px 12px rgba(102, 126, 234, 0.3)';
                }}
              >
                Create Account
              </Button>
            </Flex>
          </div>
        )}
      </Flex>

      {/* Navigation Links - Enhanced styling */}
      {isAuthenticated && (
        <Flex 
          direction="row" 
          justifyContent="center"
          gap="3rem"
          padding="1rem"
          backgroundColor="#ffffff"
          style={{
            boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
            borderBottom: '1px solid rgba(0,0,0,0.05)'
          }}
        >
          <Button
            onClick={() => handleNavigation('/AccountDetails')}
            variation="link"
            size="medium"
            style={{
              color: '#4a5568',
              fontSize: '1rem',
              fontWeight: '600',
              padding: '0.5rem 1rem',
              borderRadius: '8px',
              transition: 'all 0.2s',
              position: 'relative',
              textDecoration: 'none'
            }}
            onMouseEnter={(e) => {
              e.target.style.color = '#667eea';
              e.target.style.backgroundColor = '#F7FAFC';
              e.target.style.transform = 'translateY(-1px)';
            }}
            onMouseLeave={(e) => {
              e.target.style.color = '#4a5568';
              e.target.style.backgroundColor = 'transparent';
              e.target.style.transform = 'translateY(0)';
            }}
          >
            Account Details
          </Button>
          <Button
            onClick={() => handleNavigation('/CvAssistance')}
            variation="link"
            size="medium"
            style={{
              color: '#4a5568',
              fontSize: '1rem',
              fontWeight: '600',
              padding: '0.5rem 1rem',
              borderRadius: '8px',
              transition: 'all 0.2s',
              position: 'relative',
              textDecoration: 'none'
            }}
            onMouseEnter={(e) => {
              e.target.style.color = '#667eea';
              e.target.style.backgroundColor = '#F7FAFC';
              e.target.style.transform = 'translateY(-1px)';
            }}
            onMouseLeave={(e) => {
              e.target.style.color = '#4a5568';
              e.target.style.backgroundColor = 'transparent';
              e.target.style.transform = 'translateY(0)';
            }}
          >
            CV Assistance
          </Button>
          <Button
            onClick={() => handleNavigation('/Listings')}
            variation="link"
            size="medium"
            style={{
              color: '#4a5568',
              fontSize: '1rem',
              fontWeight: '600',
              padding: '0.5rem 1rem',
              borderRadius: '8px',
              transition: 'all 0.2s',
              position: 'relative',
              textDecoration: 'none'
            }}
            onMouseEnter={(e) => {
              e.target.style.color = '#667eea';
              e.target.style.backgroundColor = '#F7FAFC';
              e.target.style.transform = 'translateY(-1px)';
            }}
            onMouseLeave={(e) => {
              e.target.style.color = '#4a5568';
              e.target.style.backgroundColor = 'transparent';
              e.target.style.transform = 'translateY(0)';
            }}
          >
            Internship Listings
          </Button>
        </Flex>
      )}
    </Flex>
  );
};

export default NavigationBar;