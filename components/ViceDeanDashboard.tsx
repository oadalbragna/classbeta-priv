import React from 'react';
import DeanDashboard from './DeanDashboard';

const ViceDeanDashboard: React.FC<{ userData: any; onBack: () => void }> = ({ userData, onBack }) => {
  return <DeanDashboard userData={userData} onBack={onBack} />;
};

export default ViceDeanDashboard;
