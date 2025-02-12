import React, { useState } from 'react';
import './App.css';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Amplify } from 'aws-amplify';
import { getCurrentUser, signOut } from '@aws-amplify/auth';
import '@aws-amplify/ui-react/styles.css';
import NavigationBar from './components/NavigationBar';
import Login from './components/Login';
import Homepage from './components/Homepage';
import UserWelcome from './components/UserWelcome';
import AccountDetails from './components/AccountDetails';
import Page2 from './components/Page2';
import Page3 from './components/Page3';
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

  // Protected Route wrapper
  const ProtectedRoute = ({ children }) => {
    if (!user) {
      return <Navigate to="/" replace />;
    }
    return children;
  };

  return (
    <Router>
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
              <Routes>
                <Route 
                  path="/" 
                  element={!user ? <Homepage /> : <UserWelcome username={user.username} />} 
                />
                <Route 
                  path="/AccountDetails" 
                  element={
                    <ProtectedRoute>
                      <AccountDetails />
                    </ProtectedRoute>
                  } 
                />
                <Route 
                  path="/page2" 
                  element={
                    <ProtectedRoute>
                      <Page2 />
                    </ProtectedRoute>
                  } 
                />
                <Route 
                  path="/page3" 
                  element={
                    <ProtectedRoute>
                      <Page3 />
                    </ProtectedRoute>
                  } 
                />
              </Routes>
            </div>
          </main>
        )}
      </div>
    </Router>
  );
}

export default App;