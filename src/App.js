import React, { useState } from 'react';
import './App.css';
import { Amplify } from 'aws-amplify';
import { getCurrentUser, signOut } from '@aws-amplify/auth';
import { Authenticator } from '@aws-amplify/ui-react';
import '@aws-amplify/ui-react/styles.css';
import NavigationBar from './components/NavigationBar';
import awsConfig from './aws-exports';

Amplify.configure(awsConfig);

function App() {
  const [showAuth, setShowAuth] = useState(false);
  const [user, setUser] = useState(null);

  // Check if user is signed in
  React.useEffect(() => {
    checkUser();
  }, []);

  async function checkUser() {
    try {
      const currentUser = await getCurrentUser();
      setUser(currentUser);
    } catch (err) {
      setUser(null);
    }
  }

  // Handle sign out
  async function handleSignOut() {
    try {
      await signOut();
      setUser(null);
    } catch (error) {
      console.log('error signing out:', error);
    }
  }

  // Handle showing/hiding auth dialog
  const toggleAuth = () => {
    setShowAuth(!showAuth);
  };

  return (
    <div className="App">
      {showAuth ? (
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
      ) : (
        <main>
          <NavigationBar 
            signOut={user ? handleSignOut : toggleAuth} 
            username={user?.username}
            isAuthenticated={!!user}
          />
          <div className="max-w-7xl mx-auto px-4 py-6">
            {!user ? (
              // Home page content for non-authenticated users
              <div className="text-center">
                <h1 className="text-4xl font-bold mb-4">Welcome to Campus2Career</h1>
                <p className="text-xl mb-6">
                  Your bridge from academic excellence to professional success.
                  Start your journey with us today and unlock opportunities for your future career.
                </p>
              </div>
            ) : (
              // Content for authenticated users
              <div>
                <h2>Welcome back, {user.username}!</h2>
              </div>
            )}
          </div>
        </main>
      )}
    </div>
  );
}

export default App;