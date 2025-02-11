import React from 'react';

const UserWelcome = ({ username }) => {
  return (
    <div>
      <h2>Welcome back, {username}!</h2>
    </div>
  );
};

export default UserWelcome;