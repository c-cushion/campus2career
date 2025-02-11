import React from 'react';
import './App.css';
import { Amplify } from 'aws-amplify';
import { Authenticator, withAuthenticator } from '@aws-amplify/ui-react';
import '@aws-amplify/ui-react/styles.css';
import NavigationBar from './components/NavigationBar';
import awsConfig from './aws-exports';

Amplify.configure(awsConfig);

function App() {
  return (
    <div className="App">
      <Authenticator>
        {({ signOut, user }) => (
          <main>
            <NavigationBar signOut={signOut} username={user?.username} />
            <div className="max-w-7xl mx-auto px-4 py-6">
              {/* Your page content goes here */}
            </div>
          </main>
        )}
      </Authenticator>
    </div>
  );
}

export default withAuthenticator(App);