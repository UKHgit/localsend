import React from 'react';
import { Shield, Wifi, Users } from 'lucide-react';

interface StatusBannerProps {
  message: string;
}

export const StatusBanner: React.FC<StatusBannerProps> = ({ message }) => {
  return (
    <div className="bg-white rounded-xl shadow-md p-4 flex items-center">
      <div className="flex-shrink-0 w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center mr-3">
        <Shield className="text-indigo-600 w-5 h-5" />
      </div>
      <div className="flex-1">
        <p className="text-gray-800 font-medium">{message}</p>
        <div className="flex items-center text-xs text-gray-500 mt-1">
          <Wifi className="w-3 h-3 mr-1" />
          <span>Local network only</span>
          <Users className="w-3 h-3 ml-3 mr-1" />
          <span>Peer-to-peer transfer</span>
        </div>
      </div>
    </div>
  );
};