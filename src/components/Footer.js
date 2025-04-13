import React from 'react';
import { Flex, Text } from '@aws-amplify/ui-react';

const Footer = () => {
  return (
    <Flex
      direction="row"
      justifyContent="center"
      alignItems="center"
      padding="1.5rem"
      backgroundColor="#5D6D7E"
      width="100%"
    >
      <Text color="white" fontSize="0.9rem">
        © 2025 Campus2Career • Powered by OpenAI GPT-4o
      </Text>
    </Flex>
  );
};

export default Footer;