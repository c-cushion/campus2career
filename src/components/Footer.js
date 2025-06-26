import React from 'react';
import { Flex, Text, View } from '@aws-amplify/ui-react';

const Footer = () => {
  return (
    <View
      width="100%"
      style={{
        backgroundColor: '#2e3a46',
        boxShadow: '0 -2px 10px rgba(0,0,0,0.1)',
        marginTop: 'auto'
      }}
    >
      <Flex
        direction="column"
        alignItems="center"
        padding="2rem"
        gap="1rem"
      >
        {/* Main Footer Content */}
        <Flex
          direction="row"
          justifyContent="center"
          alignItems="center"
          gap="0.5rem"
          flexWrap="wrap"
        >
          <Text 
            color="white" 
            fontSize="1rem"
            fontWeight="500"
            style={{
              letterSpacing: '0.5px'
            }}
          >
            © 2025 Campus2Career
          </Text>
          <Text 
            color="rgba(255,255,255,0.4)" 
            fontSize="1rem"
            style={{ margin: '0 0.5rem' }}
          >
            •
          </Text>
          <Text 
            color="rgba(255,255,255,0.8)" 
            fontSize="0.95rem"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}
          >
            Powered by
            <span style={{
              color: '#ffffff',
              fontWeight: '600'
            }}>
              OpenAI GPT-4o
            </span>
          </Text>
        </Flex>

        {/* Decorative Line */}
        <View
          width="100px"
          height="3px"
          style={{
            background: 'linear-gradient(90deg, #667eea 0%, #764ba2 100%)',
            borderRadius: '2px',
            opacity: 0.8
          }}
        />

        {/* Additional Links */}
        <Flex
          direction="row"
          gap="2rem"
          justifyContent="center"
          flexWrap="wrap"
        >
          <Text
            color="rgba(255,255,255,0.7)"
            fontSize="0.9rem"
            style={{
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
          </Text>
          <Text
            color="rgba(255,255,255,0.7)"
            fontSize="0.9rem"
            style={{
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
          </Text>
        </Flex>
      </Flex>
    </View>
  );
};

export default Footer;