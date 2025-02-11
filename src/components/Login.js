import React from 'react';
import { Authenticator } from '@aws-amplify/ui-react';
import '@aws-amplify/ui-react/styles.css';

const Login = ({ setUser, setShowAuth }) => {
  return (
    <div className="auth-container">
      <div className="auth-content">
        <Authenticator>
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