import React, { useState } from 'react';
import './App.css';
import { Amplify } from 'aws-amplify';
import { getCurrentUser, signOut } from '@aws-amplify/auth';
import '@aws-amplify/ui-react/styles.css';
import NavigationBar from './components/NavigationBar';
import Login from './components/Login';
import Homepage from './components/Homepage';
import UserWelcome from './components/UserWelcome';
import awsConfig from './aws-exports';

Amplify.configure(awsConfig);

function App() {
  const [showAuth, setShowAuth] = useState(false);
  const [user, setUser] = useState(null);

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

  async function handleSignOut() {
    try {
      await signOut();
      setUser(null);
    } catch (error) {
      console.log('error signing out:', error);
    }
  }

  const toggleAuth = () => {
    setShowAuth(!showAuth);
  };

  return (
    <div className="App">
      {showAuth ? (
        <Login setUser={setUser} setShowAuth={setShowAuth} />
      ) : (
        <main>
          <NavigationBar 
            signOut={user ? handleSignOut : toggleAuth} 
            username={user?.username}
            isAuthenticated={!!user}
          />
          <div className="max-w-7xl mx-auto px-4 py-6">
            {!user ? (
              <Homepage />
            ) : (
              <UserWelcome username={user.username} />
            )}
          </div>
        </main>
      )}
    </div>
  );
}

export default App;